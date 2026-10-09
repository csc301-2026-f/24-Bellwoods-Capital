import "react-native-gesture-handler";
import React, { useContext } from "react";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import {
  StyleSheet,
  SafeAreaView,
  ScrollView,
  View,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from "react-native";
import { NetworkContext } from "../contexts/Networking";
import { LinearGradient } from 'expo-linear-gradient';
import { TextInput, Text, Button, Provider as PaperProvider } from 'react-native-paper';

import { Dimensions } from "react-native";
import { useState, useEffect } from "react";
import { useNavigation } from '@react-navigation/native';
import { registerForPushNotificationsAsync } from "../contexts/registerForPushNotificationsAsync";

const windowWidth = Dimensions.get('window').width; //full width
const windowHeight = Dimensions.get('window').height; //full height
import * as Notifications from 'expo-notifications';
import { notifyOfNewlyCompletedAchievements } from "./Achievements";

export default function SeeBuddyRequests() {
  let netContext = useContext(NetworkContext);
  let navigation = useNavigation();
  // A list of BuddyRequest components
  let [buddyRequests, setBuddyRequests] = useState([]);
  let [refreshing, setRefreshing] = useState(false);
  let [getPrevBuddyRequests, setPrevBuddyRequests] = useState([]);

  const fetchBuddyRequests = async() => {
    let buddies = await netContext.fetchBuddyRequest();
    let b_requests = [];
    for (let i = 0; i < buddies.length; i++) {
      b_requests.push(<BuddyRequest key={i} buddyName={buddies[i]}/>);
    }
    setPrevBuddyRequests(buddyRequests);
    setBuddyRequests(b_requests);
    return buddies;
  }

  const refreshBuddyRequests = () => {
    setRefreshing(true);
    fetchBuddyRequests().then(() => {
      setRefreshing(false);
    });
  }
  
  const navigateToAddBuddy = () => {
    navigation.navigate("addBuddy");
  }

  // sendNotificationIfNeeded = (buddyRequests) => {
  //   // Determine if there are new buddy requests by comparing the current buddy requests with the previous ones
  //   const isNewRequest = buddyRequests.some((request) => !this.state.prev_b_requests.includes(request));

  //   if (isNewRequest) {
  //     this.sendNotification();
  //   }
  // };

  // sendNotification = async () => {
  //   console.log("sending notification");
  //   await Notifications.scheduleNotificationAsync({
  //     content: {
  //       title: 'New Friend Request',
  //       body: 'You have received a new friend request.',
  //       data: { data: 'goes here' },
  //     },
  //     trigger: null, // This means it will trigger immediately
  //   });
  // };

  useEffect(() => {
    fetchBuddyRequests();
    this.buddyRequestInterval = setInterval(() => {
      console.log("is this running");
      fetchBuddyRequests();
    }, 30000); // Check every 60 seconds
  }, []);

  return (
    <LinearGradient
        colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
        style={styles.linearGradient}>

      <ScrollView style={styles.body} contentContainerStyle={{alignItems: "center", paddingHorizontal: 20}}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refreshBuddyRequests}
          tintColor={"#6700ee"}/>}
        >

          {/* Keeping this button here in case it needs to be added back in the future */}
        {/* <View style={styles.navButtonView}>
          <Button
            autoCapitalize="none"
            style={styles.button}
            title='Send Request'
            mode="contained"
            onPress={navigateToAddBuddy}>
            <Text style={styles.buttonText}> New Buddy Request</Text>
          </Button>
        </View> */}

        {buddyRequests}
        {buddyRequests.length === 0 && <Text style={styles.nothing}> No Buddy Requests</Text>}
      </ScrollView>
    </LinearGradient>
  );
}

