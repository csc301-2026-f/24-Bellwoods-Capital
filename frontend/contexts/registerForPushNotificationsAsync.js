import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import sendPushNotification from './pushnotification';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const registerForPushNotificationsAsync = async () => {
  let token;
  if (Constants.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted' && (await shouldAskForNotifications())) {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      //this is a console.log now so it does it silently
      console.log('Failed to get push token for push notification!');
      return;
    }
    let res;
    try {
      res = await Notifications.getExpoPushTokenAsync({ projectId: 'd961525d-9aac-469d-81df-dfec0ab9a153'});
      console.log(res);
      const token = res.data;

      // Set up the notification handler to display alerts even when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,  // Display the notification as an alert
    shouldPlaySound: false,  // Disable sound for the notification
    shouldSetBadge: false,   // Do not set a badge for the app icon
  }),
});

// Add notification listener for incoming notifications
Notifications.addNotificationReceivedListener(notification => {
  console.log('Notification received:', notification);
  // You can handle the received notification here, such as updating UI or showing a custom alert
});

console.log("Checking receipts");
const receiptId = await sendPushNotification(token);
console.log("Push notification sent, Ticket ID:", receiptId);

console.log("Fetching push receipt for Ticket ID:", receiptId);
const response = await fetch("https://exp.host/--/api/v2/push/getReceipts", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ ids: [receiptId] }) // No need to wrap receiptId in an array
});

const data = await response.json();
console.log("Push receipt:", data);


return token;

    } catch (error) {
      alert(JSON.stringify(error));
    }
  } else {
    // alert('Must use physical device for Push Notifications');
  }

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C'
    });
  }

};


//Returns true if it has been "x" logins since the last time the user was asked for a notification
const shouldAskForNotifications = async () => {
  const loginCount = parseInt(await AsyncStorage.getItem('loginCount')) || 0;
  const newCount = loginCount + 1;

  await AsyncStorage.setItem('loginCount', newCount.toString());

  // Only prompt every 10th login. To change the number of logins just change the 10 to whatever you want
  return newCount % 10 === 0;
};

export { registerForPushNotificationsAsync };
