import "react-native-gesture-handler";
import React, {useContext} from "react";
import {TouchableOpacity, View, Image, Text, StatusBar} from "react-native";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {createStackNavigator} from "@react-navigation/stack";
import {Ionicons} from "@expo/vector-icons";

// Screens
import LibraryScreen from "../screens/LibraryScreen";
import HomeScreen from "../screens/HomeScreen";
import Community from "../screens/Community";
import Social from "../screens/Social";
import ShopScreen from "../screens/ShopScreen";
import Profile from "../screens/Profile";
import QuestDetails from "../screens/QuestDetails";
import QuestFeedbackScreen from "../screens/QuestFeedbackScreen";
import CreateQuest from "../screens/CreateQuest";
import CreateJourney from "../screens/CreateJourney";
// Import edit screens
import EditQuest from "../screens/EditQuest";
import EditJourney from "../screens/EditJourney";
import FeaturedJourneys from "../screens/FeaturedJourneys";
import JourneyDetails from "../screens/journey_components/JourneyDetails";
import Chat from "../screens/Messaging/Chat";
import DisplayChats from "../screens/DisplayChats";
import NewChat from "../screens/NewChat";
import CreateGroupChat from "../screens/CreateGroupChat";
import GroupSettings from "../screens/GroupSettings";
import AddBuddy from "../screens/addBuddy";
import SeeBuddyRequest from "../screens/seeBuddyRequest";
import ContactList from "../screens/ContactList";
import ShareQuest from "../screens/shareQuest";
import XpScreen from "../screens/XpScreen";
import CreateJourneyScreen
    from "../screens/JourneyManagement/CreateJourneyScreen";
import CreateQuestScreen from "../screens/JourneyManagement/CreateQuestScreen";
import ManageAllJourneysScreen
    from "../screens/JourneyManagement/ManageAllJourneysScreen";
import ManageJourneyScreen
    from "../screens/JourneyManagement/ManageJourneyScreen";
import ManageQuestScreen from "../screens/JourneyManagement/ManageQuestScreen";
import Settings from "../screens/reminders/Settings";
import History from "../screens/History";
import InterestSurvey from "../screens/InterestSurvey";
import Achievements from "../screens/Achievements";
import UserStatistics from "../screens/UserStatisticsScreen";
import AIChatbot from "../screens/AIChatbot/Chats";
import ShopQuestCard from "../components/ShopQuestCard";
import QuestView from "../screens/QuestView";
import QuestSelection from "../screens/QuestSelection";
import {getFocusedRouteNameFromRoute} from '@react-navigation/native';

// Contexts
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import GlobalLeaderboard from "../screens/GlobalLeaderboard";
import FriendsLeaderboard from "../screens/FriendsLeaderboard";

const Tab = createBottomTabNavigator();

export class MainStack extends React.Component {
    static contextType = NetworkContext;

    constructor(props) {
        super(props);
        this.state = {totalUnreadMessages: 0};
    }

    renderIcon = (routeName, color, size, focused, currentTheme) => {
        const iconMapping = {
            Home: {filled: "home", outline: "home-outline"},
            Library: {filled: "book", outline: "book-outline"},
            Community: {filled: "people", outline: "people-outline"},
            Shop: {filled: "cart", outline: "cart-outline"},
            ProfileTab: {filled: "person", outline: "person-outline"},
            AchievementsTab: {filled: "trophy", outline: "trophy-outline"},
        };
        const iconName = focused ? iconMapping[routeName]?.filled : iconMapping[routeName]?.outline;
        if (focused) {
            return (
                <View
                    style={{
                        backgroundColor: currentTheme.iconBackground,
                        borderRadius: 20,
                        paddingHorizontal: 22,
                        paddingVertical: 7,
                    }}
                >
                    <Ionicons name={iconName} color={color} size={size}/>
                </View>
            );
        }
        return <Ionicons name={iconName} color={color} size={size}/>;
    };