function BuddyRequest({buddyName}) {
  // A flag denoting whether this BuddyRequest has been accepted/rejected.
  // True => user has not yet interacted with this BuddyRequest
  // False => This BuddyRequest has been accepted/rejected
  let [opened, setOpened] = useState(true);

  if (!opened) {
    return;
  }

  return (
      <View testID={buddyName} style={styles.buddyRequest}>
        <View style={styles.buddy}>
          <View >
            <View flexDirection="row" alignItems="center">
              <Ionicons name="person-circle-outline" size={40} color="#561d70" />
              <Text style={styles.name}> {buddyName} </Text>
            </View>
          </View>
          <View style={{flexDirection: "row"}}>
            <AcceptBuddyButton setOpened={setOpened} buddyName={buddyName}></AcceptBuddyButton>
            <RejectBuddyButton setOpened={setOpened} buddyName={buddyName}></RejectBuddyButton>
          </View>
        </View>
      </View>
    );
}

function AcceptBuddyButton({setOpened, buddyName}) {
  let navigation = useNavigation();
  let netContext = useContext(NetworkContext);

  const startChatWithNewBuddy = async() => {
    let group = {name: buddyName + ", " + netContext.username, members: [{username: buddyName}]};
    let chat = await netContext.createChat(group.name, group.members);
    if (chat !== undefined) {
      await netContext.sendSystemMessage(chat.chat_id,
          "You're now friends, " + netContext.username + " and " + buddyName + "! Say hi!");
      navigateToChat(chat.chat_id);
    }
  }

  let navigateToChat = (chat_id) => {
    navigation.navigate("chat", {chat_id: chat_id});
  }

  const acceptBuddyRequestAndStartChat = async() => {
    // Adding a friend may trigger an Achievement, so check for any new achievements
    const oldAchievements = await netContext.getAllAchievements();
    await netContext.acceptBuddyRequest(buddyName);
    startChatWithNewBuddy();
    setOpened(false);
    const currAchievements = await netContext.getAllAchievements();
    notifyOfNewlyCompletedAchievements(oldAchievements, currAchievements);
  }

  return (
    <TouchableOpacity
        style={{justifyContent: "flex-end", marginHorizontal: 10}}
        onPress={acceptBuddyRequestAndStartChat}>
      <MaterialIcons name="check" size={30} color="green" />
    </TouchableOpacity>
  );
}

function RejectBuddyButton({setOpened, buddyName}) {
  let netContext = useContext(NetworkContext);

  const rejectBuddyRequest = () => {
    netContext.rejectBuddyRequest(buddyName);
    setOpened(false);
  }

  return (
    <TouchableOpacity
        style={{justifyContent: "flex-end", marginHorizontal: 10}}
        onPress={rejectBuddyRequest}>
      <MaterialIcons name="close" size={30} color="red" />
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },

  body: {
    backgroundColor: "transparent",
    width: windowWidth,
    marginTop: 10,
  },

  name: {
    fontSize: 16,
    // Gives error on iOS
    // fontFamily: "Comfortaa-Regular",
    color: "#561d70",
    fontWeight: "bold",
    textAlign: "justify",
  },
  info: {
    fontSize: 15,
    color: "#22AAAA",
    textAlign: "justify",
  },
  description: {
    fontSize: 16,
    color: "#696969",
    marginTop: 8,
    textAlign: "justify",
  },
  button1: {
    paddingTop: 10,
  },
  button2: { paddingTop: 10 },
  buttoncontainer: { padding: 10 },
  buttonM: {
    left: -35,
    marginTop: 8,
    paddingRight: 10,
  },
  buttonL: {
    left: -20,
    marginTop: 8,
  },

  line: {
    backgroundColor: "#E5E5E5",
    height: 1,
    marginTop: 8,
  },
  navButtonView: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 10,
    marginVertical: 20,
  },
  button: {
    width: 300,
    borderRadius: 50,
    margin: 10,
  },
  buttonText:{
    color: "white"
  },
  buddyRequest: {
    backgroundColor: "white",
    display: "flex",
    alignContent: "center",
    marginVertical: 10,
    borderRadius: 25,
    borderColor: "grey",
    borderWidth: 1,
    width: '100%',
    justifyContent: 'space-between'
  },
  buddy: {
    padding: 15,
    flexDirection:"row",
    alignItems: "center",
    justifyContent: 'space-between'
  }
});
