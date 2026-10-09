import "react-native-gesture-handler";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import WelcomeScreen from "./screens/WelcomeScreen";
import SplashScreen from "./screens/Authentication/SplashScreen";
import LoginStackNavigator from "./navigation/LoginStackNavigator";
import { MainStack } from "./navigation/MainStackNavigator";
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from 'react-native-elements';
import { Provider as PaperProvider } from 'react-native-paper';
import { DefaultTheme } from '@react-navigation/native';
import { NetworkContext, NetworkContextProvider } from "./contexts/Networking";
import { registerForPushNotificationsAsync } from "./contexts/registerForPushNotificationsAsync";
import YoutubeIframe from "react-native-youtube-iframe";
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default class App extends React.Component {
  navigationRef = React.createRef();
  static contextType = NetworkContext;
  constructor(props) {
    super(props);
    this.state = {
      welcomeFinished: false,
      expoPushToken: '',
      notification: {},
    };

    this.notificationListener = null;
    this.responseListener = null;
  }

  async componentDidMount() {
    // Listener for receiving notifications
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log("did we get here?");
      this.setState({ notification });
    });

    // Listener for handling interactions with received notifications
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log(response);
      this.navigationRef.current?.navigate("Friends");
    });
  }

  componentWillUnmount() {
    // Remove listeners when the component is about to unmount
    if (this.notificationListener) {
      this.notificationListener.remove();
    }

    if (this.responseListener) {
      this.responseListener.remove();
    }
  }

  render() {
    const { welcomeFinished } = this.state;
    console.log("Rendering");

    return (
      <PaperProvider>
        <NetworkContextProvider>
          <NavigationContainer ref={this.navigationRef} theme={Theme}>
            <NetworkContext.Consumer>
              {(context) => {
                return context.isLoading ? (
                  <SplashScreen />
                ) : context.isAuthenticated ? (
                  <MainStack />
                ) : (
                  <LoginStackNavigator />
                );
              }}
            </NetworkContext.Consumer>
          </NavigationContainer>
        </NetworkContextProvider>
      </PaperProvider>
    );
  }
}

const Theme = {
  ...DefaultTheme,
};