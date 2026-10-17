import "react-native-gesture-handler";
import React from "react";
import {NavigationContainer} from "@react-navigation/native";
import WelcomeScreen from "./screens/WelcomeScreen";
import SplashScreen from "./screens/Authentication/SplashScreen";
import LoginStackNavigator from "./navigation/LoginStackNavigator";
import {MainStack} from "./navigation/MainStackNavigator";
import {StatusBar, StyleSheet, Text, View, Bar} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Button} from 'react-native-elements';
import {MD3DarkTheme, Provider as PaperProvider} from 'react-native-paper';
import {DefaultTheme} from '@react-navigation/native';
import {NetworkContext, NetworkContextProvider} from "./contexts/Networking";
import {ThemeContext, ThemeProvider} from "./contexts/ThemeContext";
import {
    getExpoPushTokenAsync
} from "./contexts/networkingHelpers/notifications";
import * as Notifications from 'expo-notifications';
import {Platform} from "react-native";

// Import the new tutorial components
import {TutorialOverlay} from "./components/TutorialOverlay";
import {useTutorial} from "./hooks/useTutorial";
import * as NavigationBar from 'expo-navigation-bar';
import Color from "react-native-gifted-chat/src/Color";

// SDK 52 foreground presentation behavior, shared by Android and iOS.
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

// Create a component that wraps the main content with tutorial
const MainContentWithTutorial = () => {
    const {showTutorial, completeTutorial} = useTutorial();

    return (
        <>
            <NetworkContext.Consumer>
                {(context) => {
                    return context.isLoading ? (
                        <SplashScreen/>
                    ) : context.isAuthenticated ? (
                        <MainStack/>
                    ) : (
                        <LoginStackNavigator/>
                    );
                }}
            </NetworkContext.Consumer>

            <TutorialOverlay
                visible={showTutorial}
                onComplete={completeTutorial}
            />
        </>
    );
};

export default class App extends React.Component {
    navigationRef = React.createRef();

    constructor(props) {
        super(props);
        this.state = {
            welcomeFinished: false,
            expoPushToken: '',
            notification: {},
            channels: [],
        };

        this.notificationListener = null;
        this.responseListener = null;
    }

    async componentDidMount() {
        this.isMountedForNotifications = true;
        this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
            console.log("Notification received:", notification);
            this.setState({notification});
        });

        this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
            console.log("Notification response received:", response);
        });

        try {
            const token = await getExpoPushTokenAsync();
            if (!this.isMountedForNotifications) {
                return;
            }
            if (token) {
                this.setState({expoPushToken: token});
                console.log("Expo Push Token:", token);
            }
            if (Platform.OS === 'android') {
                const channels = await Notifications.getNotificationChannelsAsync();
                if (this.isMountedForNotifications) {
                    this.setState({channels});
                }
                console.log("Android Notification channels:", channels);
            }
        } catch (error) {
            console.error("Error setting up push notifications:", error);
        }
    }

    componentWillUnmount() {
        this.isMountedForNotifications = false;
        if (this.notificationListener) {
            this.notificationListener.remove();
        }

        if (this.responseListener) {
            this.responseListener.remove();
        }
    }

    render() {
        const {
            welcomeFinished,
            expoPushToken,
            notification,
            channels
        } = this.state;
        console.log("Rendering");

        return (
            <PaperProvider>
                <ThemeProvider>
                    <NetworkContextProvider>
                        <ThemeContext.Consumer>
                            {(themeContext) => {
                                const Theme = {
                                    ...DefaultTheme,
                                    colors: {
                                        ...DefaultTheme.colors,
                                        background: themeContext.currentTheme.background,
                                        card: themeContext.currentTheme.cardBackground,
                                        text: themeContext.currentTheme.text,
                                        border: themeContext.currentTheme.tabBarBorder,
                                        primary: themeContext.currentTheme.headerTitle
                                    },
                                };
                                if (Platform.OS === 'android') {
                                    NavigationBar.setBackgroundColorAsync(themeContext.currentTheme.background);
                                    NavigationBar.setButtonStyleAsync(themeContext.currentTheme.navigationBar);
                                }
                                return (
                                    <NavigationContainer
                                        ref={this.navigationRef} theme={Theme}>
                                        <StatusBar
                                            barStyle={themeContext.currentTheme.statusBar}
                                            backgroundColor={themeContext.currentTheme.background}
                                            translucent={false}
                                        />
                                        <MainContentWithTutorial/>
                                    </NavigationContainer>
                                );
                            }}
                        </ThemeContext.Consumer>
                    </NetworkContextProvider>
                </ThemeProvider>
            </PaperProvider>
        );
    }
}
