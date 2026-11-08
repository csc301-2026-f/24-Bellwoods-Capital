import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Alert} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {NetworkContextProvider} from '../contexts/Networking';
import {
    getExpoPushTokenAsync,
    registerNotificationToken,
    unregisterNotificationToken,
    unregisterNotificationTokenWithRetry,
} from '../contexts/networkingHelpers/notifications';

jest.mock('expo-notifications', () => ({addPushTokenListener: jest.fn()}));
jest.mock('../contexts/networkingHelpers/BackendURL', () => 'http://backend.test');
jest.mock('../contexts/networkingHelpers/notifications', () => ({
    getExpoPushTokenAsync: jest.fn(),
    registerNotificationToken: jest.fn(),
    unregisterNotificationToken: jest.fn(),
    unregisterNotificationTokenWithRetry: jest.fn(),
    isTransientPushError: jest.requireActual('../contexts/networkingHelpers/notifications').isTransientPushError,
}));

describe('push registration during authentication with concurrent React updates', () => {
    let renderer;
    let provider;
    let removeListener;
    let storage;
    const originalFetch = global.fetch;

    beforeEach(async () => {
        // Exercise real React scheduling, not the synchronous setState in the node harness.
        jest.useRealTimers();
        jest.clearAllMocks();
        // The login endpoint now returns the real username too, and signIn checks the response is OK.
        global.fetch = jest.fn(async endpoint => ({
            ok: true,
            json: async () => endpoint.includes('is_active')
                ? {active: true}
                : {token: 'login-auth', username: 'localtester'},
        }));
        storage = new Map([['token', 'saved-auth'], ['username', 'localtester']]);
        AsyncStorage.getItem.mockImplementation(async key => storage.get(key) || null);
        AsyncStorage.setItem.mockImplementation(async (key, value) => {storage.set(key, value);});
        AsyncStorage.removeItem.mockImplementation(async key => {storage.delete(key);});
        removeListener = jest.fn();
        Notifications.addPushTokenListener.mockReturnValue({remove: removeListener});
        getExpoPushTokenAsync.mockResolvedValue('ExpoPushToken[restored]');
        registerNotificationToken.mockResolvedValue();
        unregisterNotificationToken.mockResolvedValue();
        unregisterNotificationTokenWithRetry.mockResolvedValue();

        await mountProvider();
    });

    async function mountProvider() {
        await act(async () => {
            renderer = TestRenderer.create(
                <NetworkContextProvider ref={instance => {provider = instance;}}>
                    {null}
                </NetworkContextProvider>,
                {unstable_isConcurrent: true},
            );
        });
        jest.spyOn(provider, 'isValidToken').mockResolvedValue(true);
        jest.spyOn(provider, 'getUserMeta').mockResolvedValue({});
        jest.spyOn(provider, 'checkIfAdmin').mockResolvedValue(false);
    }

    afterEach(async () => {
        await act(async () => renderer.unmount());
        global.fetch = originalFetch;
    });

    it('registers after batched auth state commits, then unregisters on logout', async () => {
        await act(async () => {
            await provider.loadToken();
        });
        expect(provider.state.token).toBe('saved-auth');
        expect(Notifications.addPushTokenListener).toHaveBeenCalledTimes(1);
        expect(AsyncStorage.getItem).toHaveBeenCalledWith('push-tokens:localtester');
        expect(registerNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');

        await act(async () => {
            await provider.signOut();
            await provider.pushCleanup;
        });
        expect(unregisterNotificationTokenWithRetry).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');
        expect(provider.state.token).toBeNull();
        expect(removeListener).toHaveBeenCalledTimes(1);
    });

    it('does not start registration if logout happens before restoration commits', async () => {
        await act(async () => {
            await provider.loadToken();
            // Still in the same React batch: the restoration callback has not run yet.
            await provider.signOut();
        });
        expect(provider.state.token).toBeNull();
        expect(Notifications.addPushTokenListener).not.toHaveBeenCalled();
        expect(registerNotificationToken).not.toHaveBeenCalled();
    });

    it('loads the profile without waiting for push-token acquisition', async () => {
        let releaseToken;
        getExpoPushTokenAsync.mockImplementation(() => new Promise(resolve => {releaseToken = resolve;}));
        await act(async () => {
            await provider.loadToken();
        });
        expect(provider.getUserMeta).toHaveBeenCalledWith('saved-auth');
        expect(provider.checkIfAdmin).toHaveBeenCalled();
        expect(getExpoPushTokenAsync).toHaveBeenCalled();
        expect(registerNotificationToken).not.toHaveBeenCalled();

        await act(async () => {
            releaseToken('ExpoPushToken[restored]');
            await provider.pushRegistration;
        });
        expect(registerNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');
    });

    it('finishes login and profile/admin loading while token acquisition is pending', async () => {
        let releaseToken;
        getExpoPushTokenAsync.mockImplementation(() => new Promise(resolve => {releaseToken = resolve;}));
        await act(async () => {
            await provider.signIn('localtester', 'test-only-password');
        });
        expect(provider.state.isAuthenticated).toBe(true);
        expect(provider.state.token).toBe('login-auth');
        expect(provider.getUserMeta).toHaveBeenCalledWith('login-auth');
        expect(provider.checkIfAdmin).toHaveBeenCalled();
        expect(getExpoPushTokenAsync).toHaveBeenCalled();
        expect(registerNotificationToken).not.toHaveBeenCalled();

        await act(async () => {
            releaseToken('ExpoPushToken[login]');
            await provider.pushRegistration;
        });
        expect(registerNotificationToken).toHaveBeenCalledWith('ExpoPushToken[login]', 'login-auth');
    });

    it('finishes login while Django registration is pending and isolates its failure', async () => {
        let rejectRegistration;
        registerNotificationToken.mockImplementation(() => new Promise((_, reject) => {rejectRegistration = reject;}));
        const loginError = jest.spyOn(provider, 'displayNoConnectionAlert').mockImplementation(() => {});
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            await act(async () => {
                await provider.signIn('localtester', 'test-only-password');
            });
            expect(registerNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'login-auth');
            expect(provider.getUserMeta).toHaveBeenCalledWith('login-auth');
            expect(provider.checkIfAdmin).toHaveBeenCalled();
            await act(async () => {
                rejectRegistration(new Error('Registration unavailable'));
                await provider.pushRegistration;
            });
            expect(provider.state.isAuthenticated).toBe(true);
            expect(loginError).not.toHaveBeenCalled();
        } finally {
            warning.mockRestore();
        }
    });

    it('does not start login registration if logout wins before the state commits', async () => {
        await act(async () => {
            await provider.signIn('localtester', 'test-only-password');
            await provider.signOut();
        });
        expect(provider.state.token).toBeNull();
        expect(Notifications.addPushTokenListener).not.toHaveBeenCalled();
        expect(registerNotificationToken).not.toHaveBeenCalled();
    });

    it('clears auth and stored login while unregistration is still pending', async () => {
        await act(async () => {await provider.loadToken();});
        let finishCleanup;
        unregisterNotificationTokenWithRetry.mockImplementation(() => new Promise(resolve => {finishCleanup = resolve;}));
        await act(async () => {await provider.signOut();});
        expect(provider.state.isAuthenticated).toBe(false);
        expect(provider.state.token).toBeNull();
        expect(AsyncStorage.removeItem).toHaveBeenCalledWith('token');
        expect(removeListener).toHaveBeenCalledTimes(1);
        expect(unregisterNotificationTokenWithRetry).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');
        await act(async () => {
            finishCleanup();
            await provider.pushCleanup;
        });
    });

    it('logs out immediately even when token acquisition is waiting for permission', async () => {
        let finishPermission;
        getExpoPushTokenAsync.mockImplementation(() => new Promise(resolve => {finishPermission = resolve;}));
        await act(async () => {await provider.loadToken();});
        await act(async () => {await provider.signOut();});
        expect(provider.state.token).toBeNull();
        expect(AsyncStorage.removeItem).toHaveBeenCalledWith('token');
        await act(async () => {
            finishPermission('ExpoPushToken[too-late]');
            await provider.pushCleanup;
        });
        expect(registerNotificationToken).not.toHaveBeenCalled();
    });

    it('bounds cleanup waiting for an unanswered permission prompt and ignores its late result', async () => {
        jest.useFakeTimers();
        let finishOldPermission;
        getExpoPushTokenAsync.mockImplementationOnce(() => new Promise(resolve => {finishOldPermission = resolve;}));
        try {
            await act(async () => {await provider.loadToken();});
            const oldRegistration = provider.pushRegistration;
            await act(async () => {await provider.signOut();});
            await act(async () => {await provider.signIn('localtester', 'test-only-password');});
            expect(provider.state.token).toBe('login-auth');
            expect(registerNotificationToken).not.toHaveBeenCalled();
            await act(async () => {await jest.advanceTimersByTimeAsync(9999);});
            expect(registerNotificationToken).not.toHaveBeenCalled();
            await act(async () => {
                await jest.advanceTimersByTimeAsync(1);
                await provider.pushCleanup;
            });
            expect(registerNotificationToken).toHaveBeenCalledTimes(1);
            expect(registerNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'login-auth');
            await act(async () => {
                finishOldPermission('ExpoPushToken[late-old-session]');
                await oldRegistration;
            });
            expect(registerNotificationToken).toHaveBeenCalledTimes(1);
            expect(provider.expoPushToken).toBe('ExpoPushToken[restored]');
            expect(jest.getTimerCount()).toBe(0);
        } finally {
            jest.useRealTimers();
        }
    });

    it('does not let an abandoned journal read overwrite the next session', async () => {
        jest.useFakeTimers();
        let finishOldRead;
        let reads = 0;
        AsyncStorage.getItem.mockImplementation(async key => {
            if (key === 'push-tokens:localtester' && ++reads === 1) {
                return new Promise(resolve => {finishOldRead = resolve;});
            }
            return storage.get(key) || null;
        });
        try {
            await act(async () => {await provider.loadToken();});
            const oldRegistration = provider.pushRegistration;
            await act(async () => {await provider.signOut();});
            await act(async () => {await provider.signIn('localtester', 'test-only-password');});
            await act(async () => {
                await jest.advanceTimersByTimeAsync(10000);
                await provider.pushCleanup;
            });
            expect(registerNotificationToken).toHaveBeenCalledTimes(1);
            await act(async () => {
                finishOldRead('["ExpoPushToken[stale-journal]"]');
                await oldRegistration;
            });
            expect([...provider.pendingPushTokens]).toEqual(['ExpoPushToken[restored]']);
            expect(JSON.parse(storage.get('push-tokens:localtester'))).toEqual(['ExpoPushToken[restored]']);
            expect(unregisterNotificationToken).not.toHaveBeenCalledWith('ExpoPushToken[stale-journal]', expect.anything());
            expect(jest.getTimerCount()).toBe(0);
        } finally {
            jest.useRealTimers();
        }
    });

    it('allows a new login while cleanup runs but orders registration after cleanup', async () => {
        await act(async () => {await provider.loadToken();});
        let finishCleanup;
        unregisterNotificationTokenWithRetry.mockImplementation(() => new Promise(resolve => {finishCleanup = resolve;}));
        await act(async () => {await provider.signOut();});
        registerNotificationToken.mockClear();
        await act(async () => {await provider.signIn('localtester', 'test-only-password');});
        expect(provider.state.isAuthenticated).toBe(true);
        expect(provider.state.token).toBe('login-auth');
        expect(provider.getUserMeta).toHaveBeenCalledWith('login-auth');
        expect(registerNotificationToken).not.toHaveBeenCalled();
        await act(async () => {
            finishCleanup();
            await provider.pushCleanup;
        });
        expect(registerNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'login-auth');
        expect(provider.state.token).toBe('login-auth');
    });

    it('does not resume registration after unmount while waiting for old cleanup', async () => {
        await act(async () => {await provider.loadToken();});
        let finishCleanup;
        unregisterNotificationTokenWithRetry.mockImplementation(() => new Promise(resolve => {finishCleanup = resolve;}));
        await act(async () => {await provider.signOut();});
        await act(async () => {await provider.signIn('localtester', 'test-only-password');});
        const oldProvider = provider;
        const cleanup = provider.pushCleanup;
        Notifications.addPushTokenListener.mockClear();
        registerNotificationToken.mockClear();
        await act(async () => renderer.unmount());
        await act(async () => {
            finishCleanup();
            await cleanup;
        });
        expect(oldProvider.pushSession).toBeNull();
        expect(Notifications.addPushTokenListener).not.toHaveBeenCalled();
        expect(registerNotificationToken).not.toHaveBeenCalled();
    });

    it.each(['', '   ', null, undefined])('does not read/write a shared cleanup journal for username %s', async username => {
        AsyncStorage.getItem.mockImplementation(async key => {
            if (key === 'token') return 'saved-auth';
            if (key === 'username') return username;
            if (key === 'push-tokens:') return '["ExpoPushToken[another-account]"]';
            return null;
        });
        await act(async () => {await provider.loadToken();});
        expect(registerNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');
        expect(provider.pushStorageKey).toBeNull();
        expect(AsyncStorage.getItem.mock.calls.some(([key]) => key.startsWith('push-tokens:'))).toBe(false);
        await act(async () => {
            await provider.signOut();
            await provider.pushCleanup;
        });
        expect(unregisterNotificationTokenWithRetry).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');
        expect(AsyncStorage.setItem.mock.calls.some(([key]) => key.startsWith('push-tokens:'))).toBe(false);
    });

    it.each([null, undefined])('handles a push rejection without an error object (%s)', async error => {
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        getExpoPushTokenAsync.mockRejectedValue(error);
        try {
            await act(async () => {await provider.loadToken();});
            await expect(provider.pushRegistration).resolves.toBeUndefined();
            expect(provider.state.isAuthenticated).toBe(true);
            expect(registerNotificationToken).not.toHaveBeenCalled();
        } finally {
            warning.mockRestore();
        }
    });

    it('converts native token rotations and unregisters the previous Expo token', async () => {
        await act(async () => {await provider.loadToken();});
        const nativeToken = {type: 'android', data: 'rotated-native-token'};
        getExpoPushTokenAsync.mockResolvedValue('ExpoPushToken[rotated]');
        await act(async () => {
            Notifications.addPushTokenListener.mock.calls[0][0](nativeToken);
            await provider.pushRegistration;
        });
        expect(getExpoPushTokenAsync).toHaveBeenLastCalledWith(nativeToken);
        expect(registerNotificationToken).toHaveBeenLastCalledWith('ExpoPushToken[rotated]', 'saved-auth');
        expect(unregisterNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');
        expect(JSON.parse(storage.get('push-tokens:localtester'))).toEqual(['ExpoPushToken[rotated]']);
    });

    it('retries transient registration failures after 2 and 5 seconds, then stops', async () => {
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.useFakeTimers();
        registerNotificationToken.mockRejectedValue(Object.assign(new Error('unavailable'), {status: 503}));
        try {
            await act(async () => {await provider.loadToken();});
            expect(registerNotificationToken).toHaveBeenCalledTimes(1);
            await act(async () => {await jest.advanceTimersByTimeAsync(1999);});
            expect(registerNotificationToken).toHaveBeenCalledTimes(1);
            await act(async () => {await jest.advanceTimersByTimeAsync(1);});
            expect(registerNotificationToken).toHaveBeenCalledTimes(2);
            await act(async () => {await jest.advanceTimersByTimeAsync(5000);});
            expect(registerNotificationToken).toHaveBeenCalledTimes(3);
            await act(async () => {await jest.advanceTimersByTimeAsync(60000);});
            expect(registerNotificationToken).toHaveBeenCalledTimes(3);
            expect(jest.getTimerCount()).toBe(0);
        } finally {
            jest.useRealTimers();
            warning.mockRestore();
        }
    });

    it.each([400, 401, 403])('does not retry a permanent HTTP %s registration error', async status => {
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.useFakeTimers();
        registerNotificationToken.mockRejectedValue(Object.assign(new Error('rejected'), {status}));
        try {
            await act(async () => {await provider.loadToken();});
            await act(async () => {await jest.advanceTimersByTimeAsync(60000);});
            expect(registerNotificationToken).toHaveBeenCalledTimes(1);
            expect(jest.getTimerCount()).toBe(0);
        } finally {
            jest.useRealTimers();
            warning.mockRestore();
        }
    });

    it('recovers from a temporary registration failure on retry', async () => {
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.useFakeTimers();
        registerNotificationToken.mockRejectedValueOnce(new TypeError('offline'));
        try {
            await act(async () => {await provider.loadToken();});
            await act(async () => {await jest.advanceTimersByTimeAsync(2000);});
            expect(registerNotificationToken).toHaveBeenCalledTimes(2);
            expect(jest.getTimerCount()).toBe(0);
        } finally {
            jest.useRealTimers();
            warning.mockRestore();
        }
    });

    it.each(['logout', 'unmount'])('cancels scheduled retries and stale token events on %s', async cleanup => {
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.useFakeTimers();
        registerNotificationToken.mockRejectedValue(new TypeError('offline'));
        try {
            await act(async () => {await provider.loadToken();});
            const oldProvider = provider;
            const oldListener = Notifications.addPushTokenListener.mock.calls[0][0];
            await act(async () => {
                if (cleanup === 'logout') {
                    await provider.signOut();
                    await provider.pushCleanup;
                } else {
                    renderer.unmount();
                }
            });
            await act(async () => {
                oldListener({type: 'android', data: 'stale'});
                await jest.advanceTimersByTimeAsync(60000);
                await oldProvider.pushRegistration;
            });
            expect(registerNotificationToken).toHaveBeenCalledTimes(1);
            expect(removeListener).toHaveBeenCalledTimes(1);
            expect(jest.getTimerCount()).toBe(0);
        } finally {
            jest.useRealTimers();
            warning.mockRestore();
        }
    });

    it.each(['rejected', 'stalled'])('warns about a %s journal read and preserves cleanup for the next sign-in', async failure => {
        jest.useFakeTimers();
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        const key = 'push-tokens:localtester';
        const savedJournal = '["ExpoPushToken[previous-device]"]';
        storage.set(key, savedJournal);
        let finishOldRead;
        let journalReads = 0;
        AsyncStorage.getItem.mockImplementation(async name => {
            if (name === key && ++journalReads === 1) {
                if (failure === 'rejected') throw new Error('Storage unavailable');
                return new Promise(resolve => {finishOldRead = resolve;});
            }
            return storage.get(name) || null;
        });
        try {
            await act(async () => {await provider.loadToken();});
            const oldRegistration = provider.pushRegistration;
            await act(async () => {await provider.signOut();});
            expect(provider.state.token).toBeNull();
            await act(async () => {
                await jest.advanceTimersByTimeAsync(10000);
                await provider.pushCleanup;
            });
            expect(alert).toHaveBeenCalledWith('Signed out', expect.stringContaining('Notification cleanup could not finish'));
            expect(unregisterNotificationTokenWithRetry).not.toHaveBeenCalled();
            expect(storage.get(key)).toBe(savedJournal);
            expect(AsyncStorage.setItem.mock.calls.some(([name]) => name === key)).toBe(false);

            getExpoPushTokenAsync.mockResolvedValue('ExpoPushToken[new-device]');
            await act(async () => {await provider.signIn('localtester', 'test-only-password');});
            expect(unregisterNotificationToken).toHaveBeenCalledWith('ExpoPushToken[previous-device]', 'login-auth');
            expect(JSON.parse(storage.get(key))).toEqual(['ExpoPushToken[new-device]']);
            if (finishOldRead) {
                await act(async () => {
                    finishOldRead(savedJournal);
                    await oldRegistration;
                });
                expect(JSON.parse(storage.get(key))).toEqual(['ExpoPushToken[new-device]']);
            }
            expect(jest.getTimerCount()).toBe(0);
        } finally {
            jest.useRealTimers();
            warning.mockRestore();
            alert.mockRestore();
        }
    });

    it('preserves failed logout cleanup across remounts and isolates account journals', async () => {
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        try {
            await act(async () => {await provider.loadToken();});
            unregisterNotificationTokenWithRetry.mockRejectedValue(new TypeError('offline'));
            await act(async () => {
                await provider.signOut();
                await provider.pushCleanup;
            });
            expect(provider.state.token).toBeNull();
            expect(alert).toHaveBeenCalled();
            expect(JSON.parse(storage.get('push-tokens:localtester'))).toEqual(['ExpoPushToken[restored]']);
            await act(async () => renderer.unmount());
            storage.set('token', 'saved-auth');
            storage.set('push-tokens:other-account', '["ExpoPushToken[other]"]');
            getExpoPushTokenAsync.mockResolvedValue('ExpoPushToken[new-device]');
            unregisterNotificationTokenWithRetry.mockResolvedValue();
            await mountProvider();
            await act(async () => {await provider.loadToken();});
            expect(unregisterNotificationToken).toHaveBeenCalledWith('ExpoPushToken[restored]', 'saved-auth');
            expect(JSON.parse(storage.get('push-tokens:localtester'))).toEqual(['ExpoPushToken[new-device]']);
            expect(JSON.parse(storage.get('push-tokens:other-account'))).toEqual(['ExpoPushToken[other]']);
        } finally {
            warning.mockRestore();
            alert.mockRestore();
        }
    });
});
