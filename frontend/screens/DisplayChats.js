import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import React, {useContext, useState, useEffect} from "react";
import {useNavigation} from "@react-navigation/native";
import "react-native-gesture-handler";
import {Ionicons, AntDesign, MaterialCommunityIcons} from "@expo/vector-icons";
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
import {
    Text,
    ActivityIndicator,
    Badge, Avatar,
} from "react-native-paper";
import {TextInput} from "react-native";
import profilePicture from "../components/ProfilePicture";

let DisplayChats;
export default DisplayChats = () => {
    const netContext = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const navigation = useNavigation();
    const [chats, setChats] = useState([]);
    const [filteredChats, setFilteredChats] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [refreshing, setRefreshing] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const unsubscribeFocus = navigation.addListener("focus", async () => {
            setIsLoading(true);
            await getData();
        });
        return () => unsubscribeFocus();
    }, [netContext.username]);

    const navigateToChat = (chat_id, name, members, admins, profile_picture) => {
        navigation.navigate("Chat", {
            chat_id: chat_id,
            name: name,
            chat_members: members,
            chat_admins: admins || [],
            profile_picture,
        });
    };

    const navigateToAIChatbot = () => {
        navigation.navigate("AI Chatbot");
    };

    const getData = async () => {
        const chats = await netContext.getChats();
        const metadata = await netContext.getAllChatMetadata();
        const filteredChats = await processChatsForDisplay(chats, metadata);
        setChats(filteredChats);
        setFilteredChats(filteredChats);
        setIsLoading(false);
    }

    const processChatsForDisplay = async (chats, metadata) => {
        const validChats = [];
        for (const chat of chats) {
            chat.admins = chat.admins || [];
            const meta = metadata[chat.chat_id];
            // If the chat only contains the current user, skip it
            if (chat.members.length === 1) continue;
            // Filter out the current user's name from any chat names
            if (chat.name && chat.name.includes(netContext.username)) {
                const members = chat.name.split(", ").filter(member => member !== netContext.username);
                chat.name = members.join(", ");
            }
            const hasCustomPhoto = !!chat.profile_picture;
            chat.profile_picture = hasCustomPhoto ? chat.profile_picture : chat.members[0].avatar;

            if (chat.members.length === 2) {
                const buddy = await netContext.fetchUserByUsername(chat.name);
                chat.profile_picture = buddy.profile_picture;
                chat.name = buddy.firstname + " " + buddy.lastname;
            }
            chat.time = meta.latest_message_time !== -1
                ? new Date(meta.latest_message_time).getTime()
                : 0;
            chat.numUnreadMessages = meta.num_unread_messages || 0;
            validChats.push(chat);
        }
        validChats.sort((a, b) => b.time - a.time);
        return validChats;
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

    const newChat = () => {
        navigation.navigate("NewChat");
    };

    const createGroupChat = () => {
        navigation.navigate("Create Group Chat");
    };

    const styles = createStyles(currentTheme);

    return (
        <View
            style={[styles.linearGradient, {backgroundColor: currentTheme.background}]}>
            {isLoading ? (
                <SafeAreaView style={styles.container}>
                    <View style={{marginTop: 50}}>
                        <ActivityIndicator color={currentTheme.headerTitle}/>
                    </View>
                </SafeAreaView>
            ) : (
                <>
                    <ScrollView
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={_onRefresh}
                                tintColor={currentTheme.headerTitle}
                            />
                        }
                    >
                        {/* Search Bar */}
                        <View style={styles.searchContainer}>
                            <View style={styles.searchBar}>
                                <Ionicons name="search" size={20}
                                          color={currentTheme.text}
                                          style={styles.searchIcon}/>
                                <TextInput
                                    style={styles.searchInput}
                                    textColor={currentTheme.text}
                                    placeholder="Search chats"
                                    placeholderTextColor={currentTheme.text + "99"}
                                    selectionColor={currentTheme.headerTitle}
                                    value={searchQuery}
                                    onChangeText={filterChats}
                                    underlineColor="transparent"
                                    underlineColorAndroid="transparent"
                                    activeUnderlineColor='transparent'
                                />
                            </View>
                            <TouchableOpacity style={styles.newChatButton}
                                              onPress={createGroupChat}>
                                <Ionicons name="add-outline" size={30}
                                          color={currentTheme.background}/>
                            </TouchableOpacity>
                        </View>
                        {/* Chats */}
                        <View style={{paddingBottom: 50}}>
                            {filteredChats.length === 0 ? (
                                <View style={styles.noChatsContainer}>
                                    <Text style={styles.noChatsText}>Add a buddy
                                        to start chatting!</Text>
                                </View>
                            ) : (
                                filteredChats.map((chat, i) => (
                                    <View key={i}>
                                        <_Friend
                                            name={chat.name}
                                            navigateToChat={() => navigateToChat(chat.chat_id, chat.name, chat.members, chat.admins, chat.profile_picture)}
                                            chat_id={chat.chat_id}
                                            profile_picture={chat.profile_picture}
                                        />
                                        {chat.numUnreadMessages > 0 && (
                                            <Badge style={styles.chatRoomBadge}>
                                                {chat.numUnreadMessages}
                                            </Badge>
                                        )}
                                    </View>
                                ))
                            )}
                        </View>
                    </ScrollView>
                    <TouchableOpacity style={styles.chatbotButton}
                                      onPress={navigateToAIChatbot}>
                        <MaterialCommunityIcons name="robot-excited-outline"
                                                size={30}
                                                color={currentTheme.background}/>
                    </TouchableOpacity>
                </>
            )}
        </View>
    );
};

