import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {Alert} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {NetworkContextProvider} from '../contexts/Networking';

jest.mock('expo-notifications', () => ({addPushTokenListener: jest.fn(() => ({remove: jest.fn()}))}));
jest.mock('../contexts/networkingHelpers/BackendURL', () => 'http://backend.test');
jest.mock('../contexts/networkingHelpers/streakReminders', () => ({
    syncStreakReminderTimezone: jest.fn().mockResolvedValue(undefined),
}));

describe('NetworkContextProvider.googleSignIn', () => {
    let renderer;
    let provider;
    let storage;
    const originalFetch = global.fetch;

    function respond(status, body) {
        global.fetch = jest.fn(async () => ({
            ok: status >= 200 && status < 300,
            status,
            json: async () => body,
        }));
    }

    beforeEach(async () => {
        jest.useRealTimers();
        jest.clearAllMocks();
        storage = new Map();
        AsyncStorage.getItem.mockImplementation(async key => storage.get(key) || null);
        AsyncStorage.setItem.mockImplementation(async (key, value) => {storage.set(key, value);});
        AsyncStorage.removeItem.mockImplementation(async key => {storage.delete(key);});
        jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        jest.spyOn(console, 'log').mockImplementation(() => {});

        await act(async () => {
            renderer = TestRenderer.create(
                <NetworkContextProvider ref={instance => {provider = instance;}}>
                    {null}
                </NetworkContextProvider>
            );
        });
        jest.spyOn(provider, 'registerPushToken').mockResolvedValue();
        jest.spyOn(provider, 'getUserMeta').mockResolvedValue({});
        jest.spyOn(provider, 'checkIfAdmin').mockResolvedValue(false);
        jest.spyOn(provider, 'displayNoConnectionAlert').mockImplementation(() => {});
    });

    afterEach(async () => {
        await act(async () => renderer.unmount());
        global.fetch = originalFetch;
        jest.restoreAllMocks();
    });

    it('sends the Google token to the backend and logs in with the returned username', async () => {
        respond(200, {token: 'thrive-token', username: 'newperson', needs_profile: true, created: true});

        let result;
        await act(async () => {
            result = await provider.googleSignIn('google-id-token');
        });

        expect(result).toBe(true);
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toBe('http://backend.test/api/auth/social-login/');
        expect(options.method).toBe('POST');
        expect(JSON.parse(options.body)).toEqual({provider: 'google', id_token: 'google-id-token'});

        expect(provider.state.token).toBe('thrive-token');
        expect(provider.state.isAuthenticated).toBe(true);
        expect(provider.state.username).toBe('newperson');
        expect(storage.get('token')).toBe('thrive-token');
        expect(storage.get('username')).toBe('newperson');
        expect(provider.checkIfAdmin).toHaveBeenCalled();
        expect(provider.getUserMeta).toHaveBeenCalledWith('thrive-token');
        expect(provider.registerPushToken).toHaveBeenCalledWith('thrive-token', 'newperson');
    });

    it('shows the backend message and stays logged out when the backend refuses', async () => {
        respond(401, {response: 'Invalid Google sign-in. Please try again.'});

        let result;
        await act(async () => {
            result = await provider.googleSignIn('bad-token');
        });

        expect(result).toBe(false);
        expect(Alert.alert).toHaveBeenCalledWith(
            'Google sign-in',
            'Invalid Google sign-in. Please try again.',
            expect.any(Array)
        );
        expect(provider.state.isAuthenticated).toBeFalsy();
        expect(storage.has('token')).toBe(false);
        expect(provider.getUserMeta).not.toHaveBeenCalled();
    });

    it('shows a fallback message when the backend is not configured for Google', async () => {
        respond(503, {response: 'Google sign-in is not configured.'});

        let result;
        await act(async () => {
            result = await provider.googleSignIn('token');
        });

        expect(result).toBe(false);
        expect(Alert.alert).toHaveBeenCalledWith(
            'Google sign-in',
            'Google sign-in is not configured.',
            expect.any(Array)
        );
        expect(provider.state.isAuthenticated).toBeFalsy();
    });

    it('does not log in if the backend response is missing the token', async () => {
        respond(200, {username: 'someone'});

        let result;
        await act(async () => {
            result = await provider.googleSignIn('token');
        });

        expect(result).toBe(false);
        expect(provider.state.isAuthenticated).toBeFalsy();
        expect(Alert.alert).toHaveBeenCalled();
    });

    it('shows the no-connection alert instead of crashing when the request fails', async () => {
        global.fetch = jest.fn(async () => {throw new TypeError('Network request failed');});

        let result;
        await act(async () => {
            result = await provider.googleSignIn('token');
        });

        expect(result).toBe(false);
        expect(provider.displayNoConnectionAlert).toHaveBeenCalled();
        expect(provider.state.isAuthenticated).toBeFalsy();
    });

    it('leaves the normal username/password signIn untouched', () => {
        expect(typeof provider.signIn).toBe('function');
        expect(provider.signIn).not.toBe(provider.googleSignIn);
    });
});