    render() {
        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => (
                    <>
                        <StatusBar
                            barStyle={currentTheme.statusBar}
                            backgroundColor={currentTheme.background}
                            translucent={false}
                        />
                        <Tab.Navigator
                            screenOptions={({route}) => ({
                                headerShown: false,
                                tabBarHideOnKeyboard: true,
                                tabBarShowLabel: true,
                                tabBarStyle: ((route) => {
                                    const routeName = getFocusedRouteNameFromRoute(route) ?? '';
                                    const screensWithoutTabBar = [
                                        'Quest Details', 'Quest', 'Feedback', 'XP', 'Share Quest', 'View Quest',
                                        'Chat', 'DisplayChats', 'NewChat', 'Create Group Chat',
                                        'Group Settings', 'Journey Details', 'CreateJourney', 'CreateQuest',
                                        'ManageJourneys', 'ManageJourney', 'ManageQuest', 'Profile', 'Social',
                                        'Settings', 'History', 'Add Buddy', 'seeBuddyRequest', 'ContactList',
                                        'Achievements', 'UserStatistics', 'AI Chatbot', 'InterestSurvey',
                                        'Create Journey', 'NewQuest', 'Journeys', 'AddBuddy', 'SeeBuddyRequest',
                                        'Global', 'Friends', 'AIChatbot', 'Quests', 'Quest Selection', 'Create Quest',
                                        'Edit Quest', 'Edit Journey' 
                                    ];
                                    if (screensWithoutTabBar.includes(routeName)) {
                                        return {display: 'none'};
                                    }
                                    return {
                                        height: 70,
                                        backgroundColor: currentTheme.background,
                                        borderTopWidth: 0.5,
                                        borderTopColor: currentTheme.tabBarBorder,
                                        elevation: 0,
                                        shadowColor: "transparent",
                                        shadowOpacity: 0,
                                        shadowOffset: {width: 0, height: 0},
                                        shadowRadius: 5,
                                    };
                                })(route),
                                tabBarActiveTintColor: currentTheme.activeTint,
                                tabBarInactiveTintColor: currentTheme.inactiveTint,
                                tabBarIcon: ({color, size, focused}) =>
                                    this.renderIcon(route.name, color, size, focused, currentTheme),
                                tabBarLabelStyle: {
                                    paddingBottom: 5,
                                    fontWeight: "600",
                                    fontSize: 12,
                                },
                            })}
                        >
                            <Tab.Screen name="Home"
                                        component={HomeStackNavigator}/>
                            <Tab.Screen
                                name="Community"
                                component={CommunityStackNavigator}
                                options={{
                                    tabBarBadge:
                                        this.state.totalUnreadMessages > 0
                                            ? this.state.totalUnreadMessages
                                            : null,
                                }}
                            />
                            <Tab.Screen name="Library"
                                        component={LibraryStackNavigator}/>
                            <Tab.Screen name="Shop"
                                        component={ShopStackNavigator}/>
                        </Tab.Navigator>
                    </>
                )}
            </ThemeContext.Consumer>
        );
    }
}

// ---------------------
// Stack Navigators
// ---------------------
const CommunityStack = createStackNavigator();
const CommunityStackNavigator = () => {
    const {currentTheme} = useContext(ThemeContext);
    return (
        <CommunityStack.Navigator
            screenOptions={{
                headerStyle: {
                    backgroundColor: currentTheme.background,
                    shadowColor: "transparent"
                },
                headerTitleAlign: "center",
                headerTitleStyle: {
                    fontSize: 20,
                    fontWeight: "bold",
                    color: currentTheme.headerTitle
                },
            }}
        >
            <CommunityStack.Screen name="Community" component={Community}/>
            <CommunityStack.Screen name="Chat" component={Chat}/>
            <CommunityStack.Screen name="AddBuddy" component={AddBuddy}/>
            <CommunityStack.Screen name="SeeBuddyRequest"
                                   component={SeeBuddyRequest}/>
            <CommunityStack.Screen name="ContactList" component={ContactList}/>
            <CommunityStack.Screen name="Profile" component={Profile}/>
            <CommunityStack.Screen name="DisplayChats"
                                   component={DisplayChats}/>
            <CommunityStack.Screen name="NewChat" component={NewChat}/>
            <CommunityStack.Screen name="Create Group Chat"
                                   component={CreateGroupChat}/>
            <CommunityStack.Screen name="Group Settings"
                                   component={GroupSettings}/>
            <CommunityStack.Screen name="Global" component={GlobalLeaderboard}/>
            <CommunityStack.Screen name="Friends"
                                   component={FriendsLeaderboard}/>
            <CommunityStack.Screen name="AI Chatbot" component={AIChatbot}/>
            <CommunityStack.Screen name="Quest" component={QuestDetails}/>
            <CommunityStack.Screen name="Feedback"
                                   component={QuestFeedbackScreen}/>
            <CommunityStack.Screen name="XP" component={XpScreen}/>
            <CommunityStack.Screen name="Share Quest" component={ShareQuest}/>
            <CommunityStack.Screen name="View Quest" component={QuestView}/>
        </CommunityStack.Navigator>
    );
};

