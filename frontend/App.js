import "react-native-gesture-handler";
import React, {useContext, useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {NavigationContainer, DefaultTheme} from "@react-navigation/native";
import {StatusBar, Platform} from "react-native";
import {Provider as PaperProvider} from "react-native-paper";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {useFonts} from "expo-font";
import {Fraunces_300Light, Fraunces_400Regular, Fraunces_400Regular_Italic} from "@expo-google-fonts/fraunces";
import {Geist_400Regular, Geist_500Medium, Geist_600SemiBold} from "@expo-google-fonts/geist";
import * as Notifications from "expo-notifications";
import * as NavigationBar from "expo-navigation-bar";
import LoginStackNavigator from "./navigation/LoginStackNavigator";
import {MainStack} from "./navigation/MainStackNavigator";
import {NetworkContext, NetworkContextProvider} from "./contexts/Networking";
import {ThemeContext, ThemeProvider} from "./contexts/ThemeContext";
import {Splash} from "./screens/onboarding/AuthScreens";
import {setupKey} from "./screens/onboarding/SetupScreens";
import WelcomeBack from "./components/animations/WelcomeBack";
import {notificationRoute} from "./utils/notificationRoute";

// SDK 52 foreground presentation behavior, shared by Android and iOS.
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

// Shows the splash while the saved session is checked.
const Boot = () => {
    const context = useContext(NetworkContext);
    useEffect(() => {
        context.loadToken();
    }, []);
    return <Splash/>;
};

// The signed-in app. "Welcome back" plays once per login or restored session, but not for someone
// who hasn't finished setup yet (a brand-new account goes straight into the setup screens).
const SignedIn = () => {
    const context = useContext(NetworkContext);
    const [setupDone, setSetupDone] = useState(null);
    useEffect(() => {
        AsyncStorage.getItem(setupKey(context.username))
            .then((v) => setSetupDone(v === "true"), () => setSetupDone(false));
    }, []);
    return (
        <>
            <MainStack/>
            <WelcomeBack ready={setupDone !== null} skip={!setupDone}/>
        </>
    );
};

// Splash while the saved session loads, then the signed-in app or the welcome flow.
// The redesign replaces the old tutorial overlay with the "How it works" onboarding screen.
const MainContent = () => (
    <NetworkContext.Consumer>
        {(context) => {
            return context.isLoading ? (
                <Boot/>
            ) : context.isAuthenticated ? (
                <SignedIn/>
            ) : (
                <LoginStackNavigator/>
            );
        }}
    </NetworkContext.Consumer>
);

class AppContent extends React.Component {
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

        // Streak reminders open Today; quest reminders open that quest.
        this.responseListener = Notifications.addNotificationResponseReceivedListener(this.openNotification);
        // A tap that launched the app can arrive before this listener exists.
        Notifications.getLastNotificationResponseAsync?.().then((response) => response && this.openNotification(response))
            .catch(() => {});

    }

    openedNotification = null;
    pendingRoute = null;

    openNotification = (response) => {
        const id = response?.notification?.request?.identifier;
        if (id && id === this.openedNotification) return;
        this.openedNotification = id;
        this.pendingRoute = notificationRoute(response?.notification?.request?.content?.data);
        this.flushPendingRoute();
    };

    // Waits until you're signed in and on the tabs (e.g. when the tap launched the app), then opens the route.
    flushPendingRoute = () => {
        const nav = this.navigationRef.current;
        if (!this.pendingRoute || !nav?.isReady()) return;
        const root = nav.getRootState();
        // Not while signed out or still in first-time setup: those don't show the tabs yet.
        if (root?.routes?.[root.index]?.name !== "Tabs") return;
        const route = this.pendingRoute;
        this.pendingRoute = null;
        nav.navigate(...route);
    };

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
            <SafeAreaProvider>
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
                                        ref={this.navigationRef} theme={Theme}
                                        onReady={this.flushPendingRoute} onStateChange={this.flushPendingRoute}>
                                        <StatusBar
                                            barStyle={themeContext.currentTheme.statusBar}
                                            backgroundColor={themeContext.currentTheme.background}
                                            translucent={false}
                                        />
                                        <MainContent/>
                                    </NavigationContainer>
                                );
                            }}
                        </ThemeContext.Consumer>
                    </NetworkContextProvider>
                </ThemeProvider>
            </PaperProvider>
            </SafeAreaProvider>
        );
    }
}

export default function App() {
    const [fontsLoaded] = useFonts({
        Fraunces_300Light, Fraunces_400Regular, Fraunces_400Regular_Italic,
        Geist_400Regular, Geist_500Medium, Geist_600SemiBold,
    });
    if (!fontsLoaded) {
        return null;
    }
    return <AppContent/>;
}
