import {Platform} from 'react-native';
import * as Notifications from 'expo-notifications';
import {getExpoPushTokenAsync, isTransientPushError} from '../contexts/networkingHelpers/notifications';

jest.mock('expo-device', () => ({isDevice: true}));
jest.mock('expo-constants', () => ({expoConfig: {extra: {eas: {projectId: 'test-project'}}}}));
jest.mock('../contexts/networkingHelpers/BackendURL', () => 'http://backend.test');
jest.mock('expo-notifications', () => ({
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    getExpoPushTokenAsync: jest.fn(),
    setNotificationChannelAsync: jest.fn(),
    AndroidImportance: {MAX: 5},
    IosAuthorizationStatus: {PROVISIONAL: 3},
}));

async function withFakeClock(test) {
    jest.useFakeTimers();
    try {
        await test();
    } finally {
        // The shared React cleanup hook must not wait on frozen timers.
        jest.useRealTimers();
    }
}

describe('permission prompt and Expo token network timeout', () => {
    const originalPlatform = Platform.OS;

    beforeEach(() => {
        jest.useRealTimers();
        jest.clearAllMocks();
        Platform.OS = 'ios';
        Notifications.getPermissionsAsync.mockResolvedValue({status: 'undetermined', canAskAgain: true});
        Notifications.getExpoPushTokenAsync.mockResolvedValue({data: 'ExpoPushToken[real-device]'});
    });

    afterEach(() => {Platform.OS = originalPlatform;});

    it.each([null, undefined])('classifies an absent error (%s) without throwing', error => {
        expect(isTransientPushError(error)).toBe(false);
    });

    it('still recognizes temporary failures and rejects permanent failures', () => {
        expect(isTransientPushError(new TypeError('offline'))).toBe(true);
        expect(isTransientPushError({code: 'PUSH_TIMEOUT'})).toBe(true);
        expect(isTransientPushError({status: 503})).toBe(true);
        expect(isTransientPushError({status: 401})).toBe(false);
    });

    it('lets the user spend more than 10 seconds deciding before acquiring the token', async () => {
        await withFakeClock(async () => {
            let answerPermission;
            Notifications.requestPermissionsAsync.mockImplementation(() => new Promise(resolve => {answerPermission = resolve;}));
            let settled = false;
            const result = getExpoPushTokenAsync().finally(() => {settled = true;});
            await jest.advanceTimersByTimeAsync(30000);
            expect(settled).toBe(false);
            expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
            expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();

            answerPermission({status: 'granted'});
            await expect(result).resolves.toBe('ExpoPushToken[real-device]');
            expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledTimes(1);
            expect(jest.getTimerCount()).toBe(0);
        });
    });

    it('starts its 10-second timeout only after permission is granted', async () => {
        await withFakeClock(async () => {
            let answerPermission;
            Notifications.requestPermissionsAsync.mockImplementation(() => new Promise(resolve => {answerPermission = resolve;}));
            Notifications.getExpoPushTokenAsync.mockImplementation(() => new Promise(() => {}));
            const result = getExpoPushTokenAsync();
            const failed = expect(result).rejects.toMatchObject({code: 'PUSH_TIMEOUT'});
            await jest.advanceTimersByTimeAsync(30000);
            expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
            answerPermission({status: 'granted'});
            await jest.advanceTimersByTimeAsync(0);
            expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledTimes(1);
            await jest.advanceTimersByTimeAsync(10000);
            await failed;
            expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
            expect(jest.getTimerCount()).toBe(0);
        });
    });

    it('does not request a token when permission is denied', async () => {
        Notifications.requestPermissionsAsync.mockResolvedValue({status: 'denied'});
        await expect(getExpoPushTokenAsync()).resolves.toBeUndefined();
        expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    });

    it('passes a rotated native token to Expo after permission is already granted', async () => {
        Notifications.getPermissionsAsync.mockResolvedValue({status: 'granted'});
        const nativeToken = {type: 'ios', data: 'native-token'};
        await expect(getExpoPushTokenAsync(nativeToken)).resolves.toBe('ExpoPushToken[real-device]');
        expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
        expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({projectId: 'test-project', devicePushToken: nativeToken});
    });
});
