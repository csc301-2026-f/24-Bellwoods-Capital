import "react-native-gesture-handler";
import React from "react";

// React-Navigation
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import {
  View,
  StyleSheet,
  Text
} from "react-native";
// Logos
import {
  Entypo,
  MaterialCommunityIcons,
  FontAwesome5,
  MaterialIcons,
} from "@expo/vector-icons";

// Various Screens
// import SubmitQuest from "../screens/SubmitQuest";
import NewQuest from "../screens/NewQuest"
import JourneyScreen from "../screens/JourneyScreen";
import JourneyTreeComponent from "../screens/journey_components/JourneyTree";
import QuestScreen from "../screens/QuestScreen";
import QuestFeedbackScreen from "../screens/QuestFeedbackScreen";
import ExploreScreen from "../screens/ExploreScreen";
import Friends from "../screens/Friends";
import AddBuddy from "../screens/addBuddy";
import SeeBuddyRequest from "../screens/seeBuddyRequest";
import Profile from "../screens/Profile";
import CreateJourneyScreen from "../screens/JourneyManagement/CreateJourneyScreen";
import CreateQuestScreen from "../screens/JourneyManagement/CreateQuestScreen";
import ManageAllJourneysScreen from "../screens/JourneyManagement/ManageAllJourneysScreen";
import ManageJourneyScreen from "../screens/JourneyManagement/ManageJourneyScreen";
import ManageQuestScreen from "../screens/JourneyManagement/ManageQuestScreen";
import Settings from "../screens/reminders/Settings";
import Chat from '../screens/Messaging/Chat';
import DisplayChats from "../screens/DisplayChats";
import ContactList from "../screens/ContactList";
import History from "../screens/History";
import ShareQuest from '../screens/shareQuest';
import InterestSurvey from "../screens/InterestSurvey"
import EditProfile from "../screens/EditProfile"
import VideoTutorials from "../screens/TutorialScreen";
import Achievements from "../screens/Achievements"
import UserStatistics from "../screens/UserStatisticsScreen";
import XpScreen from "../screens/XpScreen";
import HomeScreen from "../screens/HomeScreen";

// Import your new ChatSettingsScreen
import ChatSettingsScreen from "../screens/Messaging/ChatSettingsScreen";

// Network file (Networking.js)
import { NetworkContext } from "../contexts/Networking";

// React hooks
import { useContext, useState, useEffect } from "react";
import { useIsFocused } from '@react-navigation/native';


const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

export class MainStack extends React.Component {
  static contextType = NetworkContext;
constructor(props) {
    super(props);
    this.state = {
      totalUnreadMessages: 0,
    };
  }

  componentDidMount() {
    this.fetchTotalUnreadMessages();

    // Set up polling to check for new messages every 5 seconds
    this.interval = setInterval(this.fetchTotalUnreadMessages, 5000);
  }

  componentDidUpdate(prevProps, prevState) {
    // If unread messages count changed, re-render
    if (prevState.totalUnreadMessages !== this.state.totalUnreadMessages) {
      this.fetchTotalUnreadMessages();
    }
  }

  componentWillUnmount() {
    clearInterval(this.interval); // Cleanup on unmount
  }

  fetchTotalUnreadMessages = async () => {
    try {
      const chats = await this.context.getChats();
      if (!chats || chats.length === 0) {
        this.setState({ totalUnreadMessages: 0 });
        return;
      }

      const unreadCounts = await Promise.all(
        chats.map(async (chat) => {
          const unreadCount = await this.context.getNumUnreadMessages(chat.chat_id);
          return unreadCount ? unreadCount.num_unread_messages || 0 : 0;
        })
      );

      const totalUnreadMessages = unreadCounts.reduce((acc, count) => acc + count, 0);
      this.setState({ totalUnreadMessages });
    } catch (error) {
      console.log("Error fetching total unread messages:", error);
      this.setState({ totalUnreadMessages: 0 });
    }
  };


