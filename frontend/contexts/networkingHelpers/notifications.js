import { Platform } from 'react-native'
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import url from "./BackendURL";

const PUSH_REQUEST_TIMEOUT_MS = 10000;

export function isTransientPushError(error) {
    return error instanceof TypeError || error.name === 'AbortError' ||
        error.code === 'PUSH_TIMEOUT' || error.status === 429 || error.status >= 500 ||
        ['ERR_NETWORK', 'ERR_NOTIFICATIONS_NETWORK_ERROR', 'ERR_NOTIFICATIONS_SERVER_ERROR'].includes(error.code);
}

async function withPushTimeout(operation, onTimeout = () => {}) {
    let timer;
    try {
        return await Promise.race([
            Promise.resolve().then(operation),
            new Promise((_, reject) => {
                timer = setTimeout(() => {
                    const error = new Error('Push notification request timed out.');
                    error.code = 'PUSH_TIMEOUT';
                    reject(error);
                    onTimeout();
                }, PUSH_REQUEST_TIMEOUT_MS);
            }),
        ]);
    } finally {
        clearTimeout(timer);
    }
}

async function sendPushTokenRequest(action, expoPushToken, userToken, extra = {}) {
    if (typeof userToken !== 'string' || !userToken.trim()) {
        throw new Error('Push token requests require an authenticated session.');
    }
    if (typeof expoPushToken !== 'string' || !expoPushToken.trim()) {
        throw new Error('Push token requests require an Expo push token.');
    }

    const controller = new AbortController();
    return withPushTimeout(async () => {
        const response = await fetch(`${url}/api/push-tokens/${action}/`, {
            signal: controller.signal,
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: 'Token ' + userToken,
            },
            body: JSON.stringify({expo_token: expoPushToken, ...extra}),
        });

        if (!response.ok) {
            const error = new Error(`Push token ${action} failed (HTTP ${response.status}).`);
            error.status = response.status;
            throw error;
        }

        // Unregistration returns 204 with no JSON body.
        if (response.status === 204) {
            return;
        }
        return response.json();
    }, () => controller.abort());
}

export async function registerNotificationToken(expoPushToken, userToken) {
    return sendPushTokenRequest('register', expoPushToken, userToken, {
        platform: Platform.OS,
    });
}

export async function unregisterNotificationToken(expoPushToken, userToken) {
    return sendPushTokenRequest('unregister', expoPushToken, userToken);
}

export async function unregisterNotificationTokenWithRetry(expoPushToken, userToken) {
    for (let attempt = 0; ; attempt++) {
        try {
            return await unregisterNotificationToken(expoPushToken, userToken);
        } catch (error) {
            if (!isTransientPushError(error) || attempt === 2) throw error;
            await new Promise(resolve => setTimeout(resolve, [500, 1500][attempt]));
        }
    }
}

// Device setup is independent of Django registration and authentication.
async function obtainExpoPushToken(devicePushToken) {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
        return;
    }
    if (!Device.isDevice) {
        console.info('Push notifications must be tested on a physical device.');
        return;
    }

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    const existingPermissions = await Notifications.getPermissionsAsync();
    let permissions = existingPermissions;
    if (permissions.status !== 'granted' && permissions.canAskAgain) {
        permissions = await Notifications.requestPermissionsAsync();
    }
    const isAuthorized = permissions.status === 'granted' ||
        permissions.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
    if (!isAuthorized) {
        console.info('Notifications are not authorized. Enable them in device settings to receive alerts.');
        return;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
        throw new Error('Expo push notifications require an EAS project ID in app configuration.');
    }

    const {data} = await Notifications.getExpoPushTokenAsync({projectId, devicePushToken});
    return data;
}

export async function getExpoPushTokenAsync(devicePushToken) {
    return withPushTimeout(() => obtainExpoPushToken(devicePushToken));
}

// Preserve the existing login registration entry point for Issue 2.
export async function registerForPushNotificationsAsync(userToken) {
    const token = await getExpoPushTokenAsync();
    if (token) {
        await registerNotificationToken(token, userToken);
    }
    return token;
}
