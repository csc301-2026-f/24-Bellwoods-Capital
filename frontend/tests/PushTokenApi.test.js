import {Platform} from 'react-native';
import {
    registerNotificationToken,
    unregisterNotificationToken,
    unregisterNotificationTokenWithRetry,
} from '../contexts/networkingHelpers/notifications';

jest.mock('expo-device', () => ({isDevice: true}));
jest.mock('expo-constants', () => ({}));
jest.mock('expo-notifications', () => ({}));
jest.mock('../contexts/networkingHelpers/BackendURL', () => 'http://backend.test');

function response(status) {
    return {ok: status >= 200 && status < 300, status,
        json: jest.fn().mockResolvedValue({message: 'Registered'})};
}

async function withFakeClock(test) {
    jest.useFakeTimers();
    try {
        await test();
    } finally {
        jest.useRealTimers();
    }
}

describe('real push-token API helpers with mocked HTTP', () => {
    const originalFetch = global.fetch;
    const originalPlatform = Platform.OS;
    const token = 'ExpoPushToken[api-test]';
    const auth = 'test-auth';

    beforeEach(() => {
        jest.useRealTimers();
        Platform.OS = 'android';
        global.fetch = jest.fn().mockResolvedValue(response(201));
    });

    afterEach(() => {
        global.fetch = originalFetch;
        Platform.OS = originalPlatform;
    });

    it.each([200, 201])('registers with authentication/platform and accepts HTTP %s', async status => {
        global.fetch.mockResolvedValue(response(status));
        await expect(registerNotificationToken(token, auth)).resolves.toEqual({message: 'Registered'});
        expect(global.fetch).toHaveBeenCalledWith('http://backend.test/api/push-tokens/register/', expect.objectContaining({
            method: 'POST',
            headers: {Accept: 'application/json', 'Content-Type': 'application/json', Authorization: 'Token test-auth'},
            body: JSON.stringify({expo_token: token, platform: 'android'}),
        }));
    });

    it('unregisters the selected device and never parses an empty 204 response', async () => {
        const empty = response(204);
        empty.json.mockRejectedValue(new SyntaxError('Empty body'));
        global.fetch.mockResolvedValue(empty);
        await expect(unregisterNotificationToken(token, auth)).resolves.toBeUndefined();
        expect(empty.json).not.toHaveBeenCalled();
        expect(global.fetch).toHaveBeenCalledWith('http://backend.test/api/push-tokens/unregister/', expect.objectContaining({
            method: 'POST', body: JSON.stringify({expo_token: token}),
            headers: expect.objectContaining({Authorization: 'Token test-auth'}),
        }));
    });

    it.each([400, 401, 403, 429, 500])('preserves HTTP %s without trying to parse an error page', async status => {
        const failed = response(status);
        global.fetch.mockResolvedValue(failed);
        await expect(registerNotificationToken(token, auth)).rejects.toMatchObject({status});
        expect(failed.json).not.toHaveBeenCalled();
    });

    it('propagates network failure to the lifecycle retry handler', async () => {
        const offline = new TypeError('Network request failed');
        global.fetch.mockRejectedValue(offline);
        await expect(registerNotificationToken(token, auth)).rejects.toBe(offline);
    });

    it('reports malformed success responses rather than silently accepting them', async () => {
        const invalid = response(201);
        invalid.json.mockRejectedValue(new SyntaxError('Invalid JSON'));
        global.fetch.mockResolvedValue(invalid);
        await expect(registerNotificationToken(token, auth)).rejects.toThrow('Invalid JSON');
    });

    it.each([[null, auth], ['', auth], [token, null], [token, ' ']])(
        'rejects missing token/auth input (%s, %s) before HTTP', async (push, user) => {
            await expect(registerNotificationToken(push, user)).rejects.toThrow();
            expect(global.fetch).not.toHaveBeenCalled();
        },
    );

    it.each([429, 503])('retries temporary HTTP %s cleanup after 500ms and 1500ms', async status => {
        await withFakeClock(async () => {
            global.fetch.mockResolvedValueOnce(response(status))
                .mockResolvedValueOnce(response(status)).mockResolvedValueOnce(response(204));
            const cleanup = unregisterNotificationTokenWithRetry(token, auth);
            await jest.advanceTimersByTimeAsync(499);
            expect(global.fetch).toHaveBeenCalledTimes(1);
            await jest.advanceTimersByTimeAsync(1);
            expect(global.fetch).toHaveBeenCalledTimes(2);
            await jest.advanceTimersByTimeAsync(1499);
            expect(global.fetch).toHaveBeenCalledTimes(2);
            await jest.advanceTimersByTimeAsync(1);
            await expect(cleanup).resolves.toBeUndefined();
            expect(global.fetch).toHaveBeenCalledTimes(3);
            expect(jest.getTimerCount()).toBe(0);
        });
    });

    it('stops cleanup after three failed attempts', async () => {
        await withFakeClock(async () => {
            global.fetch.mockRejectedValue(new TypeError('offline'));
            const cleanup = unregisterNotificationTokenWithRetry(token, auth);
            const rejected = expect(cleanup).rejects.toThrow('offline');
            await jest.advanceTimersByTimeAsync(2000);
            await rejected;
            expect(global.fetch).toHaveBeenCalledTimes(3);
            expect(jest.getTimerCount()).toBe(0);
        });
    });

    it('does not retry an authentication failure during cleanup', async () => {
        await withFakeClock(async () => {
            global.fetch.mockResolvedValue(response(401));
            await expect(unregisterNotificationTokenWithRetry(token, auth)).rejects.toMatchObject({status: 401});
            expect(global.fetch).toHaveBeenCalledTimes(1);
            expect(jest.getTimerCount()).toBe(0);
        });
    });

    it('times out stalled HTTP, aborts its signal, and clears the timeout', async () => {
        await withFakeClock(async () => {
            global.fetch.mockImplementation(() => new Promise(() => {}));
            const request = registerNotificationToken(token, auth);
            const rejected = expect(request).rejects.toMatchObject({code: 'PUSH_TIMEOUT'});
            await jest.advanceTimersByTimeAsync(9999);
            const signal = global.fetch.mock.calls[0][1].signal;
            expect(signal.aborted).toBe(false);
            await jest.advanceTimersByTimeAsync(1);
            await rejected;
            expect(signal.aborted).toBe(true);
            expect(jest.getTimerCount()).toBe(0);
        });
    });

    it('also bounds a stalled response-body read', async () => {
        await withFakeClock(async () => {
            const stalled = response(201);
            stalled.json.mockImplementation(() => new Promise(() => {}));
            global.fetch.mockResolvedValue(stalled);
            const request = registerNotificationToken(token, auth);
            const rejected = expect(request).rejects.toMatchObject({code: 'PUSH_TIMEOUT'});
            await jest.advanceTimersByTimeAsync(10000);
            await rejected;
            expect(stalled.json).toHaveBeenCalledTimes(1);
            expect(jest.getTimerCount()).toBe(0);
        });
    });
});