  render() {
    
    return (
      <Tab.Navigator
        screenOptions={
          ({ route }) => ({
            tabBarHideOnKeyboard: true,
            headerShown: false,
            tabBarStyle: [
              {
                display: 'flex',
              },
              null,
            ],
            tabBarIcon: ({ color, size }) => {
              const modules = {
                Home: "MaterialIcons",
                Submit: "MaterialComm",
                Journey: "Entypo",
                Explore: "MaterialIcons",
                Chats: "FontAwesome",
                ProfileTab: "FontAwesome",
                AchievementsTab: "FontAwesome",
              };
              const icons = {
                Home: "home",
                Submit: "tree",
                Journey: "flower", // or Leaf, rainbow,
                Explore: "explore",
                Chats: "user-friends",
                ProfileTab: "user-alt",
                AchievementsTab: "medal"
              };

              if (modules[route.name] === "MaterialComm") {
                return (
                  <MaterialCommunityIcons
                    name={icons[route.name]}
                    color={color}
                    size={size}
                  />
                );
              } else if (modules[route.name] === "MaterialIcons") {
                return (
                  <MaterialIcons
                    name={icons[route.name]}
                    color={color}
                    size={size}
                  />
                );
              } else if (modules[route.name] === "FontAwesome") {
                return (
                  <FontAwesome5
                    name={icons[route.name]}
                    color={color}
                    size={size}
                  />
                );
              } else if (modules[route.name] === "Entypo") {
                return (
                  <Entypo name={icons[route.name]} color={color} size={size} />
                );
              }
            },
          })
        }
      >
        <Tab.Screen
          name="Home"
          component={HomeStackNavigator}
          options={{ title: "Home" }}
        />
        <Tab.Screen
          name="Explore"
          component={QuestStackNavigator}
          options={{ title: "Explore" }}
        />
        <Tab.Screen 
          name="Journey" 
          component={JourneyStackNavigator} 
          options={{
            title: "Journeys",
          }}
          />
        <Tab.Screen
          name="Chats"
          component={FriendStackNavigator}
          options={{
            tabBarBadge: this.state.totalUnreadMessages > 0 ? this.state.totalUnreadMessages : null, 
          }}
        />

        {/* <Tab.Screen
          name="AchievementsTab"
          component={AchievementsStackNavigator}
          options={{
          title: "Achievements",
          }}
        /> */}

        {/* <Tab.Screen
          name="Submit"
          component={SubmitQuestStackNavigator}
          options={{
            title: "Submit Quests",
          }}
        /> */}
        <Tab.Screen name="ProfileTab"
          component={ProfileStackNavigator}
          options={{ title: "Profile" }}
        />
      </Tab.Navigator>
    );
  }
}

const JourneyStack = createStackNavigator();
const JourneyStackNavigator = ({ navigation, route }) => {
  return (
    <JourneyStack.Navigator>
      <JourneyStack.Screen name="Journeys" options={{ title: "Journeys" }} component={JourneyScreen} />
      <JourneyStack.Screen
        name="JourneyTree"
        component={JourneyTreeComponent}
        options={({ route }) => ({
          title: route.params.journey.name,
          headerTitleStyle: { fontSize: 12 },
        })}
      />
    </JourneyStack.Navigator>
  );
};

const HomeStack = createStackNavigator();
const HomeStackNavigator = ({ navigation, route }) => {
  return (
    <HomeStack.Navigator>
      {/* Main Screen */}
       <HomeStack.Screen 
        name="HomeScreen" 
        component={HomeScreen} 
        options={{ title: "Home" }} 
      />

      <HomeStack.Screen name="Quest" component={QuestScreen} />
      <HomeStack.Screen name="Feedback" component={QuestFeedbackScreen} />
      <Stack.Screen name="Share Quest" component={ShareQuest} />
      <Stack.Screen name="XP" component={XpScreen} />
      <HomeStack.Screen name="History" component={History} />
      <HomeStack.Screen name="New Quest" component={NewQuest} />
    </HomeStack.Navigator>
  );
};

const QuestStack = createStackNavigator();
const QuestStackNavigator = ({ navigation, route }) => {
  return (
    <QuestStack.Navigator>
      <QuestStack.Screen name="Explore" component={ExploreScreen} />
      <QuestStack.Screen name="Quest" component={QuestScreen} />
      <QuestStack.Screen name="Feedback" component={QuestFeedbackScreen} />
      <Stack.Screen name="Share Quest" component={ShareQuest} />
      <Stack.Screen name="XP" component={XpScreen} />
      <QuestStack.Screen name="History" component={History} />
      <QuestStack.Screen name="New Quest" component={NewQuest} />
    </QuestStack.Navigator>
  );
};