const LibraryStack = createStackNavigator();
const LibraryStackNavigator = () => {
    const {currentTheme} = useContext(ThemeContext);
    return (
        <LibraryStack.Navigator
            screenOptions={{
                headerStyle: {
                    backgroundColor: currentTheme.background,
                    shadowColor: "transparent"
                },
                headerTitleAlign: "center",
                headerTitleStyle: {
                    fontSize: 20,
                    fontWeight: "bold",
                    color: currentTheme.headerTitle
                },
                headerTintColor: currentTheme.text,
            }}
        >
            <LibraryStack.Screen name="Library" component={LibraryScreen}/>
            <LibraryStack.Screen name="Quest Details" component={QuestDetails}/>
            <LibraryStack.Screen name="Feedback"
                                 component={QuestFeedbackScreen}/>
            <LibraryStack.Screen name="Share Quest" component={ShareQuest}/>
            <LibraryStack.Screen name="XP" component={XpScreen}/>
            <LibraryStack.Screen name="History" component={History}/>
            <LibraryStack.Screen name="Create Quest" component={CreateQuest}/>
            <LibraryStack.Screen name="Create Journey"
                                 component={CreateJourney}/>
            <LibraryStack.Screen name="Edit Quest" component={EditQuest}/>
            <LibraryStack.Screen name="Edit Journey" component={EditJourney}/>
            <LibraryStack.Screen name="Journey Details"
                                 component={JourneyDetails}/>
            <LibraryStack.Screen name="View Quest" component={QuestView}/>
            <LibraryStack.Screen name="Quest Selection"
                                 component={QuestSelection}/>
        </LibraryStack.Navigator>
    );
};

const ShopStack = createStackNavigator();
const ShopStackNavigator = () => {
    const {currentTheme} = useContext(ThemeContext);
    return (
        <ShopStack.Navigator
            screenOptions={{
                headerStyle: {
                    backgroundColor: currentTheme.background,
                    shadowColor: "transparent"
                },
                headerTitleAlign: "center",
                headerTitleStyle: {
                    fontSize: 20,
                    fontWeight: "bold",
                    color: currentTheme.headerTitle
                },
            }}
        >
            <ShopStack.Screen name="Shop" component={ShopScreen}/>
            <ShopStack.Screen name="Quest" component={QuestDetails}/>
            <ShopStack.Screen name="Quests" component={ShopQuestCard}/>
            <ShopStack.Screen name="XP" component={XpScreen}/>
            <ShopStack.Screen name="View Quest" component={QuestView}/>
        </ShopStack.Navigator>
    );
};

