import React, { useState, useContext, useEffect, useCallback, useRef, useMemo } from "react";
import {
    View,
    StyleSheet,
    TextInput,
    Alert,
    Text,
    SafeAreaView, 
    TouchableOpacity, 
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Menu, Divider, Provider as PaperProvider, Card, Button } from 'react-native-paper';
import { NetworkContext } from "../../contexts/Networking";
import { GiftedChat, Composer, Bubble, SystemMessage } from 'react-native-gifted-chat';
import { LinearGradient } from 'expo-linear-gradient';
import ChatQuestCard from "../../components/ChatQuestCard";
import { useNavigation } from "@react-navigation/native";
import * as Notifications from 'expo-notifications';


let intervalId = null;

const Chat = ({route}) => {
    const navigation = useNavigation();

    const netContext = useContext(NetworkContext);
    const [messages, setMessages] = useState([]);
    const [visible, setVisible] = useState(false);
    const [menuAnchor, setMenuAnchor] = useState({ x: 0, y: 0 })
    const latestKnownMessageRef = useRef(null);
    const [sharedQuests, setSharedQuests] = useState([]);
    const [userQuests, setUserQuests] = useState([]);
    const [addedQuests, setAddedQuests] = useState({});


    useEffect(() => {
    netContext.getSharedQuests().then(setSharedQuests);
    netContext.getUserQuests().then(setUserQuests);
    }, []);

    const openMenu = () => setVisible(true);
    const closeMenu = () => setVisible(false);

    const onSettingsPress = (event) => {
        const { nativeEvent } = event;
        const anchor = {
          x: nativeEvent.pageX,
          y: nativeEvent.pageY,
        };
    
        setMenuAnchor(anchor);
        openMenu();
    }

    let deleteChat = async() => {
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
        netContext.getAllChatMessages(route.params.chat_id).then(updatedMessages=>{
            let chatMessages = [];
            for(let i = updatedMessages.length-1; i >= 0; i--){
                
                chatMessages.push(
                    {
                        _id: i,
                        text: updatedMessages[i].content,
                        createdAt: new Date(updatedMessages[i].time_sent),
                        user: updatedMessages[i].sender.username == netContext.username ? {_id: undefined, } : {_id: updatedMessages[i].sender.username, name: updatedMessages[i].sender.usermeta.firstname + " " + updatedMessages[i].sender.usermeta.lastname, name: updatedMessages[i].sender.usermeta.firstname + " " + updatedMessages[i].sender.usermeta.lastname},
                        system: updatedMessages[i].message_type.toLowerCase() === "system",
                        quest: updatedMessages[i].quest,
                        submitted_quest: updatedMessages[i].submitted_quest,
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

   
    let showLeaveChatDialog = (leaveChatFunc) => {
        let title = "Leave this chat?";
        let msg = "Are you sure that you want to leave this chat?";
        Alert.alert(
            title,
            msg,
            [
                { text: "No" },
                { text: "Yes", onPress: () => leaveChatFunc()}
            ]
        );
    }

    useEffect(() => {
        
        updateMessages();

        intervalId = setInterval(() => {updateMessages()}, 5000);

        return () => {
            if(intervalId !== null){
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
        <Composer
            {...props}
            textInputProps={{
            ...props.textInputProps,
            blurOnSubmit: false,
            multiline: false,
            onSubmitEditing: () => {
                if (props.text && props.onSend) {
                props.onSend({ text: props.text.trim() }, true)
                }
            },
            }}
        />
        )
    }

    const renderSharedQuest = (props) => {
        console.log('curr msg type: ', props.currentMessage.messageType);
        console.log('quest id: ', props.currentMessage.submitted_quest)
        if (props.currentMessage.messageType !== "Share Quest" && props.currentMessage.messageType !== "Share Submitted Quest") {
            return <></>;
        } else {
            if(props.currentMessage.messageType == "Share Submitted Quest" && props.currentMessage.submitted_quest != null){
                console.log(" submitted: ", props.currentMessage.submitted_quest)
                return (
                    <View style={{alignItems: "center"}}>
                        <ChatQuestCard item={props.currentMessage.submitted_quest}/>
                        <Button
                            style={styles.startQuestButton}
                            mode="elevated"
                            onPress={() => navigation.navigate("Quest", {quest: props.currentMessage.submitted_quest, journey: null})}
                        >START QUEST
                        </Button>
                        <Button
                            style={styles.addSharedQuestButton}
                            mode="elevated"
                            disabled={ addedQuests[props.currentMessage.submitted_quest.id] || 
                                sharedQuests.some((quest) => quest.name === props.currentMessage.submitted_quest.name) || 
                                userQuests.some((quest) => quest.id === props.currentMessage.submitted_quest.id) }
                            onPress={() => {
                                netContext.addSharedQuest(props.currentMessage.submitted_quest.id);
                                setAddedQuests({ ...addedQuests, [props.currentMessage.submitted_quest.id]: true });
                            }}
                        >ADD SHARED QUEST
                        </Button>
                    </View>
                );
            }
            else if (props.currentMessage.messageType == "Share Quest" && props.currentMessage.quest != null)
            {
            return (
                <View style={{alignItems: "center"}}>
                    <ChatQuestCard item={props.currentMessage.quest}/>
                    <Button
                        style={styles.startQuestButton}
                        mode="elevated"
                        onPress={() => navigation.navigate("Quest", {quest: props.currentMessage.quest, journey: null})}
                    >START QUEST
                    </Button>
                </View>
            );}
            else{
                return <></>;
            }
        }
    };

    return (
            <LinearGradient
                colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
                style={styles.linearGradient}
            >
            <View style={styles.menuContainer}>
                <TouchableOpacity style={styles.menuStyles} onPress={onSettingsPress}>
                    <Ionicons name="menu" size={35} color="#632c9e"/>
                </TouchableOpacity>
                <Menu
                    visible={visible}
                    onDismiss={closeMenu}
                    anchor={menuAnchor}
                >
                <Menu.Item
                    title="Chat Settings"
                    onPress={() => {
                    closeMenu();
                    navigation.navigate("ChatSettings", {
                        chat_id: route.params.chat_id,
                    });
                    }}
                />
                </Menu>
            </View>
            <GiftedChat
                messages={messages}
                onSend={onSend} 
                renderComposer={ChatComposer}
                renderCustomView={renderSharedQuest}
                isCustomViewBottom={true}
                renderUsernameOnMessage={true}
                onInputTextChanged = {(text) => {
                    if(text !== "" && intervalId !== null) {
                        // console.log("started typing, so stopping the interval");
                        clearInterval(intervalId);
                        intervalId = null;
                    }
                    else if(text === "" && intervalId === null){
                        // console.log("finished typing, so starting the interval");
                        intervalId = setInterval(() => {updateMessages()}, 5000);
                    }
                }}
                renderSystemMessage={({currentMessage, containerStyle, wrapperStyle, textStyle}) => {
                    // This style is used if this message's `system` flag is true
                    return <SystemMessage currentMessage={currentMessage} textStyle={styles.systemTextStyle}/>
                }}

                renderBubble={props => {
                    return (
                        <Bubble
                            {...props}
                            wrapperStyle={{
                            left: {
                                backgroundColor: '#667',
                            },
                            right: {
                                backgroundColor: '#3A13C3',
                            },
                            }}
                            textProps={{
                            style: {
                                color: "white",
                            },
                            }}
                            textStyle={{
                            left: {
                                color: 'white',
                            },
                            right: {
                                color: '#000',
                            },
                            }}
                            style={styles.container}
                    />
                    );
                }}

                
                
            />

            </LinearGradient>
    )
}

const styles = StyleSheet.create({
    input: {
        width: "90%",
        fontSize: 18,
        fontWeight: "500",
        height: 55,
        backgroundColor: "white",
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
    menuContainer: {
        position: 'absolute',
        right: 8,
        top: 8,
        zIndex: 1
    },
    menuStyles: {
        backgroundColor: "#c1cdf5"
    },
    systemTextStyle: {
        color: "gray",
        fontWeight: "bold",
        fontSize: 14,
    },
    startQuestButton: {
        backgroundColor: "white",
        width: "85%",
        marginBottom: 5,
    },

    addSharedQuestButton: {
        backgroundColor: "white",
        width: "85%", 
        marginBottom: 5,
        paddingHorizontal:0,
        fontSize: 1000,
    },
});

export default Chat;