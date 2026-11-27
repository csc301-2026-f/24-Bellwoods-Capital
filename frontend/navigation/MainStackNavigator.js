import "react-native-gesture-handler";
import React, {useContext, useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {CardStyleInterpolators, TransitionPresets, createStackNavigator} from "@react-navigation/stack";
import {getFocusedRouteNameFromRoute, useIsFocused} from "@react-navigation/native";
import {Animated} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";

import {NetworkContext} from "../contexts/Networking";
import {Icon, colors, type} from "../ui";
import {isReduceMotion, motion} from "../ui/motion";

// Redesigned screens
import TodayScreen from "../screens/today/TodayScreen";
import QuestDetailScreen from "../screens/quest/QuestDetailScreen";
import QuestResponseScreen from "../screens/quest/QuestResponseScreen";
import CheckInScreen from "../screens/quest/CheckInScreen";
import QuestCompleteScreen from "../screens/quest/QuestCompleteScreen";
import ExploreScreen from "../screens/explore/ExploreScreen";
import JourneyDetailScreen from "../screens/explore/JourneyDetailScreen";
import UnlockScreen from "../screens/explore/UnlockScreen";
import HiddenQuestsScreen from "../screens/explore/HiddenQuestsScreen";
import BuddiesScreen from "../screens/buddies/BuddiesScreen";
import YouScreen from "../screens/you/YouScreen";
import SettingsScreen from "../screens/you/SettingsScreen";
import HistoryScreen from "../screens/you/HistoryScreen";
import AchievementsScreen from "../screens/you/AchievementsScreen";
import {Interests, Ready, StreakReminderSetup, setupKey} from "../screens/onboarding/SetupScreens";
import {Splash} from "../screens/onboarding/AuthScreens";

import LibraryScreen from "../screens/you/LibraryScreen";
import QuestFormScreen from "../screens/you/QuestFormScreen";
import JourneyFormScreen from "../screens/you/JourneyFormScreen";
import QuestPickerScreen from "../screens/you/QuestPickerScreen";
import StatisticsScreen from "../screens/you/StatisticsScreen";
import ShareQuestScreen from "../screens/quest/ShareQuestScreen";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import ChatScreen from "../screens/buddies/ChatScreen";
import NewChatScreen from "../screens/buddies/NewChatScreen";
import GroupSettingsScreen from "../screens/buddies/GroupSettingsScreen";
import AddBuddiesScreen from "../screens/buddies/AddBuddiesScreen";
import BuddyRequestsScreen from "../screens/buddies/BuddyRequestsScreen";
import GuideScreen from "../screens/buddies/GuideScreen";
// Admin-only journey tools, unreachable from the app's own screens: left in their old look.
import CreateJourneyScreen from "../screens/JourneyManagement/CreateJourneyScreen";
import CreateQuestScreen from "../screens/JourneyManagement/CreateQuestScreen";
import ManageAllJourneysScreen from "../screens/JourneyManagement/ManageAllJourneysScreen";
import ManageJourneyScreen from "../screens/JourneyManagement/ManageJourneyScreen";
import ManageQuestScreen from "../screens/JourneyManagement/ManageQuestScreen";

const NO_HEADER = {headerShown: false};

// Screens closed with an "x" (forms, new chat, share) slide up from the bottom; everything else slides in from the right.
// No swipe-down to close them (#122): that swipe grabbed drags in every direction over most of the screen, so lists on
// these screens couldn't scroll. The x and Android Back still close them.
const SHEET = {
    ...NO_HEADER,
    ...TransitionPresets.ModalSlideFromBottomIOS,
    gestureEnabled: false,
};

/** A sheet that only closes with its own close button (for forms, where a stray drag would lose typing). */
const FORM_SHEET = {...SHEET, gestureEnabled: false};

// Header for the admin-only screens that still draw their content under a stack header.
const stackOptions = {
    headerStyle: {backgroundColor: colors.canvas, shadowColor: "transparent", elevation: 0},
    headerTitleAlign: "center",
    headerTitleStyle: {...type.bodyStrong, color: colors.ink},
    headerTintColor: colors.ink,
    headerBackTitleVisible: false,
    cardStyle: {backgroundColor: colors.canvas},
    ...TransitionPresets.SlideFromRightIOS,
    gestureEnabled: true,
};

/** Stack screen options, with transitions turned into a quick fade when Reduce Motion is on. */
const screenOptions = () => (isReduceMotion()
    ? {...stackOptions, cardStyleInterpolator: CardStyleInterpolators.forFadeFromCenter,
        transitionSpec: {open: {animation: "timing", config: {duration: 150}},
            close: {animation: "timing", config: {duration: 150}}}}
    : stackOptions);

/** Fades a tab's content in when you switch to it. */
const withTabFade = (Component) => {
    const Faded = (props) => {
        const focused = useIsFocused();
        const opacity = React.useRef(new Animated.Value(1)).current;
        React.useEffect(() => {
            if (!focused || isReduceMotion()) return;
            opacity.setValue(0.4);
            Animated.timing(opacity, {toValue: 1, duration: motion.base, easing: motion.ease, useNativeDriver: true}).start();
        }, [focused]);
        return (
            <Animated.View style={{flex: 1, opacity}}>
                <Component {...props}/>
            </Animated.View>
        );
    };
    return Faded;
};

/** Routes every tab can open: the quest flow, journeys, the quest and journey forms, profiles and settings. */
const sharedScreens = (Stack) => (
    <Stack.Group>
        <Stack.Screen name="Quest Details" component={QuestDetailScreen} options={NO_HEADER}/>
        <Stack.Screen name="Quest" component={QuestDetailScreen} options={NO_HEADER}/>
        <Stack.Screen name="View Quest" component={QuestDetailScreen} options={NO_HEADER}
                      initialParams={{viewOnly: true}}/>
        <Stack.Screen name="Quest Response" component={QuestResponseScreen} options={NO_HEADER}/>
        <Stack.Screen name="Feedback" component={CheckInScreen} options={NO_HEADER}/>
        <Stack.Screen name="XP" component={QuestCompleteScreen} options={{...NO_HEADER, gestureEnabled: false}}/>
        <Stack.Screen name="Share Quest" component={ShareQuestScreen} options={{...SHEET, gestureEnabled: false}}/>
        <Stack.Screen name="Journey Details" component={JourneyDetailScreen} options={NO_HEADER}/>
        <Stack.Screen name="Shop" component={UnlockScreen} options={NO_HEADER}/>
        <Stack.Screen name="Hidden Quests" component={HiddenQuestsScreen} options={NO_HEADER}/>
        <Stack.Screen name="Settings" component={SettingsScreen} options={NO_HEADER}/>
        <Stack.Screen name="Profile" component={ProfileScreen} options={NO_HEADER}/>
        {/* Reuse the matching chat for Buddies/Profile entry points as well as notification taps. */}
        <Stack.Screen name="Chat" component={ChatScreen} options={NO_HEADER}
                      getId={({params}) => params?.chat_id}/>
        {/* Legacy route name keeps the same identity rule as the canonical Chat route. */}
        <Stack.Screen name="chat" component={ChatScreen} options={NO_HEADER}
                      getId={({params}) => params?.chat_id}/>
        <Stack.Screen name="Group Settings" component={GroupSettingsScreen} options={NO_HEADER}/>
        {/* No drag-to-close on the quest form: dragging to scroll was closing it and losing the input (#3). */}
        <Stack.Screen name="Create Quest" component={QuestFormScreen} options={FORM_SHEET}/>
        <Stack.Screen name="NewQuest" component={QuestFormScreen} options={FORM_SHEET}/>
        <Stack.Screen name="Edit Quest" component={QuestFormScreen} options={FORM_SHEET}/>
        <Stack.Screen name="Create Journey" component={JourneyFormScreen} options={SHEET}/>
        <Stack.Screen name="Edit Journey" component={JourneyFormScreen} options={SHEET}/>
        <Stack.Screen name="Quest Selection" component={QuestPickerScreen} options={NO_HEADER}/>
    </Stack.Group>
);

const TodayStack = createStackNavigator();
const TodayStackNavigator = () => (
    <TodayStack.Navigator screenOptions={screenOptions}>
        <TodayStack.Screen name="Today" component={TodayScreen} options={NO_HEADER}/>
        {sharedScreens(TodayStack)}
    </TodayStack.Navigator>
);

const ExploreStack = createStackNavigator();
const ExploreStackNavigator = () => (
    <ExploreStack.Navigator screenOptions={screenOptions}>
        <ExploreStack.Screen name="Explore" component={ExploreScreen} options={NO_HEADER}/>
        {sharedScreens(ExploreStack)}
    </ExploreStack.Navigator>
);

const BuddiesStack = createStackNavigator();
const BuddiesStackNavigator = () => (
    <BuddiesStack.Navigator screenOptions={screenOptions}>
        <BuddiesStack.Screen name="Buddies" component={BuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="NewChat" component={NewChatScreen} options={SHEET}/>
        <BuddiesStack.Screen name="Create Group Chat" component={NewChatScreen} options={SHEET}/>
        <BuddiesStack.Screen name="CreateGroupChat" component={NewChatScreen} options={SHEET}/>
        <BuddiesStack.Screen name="AddBuddy" component={AddBuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="addBuddy" component={AddBuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="Add Buddy" component={AddBuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="ContactList" component={AddBuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="SeeBuddyRequest" component={BuddyRequestsScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="seeBuddyRequest" component={BuddyRequestsScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="AI Chatbot" component={GuideScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="Chats" component={BuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="Friends" component={BuddiesScreen} options={NO_HEADER}/>
        {sharedScreens(BuddiesStack)}
    </BuddiesStack.Navigator>
);

const YouStack = createStackNavigator();
const YouStackNavigator = () => (
    <YouStack.Navigator screenOptions={screenOptions}>
        <YouStack.Screen name="You" component={YouScreen} options={NO_HEADER}/>
        <YouStack.Screen name="History" component={HistoryScreen} options={NO_HEADER}/>
        <YouStack.Screen name="Achievements" component={AchievementsScreen} options={NO_HEADER}/>
        <YouStack.Screen name="Library" component={LibraryScreen} options={NO_HEADER}/>
        <YouStack.Screen name="UserStatistics" component={StatisticsScreen} options={NO_HEADER}/>
        <YouStack.Screen name="CreateJourney" component={CreateJourneyScreen} options={{title: "New journey"}}/>
        <YouStack.Screen name="CreateQuest" component={CreateQuestScreen} options={{title: "New quest"}}
                         initialParams={{journeys: []}}/>
        <YouStack.Screen name="ManageJourneys" component={ManageAllJourneysScreen} options={{title: "Journeys"}}/>
        <YouStack.Screen name="ManageJourney" component={ManageJourneyScreen} options={{title: "Journey"}}/>
        <YouStack.Screen name="Manage Journey" component={ManageJourneyScreen} options={{title: "Journey"}}/>
        <YouStack.Screen name="ManageQuest" component={ManageQuestScreen} options={{title: "Quest"}}/>
        <YouStack.Screen name="Manage Quest" component={ManageQuestScreen} options={{title: "Quest"}}/>
        {sharedScreens(YouStack)}
    </YouStack.Navigator>
);

const TABS = {
    TodayTab: {label: "Today", icon: "sun", root: "Today", component: TodayStackNavigator},
    ExploreTab: {label: "Explore", icon: "compass", root: "Explore", component: ExploreStackNavigator},
    BuddiesTab: {label: "Buddies", icon: "users", root: "Buddies", component: BuddiesStackNavigator},
    YouTab: {label: "You", icon: "user-circle", root: "You", component: YouStackNavigator},
};

const Tab = createBottomTabNavigator();
const FADED = Object.fromEntries(Object.entries(TABS).map(([name, tab]) => [name, withTabFade(tab.component)]));
const Tabs = () => {
    const insets = useSafeAreaInsets();
    return (
        <Tab.Navigator
            screenOptions={({route}) => {
                const tab = TABS[route.name];
                const focused = getFocusedRouteNameFromRoute(route) ?? tab.root;
                const visible = focused === tab.root || (route.name === "BuddiesTab" && ["Chats", "Friends"].includes(focused));
                return {
                    headerShown: false,
                    tabBarHideOnKeyboard: true,
                    tabBarLabel: tab.label,
                    tabBarAccessibilityLabel: `${tab.label} tab`,
                    tabBarActiveTintColor: colors.ink,
                    tabBarInactiveTintColor: colors.muted,
                    tabBarLabelStyle: {...type.micro, letterSpacing: 0, marginTop: 2},
                    tabBarIcon: ({color, focused: on}) => (
                        <Icon name={tab.icon} size={24} color={color} weight={on ? "fill" : "regular"}/>
                    ),
                    tabBarStyle: visible ? {
                        backgroundColor: colors.canvas,
                        borderTopColor: colors.line,
                        borderTopWidth: 1,
                        height: 58 + insets.bottom,
                        paddingTop: 8,
                        elevation: 0,
                        shadowOpacity: 0,
                    } : {display: "none"},
                };
            }}
        >
            {Object.entries(TABS).map(([name, tab]) => (
                <Tab.Screen key={name} name={name} component={FADED[name]}/>
            ))}
        </Tab.Navigator>
    );
};

const Root = createStackNavigator();

/** Signed-in app: one-time setup after the first log-in, then the four tabs. */
export const MainStack = () => {
    const context = useContext(NetworkContext);
    const [setupDone, setSetupDone] = useState(null);

    useEffect(() => {
        if (!context.username) return;
        AsyncStorage.getItem(setupKey(context.username)).then((v) => setSetupDone(v === "true"));
    }, [context.username]);

    if (setupDone === null) {
        return <Splash/>;
    }
    return (
        <Root.Navigator screenOptions={{headerShown: false}} initialRouteName={setupDone ? "Tabs" : "Interests"}>
            <Root.Screen name="Interests" component={Interests}/>
            <Root.Screen name="StreakReminderSetup" component={StreakReminderSetup}/>
            <Root.Screen name="Ready" component={Ready} options={{gestureEnabled: false}}/>
            <Root.Screen name="Tabs" component={Tabs}/>
        </Root.Navigator>
    );
};
