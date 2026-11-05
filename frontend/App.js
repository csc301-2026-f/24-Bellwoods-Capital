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
import * as Notifications from 'expo-notifications';
import {Platform} from "react-native";

// Import the new tutorial components
import {TutorialOverlay} from "./components/TutorialOverlay";
import {useTutorial} from "./hooks/useTutorial";
import WelcomeBack from "./components/animations/WelcomeBack";
import * as NavigationBar from 'expo-navigation-bar';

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
    const {showTutorial, isChecking, completeTutorial} = useTutorial();

    return (
        <>
            <NetworkContext.Consumer>
                {(context) => {
                    return context.isLoading ? (
                        <SplashScreen/>
                    ) : context.isAuthenticated ? (
                        <>
                            <MainStack/>
                            {/* Mounted with the authenticated branch, so it plays once per
                                login or restored session. First-run users get the tutorial
                                instead. */}
                            <WelcomeBack ready={!isChecking} skip={showTutorial}/>
                        </>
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
            notification: {},
        };

        this.notificationListener = null;
        this.responseListener = null;
    }

    componentDidMount() {
        this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
            console.log("Notification received:", notification);
            this.setState({notification});
        });

        this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
            console.log("Notification response received:", response);
        });

    }

    componentWillUnmount() {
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
            notification,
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
