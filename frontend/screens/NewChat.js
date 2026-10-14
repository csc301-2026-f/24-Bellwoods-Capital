import { NetworkContext } from "../contexts/Networking";
import React, { useContext, useState, useEffect } from "react";
import { useNavigation } from "@react-navigation/native";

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
} from "react-native-paper";

const NewChat = () => {
  const netContext = useContext(NetworkContext);
  const navigation = useNavigation();

  const [chats, setChats] = useState([]);

  const [filteredChats, setFilteredChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener("focus", () => {
      getData();
    });

    return () => {
      unsubscribeFocus();
    };
  }, []);

  const navigateToChat = async (chat_id, name) => {
    // Create the chat if it doesn't exist
    let usedChatId = chat_id;
    if (!chat_id) {
      let group = { name: name + ", " + netContext.username, members: [{ username: name }] };
      let chat = await netContext.createChat(group.name, group.members);
      if (chat !== undefined) {
        await netContext.sendSystemMessage(chat.chat_id,
          "You're now friends, " + netContext.username + " and " + name + "! Say hi!");
        usedChatId = chat.chat_id;
      }
    }

    navigation.navigate("chat", { chat_id: usedChatId, name: name });
  };

  const getData = async () => {
    const buddies = await netContext.fetchBuddy();
    const chats = await netContext.getChats();
    const directChats = chats.filter(chat => chat.members.length === 2);

    const buddyChats = [];
    for (const buddy of buddies) {
      const existingChat = directChats.find(chat =>
        chat.members.some(m => m.username === buddy) &&
        chat.members.some(m => m.username === netContext.username)
      );

      buddyChats.push({
        chat_id: existingChat ? existingChat.chat_id : undefined,
        name: buddy,
      });

      console.log("Buddy chat added", buddyChats[buddyChats.length - 1]);
    }

    setChats(buddyChats);
    setFilteredChats(buddyChats);
    setIsLoading(false);
  }

  const processChatsForDisplay = async (chats) => {
    for (const chat of chats) {
      if (chat.name === netContext.username) continue;

      let name = "";
      for (const member of chat.members) {
        if (member.username !== netContext.username) {
          name += member.username + ", ";
        }
      }
      chat.name = name.substring(0, name.length - 2);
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

  const newGroupChat = () => {
    navigation.navigate("CreateGroupChat");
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
              <Ionicons name="search" size={20} color="gray" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search chats"
                placeholderTextColor="gray"
                value={searchQuery}
                onChangeText={filterChats}
                underlineColor="transparent"
                underlineColorAndroid="transparent"
                selectionColor='rgb(0, 122, 255)'
                activeUnderlineColor='transparent'
                mode="flat"
              />
            </View>

            {/* Create new group chat button */}
            <TouchableOpacity
              style={styles.createGroupButton}
              onPress={newGroupChat}
            >
              <Text style={styles.createGroupButtonText}>Create Group Chat</Text>
            </TouchableOpacity>
          </View>

          {/* Chats */}
          <View style={{ paddingBottom: 50 }}>
            {filteredChats.length === 0 ? (
              <View style={styles.noChatsContainer}>
                <Text style={styles.noChatsText}>Add a buddy to start chatting!</Text>
              </View>
            ) : (
              filteredChats.map((chat, i) => (
                <View key={i}>
                  <_Friend
                    name={chat.name || "Unnamed Chat"}
                    navigateToChat={() => navigateToChat(chat.chat_id, chat.name)}
                  />
                  {chat.chat_id && chat.numUnreadMessages > 0 && (
                    <Badge style={styles.chatRoomBadge}>
                      {chat.numUnreadMessages}
                    </Badge>
                  )}
                </View>
              ))
            )}

          </View>
        </ScrollView>
      )}
    </LinearGradient>
  );
};

export const _Friend = ({ name, navigateToChat }) => {
  return (
    <TouchableOpacity
      style={styles.chat}
      onPress={navigateToChat}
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
    // flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    // paddingHorizontal: 20,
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
  createGroupButton: {
    backgroundColor: "#561d70",
    flex: 1,
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 25,
    height: 40,
    alignItems: "center",
    marginTop: 15,
    elevation: 2,
  },
  createGroupButtonText: {
    color: "white",
    fontSize: 15,
    textAlign: "center",
    width: "100%",
    fontWeight: "bold",
  },
  noChatsContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 50,
  },
  noChatsText: {
    fontSize: 15,
    color: "#561d70",
  },
});

export default NewChat;