const FriendStack = createStackNavigator();
const FriendStackNavigator = ({ navigation, route }) => {
  return (
    <FriendStack.Navigator>
      <FriendStack.Screen name="Chats" component={DisplayChats} />
      <FriendStack.Screen name="addBuddy" component={AddBuddy} options={{ title: "Add Buddy" }} />
      <FriendStack.Screen name="seeBuddyRequest" component={SeeBuddyRequest} options={{ title: "Buddy Requests" }} />
      <FriendStack.Screen name="ContactList" component={ContactList} options={{ title: "Create Chat" }} />
      <FriendStack.Screen name="chat" component={Chat} options={{ title: "Chat" }} />
      <FriendStack.Screen name="displayChats" component={DisplayChats} options={{ title: "Chats" }} />

      <FriendStack.Screen name="Quest" component={QuestScreen} />
      <FriendStack.Screen name="Feedback" component={QuestFeedbackScreen} />
      <FriendStack.Screen name="XP" component={XpScreen} />
      <FriendStack.Screen name="Share Quest" component={ShareQuest} />

      <FriendStack.Screen
        name="ChatSettings"
        component={ChatSettingsScreen}
        options={{ title: "Chat Settings" }}
      />
    </FriendStack.Navigator>
  );
};

const ProfileStack = createStackNavigator();
const ProfileStackNavigator = ({ navigation, route }) => {
  return (
    <ProfileStack.Navigator>
      <ProfileStack.Screen
        name="Profile"
        component={Profile}
        options={{
          headerRight: () => (
            <MaterialIcons
              style={styles.settings}
              name="settings"
              color="#590de4"
              size={20}
              onPress={() => navigation.navigate("Settings")}
            />
          ),
        }}
      />
      <ProfileStack.Screen name="Create Journey" component={CreateJourneyScreen} />
        <Stack.Screen
          name="Create Quest"
          component={CreateQuestScreen}
          initialParams={{
            journeys: [],
          }}
        />
        <ProfileStack.Screen
          name="Manage Journeys"
          component={ManageAllJourneysScreen}
        />
        <ProfileStack.Screen name="Manage Journey" component={ManageJourneyScreen} />
        <ProfileStack.Screen name="Manage Quest" component={ManageQuestScreen} />
        <ProfileStack.Screen name="Settings" component={Settings} />
        <ProfileStack.Screen name="History" component={History} />
        <ProfileStack.Screen name="Video Tutorials" component={VideoTutorials} />
        <ProfileStack.Screen name="Interest Survey" component={InterestSurvey} />
        <ProfileStack.Screen name="Edit Profile" component={EditProfile} />
        <ProfileStack.Screen name="New Quest" component={NewQuest}/>
        {/* TODO statistics page */}
        <ProfileStack.Screen name="See Lifetime Stats" component={UserStatistics}/>
        <ProfileStack.Screen name="Achievements" component={Achievements}/>
    </ProfileStack.Navigator>
  );
};

const styles = StyleSheet.create({
  input: {
    width: "90%",
    fontSize: 18,
    fontWeight: "500",
    height: 55,
    backgroundColor: "white",
    color: "fuchsia",
    margin: 10,
    padding: 8,
    borderRadius: 14,
  },
  container: {
    flex: 1,
    alignItems: "center",
  },
  inputContainer: {
    marginTop: 30,
    width: "100%",
    alignItems: "center",
  },
  button: {
    fontSize: 14,
    color: "#f194ff",
    fontFamily: "Comfortaa",
    letterSpacing: -0.015,
    width: "90%",
    marginRight: 40,
    marginLeft: 40,
    marginTop: 10,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: "pink",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
  },
  checkboxContainer: {
    flexDirection: "row",
    marginBottom: 20,
    marginTop: 10,
  },
  buttoncontainer: {
    margin: 30,
  },
  checkbox: {
    alignSelf: "center",
  },
  label: {
    margin: 8,
    fontWeight: "bold",
  },
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
  settings: {
    marginRight: 10,
  },
});