import React, {
    useState,
    useContext,
    useEffect,
    useCallback,
    useRef,
    useMemo,
    useLayoutEffect
} from "react";
import {
    View,
    StyleSheet,
    TextInput,
    Alert,
    Text,
    SafeAreaView,
    TouchableOpacity,
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {
    Menu,
    Divider,
    Provider as PaperProvider,
    Card,
    Button
} from 'react-native-paper';
import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import {
    GiftedChat,
    Composer,
    Bubble,
    SystemMessage, InputToolbar, Send
} from 'react-native-gifted-chat';
import {LinearGradient} from 'expo-linear-gradient';
import ChatQuestCard from "../../components/ChatQuestCard";
import {useNavigation} from "@react-navigation/native";
import * as Notifications from 'expo-notifications';
import {Snackbar} from "react-native-paper";

let intervalId = null;

const Chat = ({route}) => {
    const navigation = useNavigation();

    const netContext = useContext(NetworkContext);
    const [messages, setMessages] = useState([]);
    const latestKnownMessageRef = useRef(null);
    const [sharedQuests, setSharedQuests] = useState([]);
    const [userQuests, setUserQuests] = useState([]);
    const [addedQuests, setAddedQuests] = useState({});

    const [members, setMembers] = useState(route.params?.chat_members || []);
    const [chatAdmins, setChatAdmins] = useState(route.params?.chat_admins || []);
    const isGroupChat = members.length > 2;
    const isCurrentUserAdmin = useMemo(
        () => chatAdmins.includes(netContext.username),
        [chatAdmins, netContext.username]
    );

    // Alert when a quest has been added
    const [snackbarVisible, setSnackbarVisible] = useState(false);
    const [snackbarText, setSnackbarText] = useState("");
    const [buddyMap, setBuddyMap] = useState({});

    // Set title of the chat to the buddy or group name and add settings button
    useLayoutEffect(() => {
        navigation.setOptions({
            title: route.params?.name || "Chat",
            headerRight: isGroupChat
                ? () => (
                    <ThemeContext.Consumer>
                        {({currentTheme}) => (
                            <TouchableOpacity
                                style={{marginRight: 15}}
                                onPress={() =>
                                    navigation.navigate("Group Settings", {
                                        chat_id: route.params.chat_id,
                                        name: route.params.name,
                                        chat_members: members,
                                        chat_admins: chatAdmins,
                                        current_user_is_admin: isCurrentUserAdmin,
                                        profile_picture: route.params?.profile_picture,
                                    })
                                }
                            >
                                <Ionicons
                                    name="settings-outline"
                                    size={24}
                                    color={currentTheme.text}
                                />
                            </TouchableOpacity>
                        )}
                    </ThemeContext.Consumer>
                )
                : undefined,
        });
    }, [route.params.name, members, chatAdmins, isGroupChat, isCurrentUserAdmin]);


    useEffect(() => {
        if (route.params?.chat_members) {
            setMembers(route.params.chat_members);
        }
    }, [route.params?.chat_members]);

    useEffect(() => {
        if (route.params?.chat_admins) {
            setChatAdmins(route.params.chat_admins);
        }
    }, [route.params?.chat_admins]);

    useEffect(() => {
        if (route.params?.chatCleared) {
            setMessages([]);
            updateMessages();
        }
    }, [route.params?.chatCleared]);


    useEffect(() => {
        const fetchMemberData = async () => {
            netContext.getSharedQuests().then(setSharedQuests);
            netContext.getUserQuests().then(setUserQuests);
            netContext.fetchBuddy();

            const updatedMembers = [...members];
            for (let i = 0; i < updatedMembers.length; i++) {
                const member = await netContext.fetchUserByUsername(updatedMembers[i].username);
                updatedMembers[i].usermeta.profile_picture = member.profile_picture;
            }
            setMembers(updatedMembers);
        };
        fetchMemberData();
    }, [members]);

    let deleteChat = async () => {
        // Sending the message has to come first, or else you'll be removed from the chat
        // and be unable to send any further messages
        await netContext.sendSystemMessage(route.params.chat_id, netContext.username + " has left the chat.");
        let response_json = await netContext.deleteChat(route.params.chat_id);
        if (response_json != null) {
            navigation.navigate("Friends");
        }
    }


    const updateMessages = () => {
        // console.log("refreshed");
        netContext.getAllChatMessages(route.params.chat_id).then(async updatedMessages => {
            let chatMessages = [];
            for (let i = updatedMessages.length - 1; i >= 0; i--) {
                const member = await netContext.fetchUserByUsername(updatedMessages[i].sender.username);
                updatedMessages[i].sender.usermeta.profile_picture = member.profile_picture;
                chatMessages.push(
                    {
                        _id: i,
                        text: updatedMessages[i].content,
                        createdAt: new Date(updatedMessages[i].time_sent),
                        user: updatedMessages[i].sender.username === netContext.username ? {_id: undefined,} : {
                            _id: updatedMessages[i].sender.username,
                            name: updatedMessages[i].sender.usermeta.firstname + " " + updatedMessages[i].sender.usermeta.lastname,
                            avatar: updatedMessages[i].sender.usermeta.profile_picture
                        },
                        system: updatedMessages[i].message_type.toLowerCase() === "system",
                        quest: updatedMessages[i].quest,
                        submitted_quest: updatedMessages[i].submitted_quest,
                        ai_generated_user_quest: updatedMessages[i].ai_generated_user_quest,
                        messageType: updatedMessages[i].message_type
                    }
                );
            }
            // sort the messages from newest to oldest
            chatMessages.sort((msg1, msg2) => {
                if (msg1.createdAt > msg2.createdAt) {
                    return -1;
                } else if (msg1.createdAt < msg2.createdAt) {
                    return 1;
                } else {
                    return 0;
                }
            });
            setMessages(chatMessages);
        });
        netContext.updateChatLastAccessTime(route.params.chat_id);
    }

    useEffect(() => {

        updateMessages();

        intervalId = setInterval(() => {
            updateMessages()
        }, 5000);

        return () => {
            if (intervalId !== null) {
                clearInterval(intervalId);
            }
        }

    }, [])
    /* useEffect(() => {
        setMessages([
            {
                _id: 2,
                text: 'Are you excited for that new Batman movie? I hear it\'s good!',
                createdAt: new Date(2022, 2, 3, 5, 1, 0, 0),
                user: {
                    _id: 3,
                    name: 'Bob',
                    avatar: 'https://upload.wikimedia.org/wikipedia/commons/1/18/Batman_logo.jpg',
                },
            },
            {
                _id: 1,
                text: 'Hey there buddy!',
                createdAt: new Date(2022, 2, 3, 4, 32, 0, 0),
                user: {
                    _id: 2,
                    name: 'Elon Musk',
                    avatar: 'https://upload.wikimedia.org/wikipedia/commons/d/d8/Elon_Musk_Royal_Society_%28cropped%29.jpg',
                },
            },

        ])
    }, []) */

    const onSend = useCallback((messages = []) => {
        setMessages(previousMessages => GiftedChat.append(previousMessages, messages))
        netContext.sendMessage(route.params.chat_id, messages[0].text);
        netContext.updateChatLastAccessTime(route.params.chat_id);
    }, [])

    // const [messages, setMessages] = useState([])


    // const onSend = useCallback((messages = []) => {
    //     setMessages((previousMessages) => GiftedChat.append(previousMessages, messages))
    // }, [])

    const ChatComposer = (props) => {
        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => (
                    <Composer
                        {...props}
                        textInputStyle={{
                            color: currentTheme.text2,
                            textAlignVertical: "center",
                        }}
                        textInputProps={{
                            ...props.textInputProps,
                            blurOnSubmit: false,
                            multiline: false,
                            selectionColor: currentTheme.headerTitle,
                            onSubmitEditing: () => {
                                if (props.text && props.onSend) {
                                    props.onSend({text: props.text.trim()}, true);
                                }
                            },
                        }}
                    />
                )}
            </ThemeContext.Consumer>
        );
    };

    const renderSharedQuest = (props) => {
        console.log('curr msg type: ', props.currentMessage.messageType);
        console.log('quest id: ', props.currentMessage.ai_generated_user_quest)
        if (props.currentMessage.messageType !== "Share Quest" && props.currentMessage.messageType !== "Share Submitted Quest" && props.currentMessage.messageType !== "Share AI Generated Quest") {
            return <></>;
        } else {
            if (props.currentMessage.messageType === "Share Submitted Quest" && props.currentMessage.submitted_quest != null) {
                console.log(" submitted: ", props.currentMessage.submitted_quest)
                netContext.addSharedQuest(props.currentMessage.submitted_quest.id);
                setAddedQuests({
                    ...addedQuests,
                    [props.currentMessage.submitted_quest.id]: true
                });
                return (
                    <View style={{alignItems: "center"}}>
                        <ChatQuestCard
                            item={props.currentMessage.submitted_quest}
                            props={props}/>
                    </View>
                );
            } else if (props.currentMessage.messageType === "Share Quest" && props.currentMessage.quest != null) {
                return (
                    <View style={{alignItems: "center"}}>
                        <ChatQuestCard item={props.currentMessage.quest}
                                       props={props}/>
                    </View>
                );
            } else if (props.currentMessage.messageType === "Share AI Generated Quest" && props.currentMessage.ai_generated_user_quest != null) {
                return (
                    <View style={{alignItems: "center"}}>
                        <ChatQuestCard
                            item={props.currentMessage.ai_generated_user_quest}
                            props={props}/>
                    </View>
                );
            } else {
                return <></>;
            }
        }
    };

    return (
        <ThemeContext.Consumer>
            {({currentTheme}) => {
                const styles = createStyles(currentTheme);
                return (
                    <SafeAreaView style={{flex: 1}}>
                        <GiftedChat
                            messages={messages}
                            onSend={onSend}
                            renderComposer={ChatComposer}
                            renderCustomView={renderSharedQuest}
                            isCustomViewBottom={true}
                            renderUsernameOnMessage={true}
                            onInputTextChanged={(text) => {
                                if (text !== "" && intervalId !== null) {
                                    // console.log("started typing, so stopping the interval");
                                    clearInterval(intervalId);
                                    intervalId = null;
                                } else if (text === "" && intervalId === null) {
                                    // console.log("finished typing, so starting the interval");
                                    intervalId = setInterval(() => {
                                        updateMessages()
                                    }, 5000);
                                }
                            }}
                            renderSystemMessage={({
                                                      currentMessage,
                                                      containerStyle,
                                                      wrapperStyle,
                                                      textStyle
                                                  }) => {
                                // This style is used if this message's `system` flag is true
                                return <SystemMessage
                                    currentMessage={currentMessage}
                                    textStyle={styles.systemTextStyle}/>
                            }}

                            renderBubble={(props) => (
                                <Bubble
                                    {...props}
                                    wrapperStyle={{
                                        left: {backgroundColor: currentTheme.cardBackground},
                                        right: {
                                            backgroundColor: currentTheme.chatBubble,
                                            marginRight: -40
                                        },
                                    }}
                                    textProps={{style: {color: currentTheme.text2}}}
                                    textStyle={{
                                        left: {color: currentTheme.text2},
                                        right: {color: currentTheme.text2},
                                    }}
                                    timeTextStyle={{
                                        left: {color: currentTheme.text},
                                        right: {color: currentTheme.text2},
                                    }}
                                    style={styles.container}
                                />
                            )}
                            renderInputToolbar={(props) => (
                                <InputToolbar
                                    {...props}
                                    containerStyle={{
                                        backgroundColor: currentTheme.progressCardBackground,
                                        borderTopColor: currentTheme.tabBarBorder,
                                        marginHorizontal: 10,
                                        marginBottom: 5,
                                        borderRadius: 10,
                                        borderWidth: 1,
                                        borderColor: currentTheme.progressCardBackground,
                                    }}
                                    primaryStyle={{
                                        alignItems: 'center',
                                    }}
                                />
                            )}
                            renderSend={(props) => (
                                <Send {...props}>
                                    <View style={{
                                        marginRight: 8,
                                        marginBottom: 8
                                    }}>
                                        <Ionicons name="send" size={20}
                                                  color={currentTheme.headerTitle}/>
                                    </View>
                                </Send>
                            )}
                        />

                        <Snackbar
                            visible={snackbarVisible}
                            onDismiss={() => setSnackbarVisible(false)}
                            action={{
                                label: "Dismiss",
                                onPress: () => setSnackbarVisible(false),
                            }}
                        >
                            {snackbarText}
                        </Snackbar>
                    </SafeAreaView>
                );
            }}
        </ThemeContext.Consumer>
    )
}

const createStyles = (theme) => StyleSheet.create({
    input: {
        width: "90%",
        fontSize: 18,
        fontWeight: "500",
        height: 55,
        backgroundColor: theme ? theme.text : "transparent",
        color: "green",
        margin: 10,
        padding: 8,
        borderRadius: 14,
    },

    linearGradient: {
        flex: 1,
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
    checkbox: {
        alignSelf: "center",
    },
    label: {
        margin: 8,
        fontWeight: "bold",
    },
    systemTextStyle: {
        color: "gray",
        fontWeight: "bold",
        fontSize: 14,
    },

    addSharedQuestButton: {
        backgroundColor: "white",
        width: "85%",
        marginBottom: 5,
        paddingHorizontal: 0,
        fontSize: 1000,
    },
});

export default Chat;
