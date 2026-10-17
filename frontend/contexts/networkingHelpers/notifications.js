import { Platform } from 'react-native'
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import url from "./BackendURL";


// Can use this function below, OR use Expo's Push Notification
// Tool-> https://expo.io/notifications
async function sendPushNotification(expoPushToken) {
    const message = {
        to: expoPushToken,
        sound: 'default',
        title: 'Original Title',
        body: 'And here is the body!',
        data: {data: 'goes here'},
    };

    await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
    });
}

async function registerNotificationToken(expoPushToken, userToken) {
    console.log("are we here")
    await fetch(url + "/api/auth/set-expo-token/",
        {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + userToken,
            },
            body: JSON.stringify({
                expo_token: expoPushToken
            })
        }).then(response => response.json())
        .then(data => console.log(data))
    
    }

// Device setup is independent of Django registration and authentication.
export async function getExpoPushTokenAsync() {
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

    const {data} = await Notifications.getExpoPushTokenAsync({projectId});
    return data;
}

// Preserve the existing login registration entry point for Issue 2.
export async function registerForPushNotificationsAsync(userToken) {
    const token = await getExpoPushTokenAsync();
    if (token) {
        await registerNotificationToken(token, userToken);
    }
    return token;
}
