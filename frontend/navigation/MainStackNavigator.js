import "react-native-gesture-handler";
import React, {useContext, useEffect, useState} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {createStackNavigator} from "@react-navigation/stack";
import {getFocusedRouteNameFromRoute} from "@react-navigation/native";
import {useSafeAreaInsets} from "react-native-safe-area-context";

import {NetworkContext} from "../contexts/Networking";
import {Icon, colors, type} from "../ui";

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

// Existing screens, restyled through the theme and default header
import Profile from "../screens/Profile";
import LibraryScreen from "../screens/LibraryScreen";
import CreateQuest from "../screens/CreateQuest";
import CreateJourney from "../screens/CreateJourney";
import EditQuest from "../screens/EditQuest";
import EditJourney from "../screens/EditJourney";
import QuestSelection from "../screens/QuestSelection";
import UserStatistics from "../screens/UserStatisticsScreen";
import ShareQuest from "../screens/shareQuest";
import Chat from "../screens/Messaging/Chat";
import NewChat from "../screens/NewChat";
import CreateGroupChat from "../screens/CreateGroupChat";
import GroupSettings from "../screens/GroupSettings";
import AddBuddy from "../screens/addBuddy";
import SeeBuddyRequest from "../screens/seeBuddyRequest";
import ContactList from "../screens/ContactList";
import AIChatbot from "../screens/AIChatbot/Chats";
import CreateJourneyScreen from "../screens/JourneyManagement/CreateJourneyScreen";
import CreateQuestScreen from "../screens/JourneyManagement/CreateQuestScreen";
import ManageAllJourneysScreen from "../screens/JourneyManagement/ManageAllJourneysScreen";
import ManageJourneyScreen from "../screens/JourneyManagement/ManageJourneyScreen";
import ManageQuestScreen from "../screens/JourneyManagement/ManageQuestScreen";

const NO_HEADER = {headerShown: false};

// Header for the existing screens that still draw their content under a stack header.
const stackOptions = {
    headerStyle: {backgroundColor: colors.canvas, shadowColor: "transparent", elevation: 0},
    headerTitleAlign: "center",
    headerTitleStyle: {...type.bodyStrong, color: colors.ink},
    headerTintColor: colors.ink,
    headerBackTitleVisible: false,
    cardStyle: {backgroundColor: colors.canvas},
};

/** Routes every tab can open: the quest flow, journeys, profiles and settings. */
const sharedScreens = (Stack) => (
    <Stack.Group>
        <Stack.Screen name="Quest Details" component={QuestDetailScreen} options={NO_HEADER}/>
        <Stack.Screen name="Quest" component={QuestDetailScreen} options={NO_HEADER}/>
        <Stack.Screen name="View Quest" component={QuestDetailScreen} options={NO_HEADER}
                      initialParams={{viewOnly: true}}/>
        <Stack.Screen name="Quest Response" component={QuestResponseScreen} options={NO_HEADER}/>
        <Stack.Screen name="Feedback" component={CheckInScreen} options={NO_HEADER}/>
        <Stack.Screen name="XP" component={QuestCompleteScreen} options={{...NO_HEADER, gestureEnabled: false}}/>
        <Stack.Screen name="Share Quest" component={ShareQuest} options={{title: "Share"}}/>
        <Stack.Screen name="Journey Details" component={JourneyDetailScreen} options={NO_HEADER}/>
        <Stack.Screen name="Shop" component={UnlockScreen} options={NO_HEADER}/>
        <Stack.Screen name="Hidden Quests" component={HiddenQuestsScreen} options={NO_HEADER}/>
        <Stack.Screen name="Settings" component={SettingsScreen} options={NO_HEADER}/>
        <Stack.Screen name="Profile" component={Profile}/>
    </Stack.Group>
);

const TodayStack = createStackNavigator();
const TodayStackNavigator = () => (
    <TodayStack.Navigator screenOptions={stackOptions}>
        <TodayStack.Screen name="Today" component={TodayScreen} options={NO_HEADER}/>
        {sharedScreens(TodayStack)}
    </TodayStack.Navigator>
);