const HomeStack = createStackNavigator();
const HomeStackNavigator = () => {
    const {currentTheme} = useContext(ThemeContext);
    const {userInfo} = useContext(NetworkContext);

    const initials = `${userInfo?.firstname?.[0] || ""}${userInfo?.lastname?.[0] || ""}`.toUpperCase();

    return (
        <HomeStack.Navigator
            screenOptions={{
                headerStyle: {
                    backgroundColor: currentTheme.background,
                    shadowColor: "transparent"
                },
                headerTitleAlign: "center",
                headerTitleStyle: {
                    fontSize: 20,
                    fontWeight: "bold",
                    color: currentTheme.headerTitle
                },
                headerTintColor: currentTheme.text,
            }}
        >
            <HomeStack.Screen
                name="Home"
                component={HomeScreen}
                options={({navigation}) => ({
                    headerLeft: () => (
                        <TouchableOpacity
                            onPress={() => navigation.navigate("Profile")}
                            style={{marginLeft: 10}}
                        >
                            {userInfo?.profile_picture ? (
                                <Image
                                    source={{uri: userInfo.profile_picture}}
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 16,
                                        borderWidth: 2,
                                        borderColor: currentTheme.inactiveTint,
                                    }}
                                />
                            ) : (
                                <View
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: 16,
                                        backgroundColor: currentTheme.cardBackground,
                                        alignItems: "center",
                                        justifyContent: "center",
                                        borderWidth: 2,
                                        borderColor: currentTheme.inactiveTint,
                                    }}
                                >
                                    <Text style={{
                                        fontWeight: "bold",
                                        color: currentTheme.headerTitle,
                                    }}>{initials}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    ),
                    // headerRight: () => (
                    //     <Ionicons
                    //         name="chatbubble-outline"
                    //         size={30}
                    //         color={currentTheme.inactiveTint}
                    //         style={{marginRight: 10}}
                    //         onPress={() => navigation.navigate('Social')}
                    //     />
                    // ),
                })}
            />
            <HomeStack.Screen name="Profile" component={Profile}
                              options={({navigation}) => ({
                                  headerRight: () => (
                                      <Ionicons
                                          style={{marginRight: 10}}
                                          name="settings-outline"
                                          size={30}
                                          color={currentTheme.inactiveTint}
                                          onPress={() => navigation.navigate("Settings")}
                                      />
                                  ),
                              })}/>
            <HomeStack.Screen name="Social" component={Social}/>
            <HomeStack.Screen name="Quest Details" component={QuestDetails}/>
            <HomeStack.Screen name="Feedback" component={QuestFeedbackScreen}/>
            <HomeStack.Screen name="Share Quest" component={ShareQuest}/>
            <HomeStack.Screen name="XP" component={XpScreen}/>
            <HomeStack.Screen name="Journeys" component={FeaturedJourneys}/>
            <HomeStack.Screen name="Journey Details"
                              component={JourneyDetails}/>
            <HomeStack.Screen name="CreateJourney"
                              component={CreateJourneyScreen}/>
            <HomeStack.Screen name="CreateQuest" component={CreateQuestScreen}
                              initialParams={{journeys: []}}/>
            <HomeStack.Screen name="ManageJourneys"
                              component={ManageAllJourneysScreen}/>
            <HomeStack.Screen name="ManageJourney"
                              component={ManageJourneyScreen}/>
            <HomeStack.Screen name="ManageQuest" component={ManageQuestScreen}/>
            <HomeStack.Screen name="Settings" component={Settings}/>
            <HomeStack.Screen name="History" component={History}/>
            <HomeStack.Screen name="InterestSurvey" component={InterestSurvey}/>
            <HomeStack.Screen name="NewQuest" component={CreateQuest}/>
            <HomeStack.Screen name="UserStatistics" component={UserStatistics}/>
            <HomeStack.Screen name="Achievements" component={Achievements}/>
            <HomeStack.Screen name="Chat" component={Chat}/>
            <HomeStack.Screen name="Add Buddy" component={AddBuddy}/>
            <HomeStack.Screen name="seeBuddyRequest"
                              component={SeeBuddyRequest}/>
            <HomeStack.Screen name="ContactList" component={ContactList}/>
            <HomeStack.Screen name="DisplayChats" component={DisplayChats}/>
            <HomeStack.Screen name="NewChat" component={NewChat}/>
            <HomeStack.Screen name="Create Group Chat"
                              component={CreateGroupChat}/>
            <HomeStack.Screen name="Group Settings" component={GroupSettings}/>
            <HomeStack.Screen name="View Quest" component={QuestView}/>
        </HomeStack.Navigator>
    );
};
