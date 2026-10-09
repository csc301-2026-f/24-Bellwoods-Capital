import { NetworkContext } from "../contexts/Networking";
import React, { useContext, useState, useEffect, useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { Menu } from 'react-native-paper';
import "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";

import {
  StyleSheet,
  _Text,
  SafeAreaView,
  ScrollView,
  View,
  TouchableOpacity,
  _Button,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  TextInput,
  Text,
  ActivityIndicator,
  Badge,
  Switch,
  Modal,
  Title,
  Paragraph,
  Button,
} from "react-native-paper";
// AsyncStorage for tutorials
import AsyncStorage from "@react-native-async-storage/async-storage";
// Youtube iframe player
import YoutubeIframe from "react-native-youtube-iframe";

export default DisplayChats = () => {
  const netContext = useContext(NetworkContext);
  const navigation = useNavigation();

  const [chats, setChats] = useState([]);
  const [filteredChats, setFilteredChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [menuVisible, setMenuVisible] = useState(false);

  // variables related to tutorial
  const [showTutorial, setShowTutorial] = useState(false);
  const [disableTutorial, setDisableTutorial] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Youtube iframe
  const onStateChange = useCallback((state) => {
    if (state === "ended") {
      setPlaying(false);
      Alert.alert("video has finished playing!");
    }
  }, []);

  // Youtube iframe
  const togglePlaying = useCallback(() => {
    setPlaying((prev) => !prev);
  }, []);
  
  // Check tutorial status on component mount
  useEffect(() => {
    const checkTutorialStatus = async () => {
      try {
        const value = await AsyncStorage.getItem('@tutorial_seen_chat');
        if (value !== 'true') {
          setShowTutorial(true);
        }
      } catch (e) {
        console.error('Error reading storage:', e);
      }
    };
   
    checkTutorialStatus();
  }, []);
     
  const handleTutorialClose = async () => {
    if (disableTutorial) {
      try {
        await AsyncStorage.setItem('@tutorial_seen_chat', 'true');
      } catch (e) {
        console.error('Error saving setting:', e);
      }
    }
    setShowTutorial(false);
  };   

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener("focus", () => {
      getData();
    });
    return () => {
      unsubscribeFocus();
    };
  }, []);

  const navigateToChat = (chat_id) => {
    navigation.navigate("chat", { chat_id: chat_id });
  };

  const getData = async () => {
    const chatsFromServer = await netContext.getChats();
    await processChatsForDisplay(chatsFromServer);

    setChats(chatsFromServer);
    setFilteredChats(chatsFromServer);
    setIsLoading(false);
  };

// Rename chat feature - lack of backend testing
  // const processChatsForDisplay = async (chats) => {
  //   for (const chat of chats) {

  //     if (chat.members.length === 2) {
  //       const sortedUsernames = chat.members
  //         .map((m) => m.username.toLowerCase())
  //         .sort()
  //         .join(", ");

  //       if (
  //         !chat.name || 
  //         chat.name.toLowerCase() === sortedUsernames
  //       ) {
  //         const myUsername = netContext.username;
  //         const otherMember = chat.members.find(
  //           (m) => m.username !== myUsername
  //         );
  //         if (otherMember) {
  //           chat.name = otherMember.username;
  //         }
  //       }
  //     }

  //     chat.time = await netContext.getMostRecentMessageTime(chat.chat_id);
  //     chat.numUnreadMessages = (
  //       await netContext.getNumUnreadMessages(chat.chat_id)
  //     ).num_unread_messages;
  //   }

  //   chats.sort((a, b) => {
  //     if (a.time === null) return 1;
  //     if (b.time === null) return -1;
  //     return b.time - a.time;
  //   });
  // };

  const processChatsForDisplay = async (chats) => {
    for (const chat of chats) {
      if (chat.name === netContext.username) continue;

     let displayName = "";

      const otherMembers = chat.members.filter(
        (member) => member.username !== netContext.username
      );

      if (otherMembers.length === 1) {
        // Solo chat
        const other = otherMembers[0];
        const fullName = other.usermeta?.firstname + " " + other.usermeta?.lastname;
        displayName = `${fullName} (@${other.username})`;
      } else {
        // Group chat
        displayName = otherMembers.map((m) => m.username).join(", ");
      }

      chat.name = displayName;
      chat.time = await netContext.getMostRecentMessageTime(chat.chat_id);
      chat.numUnreadMessages = (
        await netContext.getNumUnreadMessages(chat.chat_id)
      ).num_unread_messages;
    }
    chats.sort((a, b) => {
      if (a.time === null) return 1;
      if (b.time === null) return -1;
      return b.time - a.time;
    });
  };


  const _onRefresh = () => {
    setRefreshing(true);
    getData().then(() => {
      setRefreshing(false);
    });
  };

  const filterChats = (query) => {
    setSearchQuery(query);
    if (query.trim() === "") {
      setFilteredChats(chats);
    } else {
      const filtered = chats.filter((chat) =>
        chat.name.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredChats(filtered);
    }
  };

  const contactList = () => {
    navigation.navigate("ContactList");
  };

  return (
    <LinearGradient
      colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
      style={styles.linearGradient}
    >
      {isLoading ? (
        <SafeAreaView style={styles.container}>
          <View style={{ marginTop: 50 }}>
            <ActivityIndicator />
          </View>
        </SafeAreaView>
      ) : (
        <ScrollView
          style={styles.body}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={_onRefresh}
              tintColor={"#6700ee"}
            />
          }
        >
          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <View style={styles.searchBar}>
              <Ionicons
                name="search"
                size={20}
                color="gray"
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search chats"
                placeholderTextColor="gray"
                value={searchQuery}
                onChangeText={filterChats}
                underlineColor="transparent"
                underlineColorAndroid="transparent"
                selectionColor="rgb(0, 122, 255)"
                activeUnderlineColor="transparent"
                mode="flat"
              />
            </View>

            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              anchor={
                <TouchableOpacity
                  style={styles.newChatButton}
                  onPress={() => setMenuVisible(true)}
                >
                  <Ionicons name="add" size={24} color="white" />
                </TouchableOpacity>
              }
            >
              <Menu.Item
                onPress={() => {
                  setMenuVisible(false);
                  navigation.navigate("ContactList");
                }}
                title="Create Group Chat"
              />
              <Menu.Item
                onPress={() => {
                  setMenuVisible(false);
                  navigation.navigate("seeBuddyRequest");
                }}
                title="Incoming Request"
              />
              <Menu.Item
                onPress={() => {
                  setMenuVisible(false);
                  navigation.navigate("addBuddy");
                }}
                title="Add Buddy"
              />
            </Menu>
          </View>

          {/* Chats */}
          <View style={{ paddingBottom: 50 }}>
            {filteredChats.map((chat, i) => (
              <View key={i}>
                <_Friend
                  key={i}
                  name={chat.name}
                  navigateToChat={navigateToChat}
                  chat_id={chat.chat_id}
                />
                {chat.numUnreadMessages > 0 && (
                  <Badge style={styles.chatRoomBadge}>
                    {chat.numUnreadMessages}
                  </Badge>
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      <Modal
        visible={showTutorial}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.tutorialContainer}>

            <TouchableOpacity 
              style={styles.closeButton}
              onPress={handleTutorialClose}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>            

            <Text style={styles.tutorialTitle}>
              Here's a video demonstrating how Chat works! 🗺️
            </Text>

            <View>
              <YoutubeIframe
                height={180}
                play={playing}
                videoId={"53qdFJ1FpKM"}
                onChangeState={onStateChange}
              />
            </View>

            <View style={styles.switchContainer}>
              <Switch
                value={disableTutorial}
                onValueChange={setDisableTutorial}
              />
              <Text style={styles.switchText}>Don't show this again</Text>
            </View>
          </View>
        </View>
      </Modal>
    
    </LinearGradient>
  );
};

export const _Friend = ({ name, navigateToChat, chat_id }) => {
  return (
    <TouchableOpacity
      style={styles.chat}
      onPress={() => navigateToChat(chat_id)}
    >
      <View style={styles.friend}>
        <View style={styles.avatar}>
          <Ionicons name="people" color="#561d70" size={25} />
        </View>
        <View style={styles.textBox}>
          <Text style={styles.name}>
            {name.length > 40 ? name.substring(0, 40) + "..." : name}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  body: {
    padding: 20,
  },
  linearGradient: {
    flex: 1,
  },
  chat: {
    backgroundColor: "white",
    display: "flex",
    alignContent: "center",
    marginVertical: 10,
    borderRadius: 25,
    borderColor: "grey",
    borderWidth: 1,
  },
  friend: {
    padding: 15,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  name: {
    fontSize: 16,
    color: "#561d70",
    fontWeight: "bold",
  },
  avatar: {
    color: "black",
    borderRadius: 50,
    borderWidth: 1,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  textBox: {
    paddingLeft: 10,
    flex: 1,
    justifyContent: "center",
    maxWidth: "80%",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderRadius: 25,
    paddingHorizontal: 15,
    height: 50,
    elevation: 2,
    marginRight: 15,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "black",
    paddingVertical: 0,
    marginLeft: -20,
    marginRight: 5,
    backgroundColor: "transparent",
  },
  newChatButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#561d70",
    alignItems: "center",
    justifyContent: "center",
  },
  searchIcon: {
    marginRight: 10,
  },
  chatRoomBadge: {
    position: "absolute",
    top: 6,
    left: 0,
  },
  tutorialContainer: {
    marginLeft: 8,
    marginRight: 8,
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 15,
    width: '95%',
    // Shadow for iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    // Elevation for Android
    elevation: 5,
    position: 'relative',
  },
  tutorialTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    marginTop: 15, 
    color: '#5f3596',
    textAlign: 'center',
  },
  tutorialText: {
    fontSize: 16,
    color: '#333333', // Explicit text color
    lineHeight: 24,
    marginBottom: 24,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 8,
  },
  switchText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#5f3596', // Purple to match theme
    fontWeight: '500',
  },
  closeButton: {
    position: 'absolute',
    top: 8,
    right: 10,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    padding: 8,
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 36,
    color: '#666',
    lineHeight: 24,
    lineHeight: 34,
    fontWeight: '300',
  },
});
