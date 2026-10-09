async function sendPushNotification(token) {
    const message = {
      to: token,
      sound: 'default',
      title: 'Test Notification',
      body: 'This is a test notification!',
      data: { someData: 'goes here' },
    };
    console.log("Sending push notification");
const response = await fetch('https://exp.host/--/api/v2/push/send', {
  method: 'POST',
  headers: {
    Accept: 'application/json',
      'Accept-encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
  },
  body: JSON.stringify(message),
});

// Check if the HTTP response status code is successful
if (response.ok) {
  const responseData = await response.json(); // Parse the JSON response
  console.log(responseData); // Log the response data to inspect the result
  console.log('Push notification sent successfully');
  return responseData.data.id;
} else {
  // Handle the error case
  console.error('Failed to send push notification, HTTP status:', response.status);
}

  }

  export default sendPushNotification;
  