const ExploreStack = createStackNavigator();
const ExploreStackNavigator = () => (
    <ExploreStack.Navigator screenOptions={stackOptions}>
        <ExploreStack.Screen name="Explore" component={ExploreScreen} options={NO_HEADER}/>
        {sharedScreens(ExploreStack)}
    </ExploreStack.Navigator>
);

const BuddiesStack = createStackNavigator();
const BuddiesStackNavigator = () => (
    <BuddiesStack.Navigator screenOptions={stackOptions}>
        <BuddiesStack.Screen name="Buddies" component={BuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="Chat" component={Chat}/>
        <BuddiesStack.Screen name="chat" component={Chat} options={{title: "Chat"}}/>
        <BuddiesStack.Screen name="NewChat" component={NewChat} options={{title: "New chat"}}/>
        <BuddiesStack.Screen name="Create Group Chat" component={CreateGroupChat} options={{title: "New group"}}/>
        <BuddiesStack.Screen name="CreateGroupChat" component={CreateGroupChat} options={{title: "New group"}}/>
        <BuddiesStack.Screen name="Group Settings" component={GroupSettings} options={{title: "Group"}}/>
        <BuddiesStack.Screen name="AddBuddy" component={AddBuddy} options={{title: "Add buddies"}}/>
        <BuddiesStack.Screen name="addBuddy" component={AddBuddy} options={{title: "Add buddies"}}/>
        <BuddiesStack.Screen name="Add Buddy" component={AddBuddy} options={{title: "Add buddies"}}/>
        <BuddiesStack.Screen name="SeeBuddyRequest" component={SeeBuddyRequest} options={{title: "Buddy requests"}}/>
        <BuddiesStack.Screen name="seeBuddyRequest" component={SeeBuddyRequest} options={{title: "Buddy requests"}}/>
        <BuddiesStack.Screen name="ContactList" component={ContactList} options={{title: "Contacts"}}/>
        <BuddiesStack.Screen name="AI Chatbot" component={AIChatbot} options={{title: "Thrive guide"}}/>
        <BuddiesStack.Screen name="Chats" component={BuddiesScreen} options={NO_HEADER}/>
        <BuddiesStack.Screen name="Friends" component={BuddiesScreen} options={NO_HEADER}/>
        {sharedScreens(BuddiesStack)}
    </BuddiesStack.Navigator>
);

const YouStack = createStackNavigator();
const YouStackNavigator = () => (
    <YouStack.Navigator screenOptions={stackOptions}>
        <YouStack.Screen name="You" component={YouScreen} options={NO_HEADER}/>
        <YouStack.Screen name="History" component={HistoryScreen} options={NO_HEADER}/>
        <YouStack.Screen name="Achievements" component={AchievementsScreen} options={NO_HEADER}/>
        <YouStack.Screen name="Library" component={LibraryScreen} options={{title: "Your library"}}/>
        <YouStack.Screen name="UserStatistics" component={UserStatistics} options={{title: "Statistics"}}/>
        <YouStack.Screen name="Create Quest" component={CreateQuest} options={{title: "New quest"}}/>
        <YouStack.Screen name="NewQuest" component={CreateQuest} options={{title: "New quest"}}/>
        <YouStack.Screen name="Create Journey" component={CreateJourney} options={{title: "New journey"}}/>
        <YouStack.Screen name="Edit Quest" component={EditQuest} options={{title: "Edit quest"}}/>
        <YouStack.Screen name="Edit Journey" component={EditJourney} options={{title: "Edit journey"}}/>
        <YouStack.Screen name="Quest Selection" component={QuestSelection} options={{title: "Pick quests"}}/>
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
                    tabBarActiveTintColor: colors.accent,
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
                <Tab.Screen key={name} name={name} component={tab.component}/>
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