export const _Friend = ({name, navigateToChat, chat_id, profile_picture}) => {
    const {currentTheme} = useContext(ThemeContext);
    const styles = createStyles(currentTheme);
    let displayName = name.split(' ').filter(word => word.trim() !== '');
    const initials = displayName.length >= 2 ? (displayName[0][0] + displayName[1][0]).toUpperCase() : displayName[0][0].toUpperCase();
    return (
        <TouchableOpacity style={styles.chat} onPress={navigateToChat}>
            <View style={styles.friend}>
                <View style={styles.avatar}>
                    {profile_picture ? (
                        <Avatar.Image size={50}
                                      source={{uri: profile_picture}}/>
                    ) : (
                        // <Avatar.Text
                        //     size={50}
                        //     label={name.substring(0, 2).toUpperCase()}
                        //     style={{
                        //         backgroundColor: currentTheme.headerTitle,
                        //     }}
                        //     labelStyle={{
                        //         color: currentTheme.background,
                        //         fontWeight: 'bold',
                        //         textAlign: 'center',
                        //         textAlignVertical: 'center',
                        //     }}
                        // />
                        <Avatar.Text
                            size={50}
                            label={initials}
                            labelStyle={{
                                color: currentTheme.headerTitle,
                                lineHeight: 36,
                                fontWeight: '400'
                            }}
                            style={{
                                backgroundColor: currentTheme.cardBackground,
                                borderWidth: 2,
                                borderColor: currentTheme.text + "99",
                            }}
                        />
                    )}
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

const createStyles = (theme) => StyleSheet.create({
    body: {
        padding: 20,
    },
    linearGradient: {
        flex: 1,
    },
    chat: {
        backgroundColor: theme.background,
        display: "flex",
        alignContent: "center",
        marginVertical: 10,
        marginHorizontal: 10,
    },
    friend: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
    },
    name: {
        fontSize: 16,
        color: theme.text,
        fontWeight: "bold",
    },
    avatar: {
        color: theme.background,
        backgroundColor: theme.background,
        borderRadius: 100,
        width: 50,
        height: 50,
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
        marginHorizontal: 10,
        marginTop: 10
    },
    searchBar: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: theme.cardBackground,
        borderRadius: 10,
        paddingHorizontal: 10,
        marginRight: 5
    },
    searchInput: {
        fontSize: 16,
        flex: 1,
        padding: 10,
        color: theme.text,
        backgroundColor: "transparent",
    },
    newChatButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.headerTitle,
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
    noChatsContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 50,
    },
    noChatsText: {
        fontSize: 15,
        color: theme.text,
    },
    chatbotButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: theme.headerTitle,
        alignItems: "center",
        justifyContent: "center",
        position: "absolute",
        bottom: 30,
        right: 30,
        zIndex: 1000,
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.3,
        shadowRadius: 3,
    },
});
