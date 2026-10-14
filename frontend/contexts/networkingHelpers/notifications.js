import { Platform } from 'react-native'
import React from 'react';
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

    await fetch('https://exp.host/--/api/v2/push/send', {       // This is why the notification went to Expo Go instead of the apk.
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

export async function registerForPushNotificationsAsync(userToken) {
    console.log("Registering for push notification")
    let token;
    if (Device.isDevice) {
        const {status: existingStatus} = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
            const {status} = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }
        if (finalStatus !== 'granted') {
            alert('Failed to get push token for push notification!');
            return;
        }
        const res = await Notifications.getExpoPushTokenAsync({ projectId: 'd961525d-9aac-469d-81df-dfec0ab9a153'});
        token = res.data;
        console.log("Expo Push Token: ", token);
        await registerNotificationToken(token, userToken)
    } else {
        // alert('Must use physical device for Push Notifications');
    }

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    return token;
}