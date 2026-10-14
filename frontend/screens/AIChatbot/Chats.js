import React, {
    useState,
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
} from "react";
import {
    View,
    StyleSheet,
    Alert,
    TouchableOpacity,
    SafeAreaView,
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {
    Menu,
    Provider as PaperProvider,
} from "react-native-paper";
import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import {
    GiftedChat,
    Composer,
    Bubble,
    SystemMessage,
    InputToolbar,
    Send
} from "react-native-gifted-chat";
import {useNavigation} from "@react-navigation/native";

const AIChatbot = () => {
    const netContext = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const navigation = useNavigation();
    const [messages, setMessages] = useState([]);
    const [menuVisible, setMenuVisible] = useState(false);
    const menuAnchorRef = useRef(null);

    const styles = createStyles(currentTheme);

    const openMenu = () => setMenuVisible(true);
    const closeMenu = () => setMenuVisible(false);

    const handleClearHistory = async () => {
        closeMenu();
        Alert.alert(
            "Clear Chat History",
            "Are you sure you want to clear the chat history?",
            [
                {text: "Cancel", style: "cancel"},
                {
                    text: "Clear",
                    style: "destructive",
                    onPress: async () => {
                        const result = await netContext.clearAIChatbotMessages();
                        if (result.success) {
                            setMessages([]);
                        } else {
                            Alert.alert("Error", result.error || "Failed to clear chat history.");
                        }
                    },
                },
            ]
        );
    };

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <View style={{
                    marginRight: 10,
                }} ref={menuAnchorRef}>
                    <Menu
                        visible={menuVisible}
                        onDismiss={closeMenu}
                        anchor={
                            <TouchableOpacity onPress={openMenu}>
                                <Ionicons name="ellipsis-vertical" size={20}
                                          color={currentTheme.text}/>
                            </TouchableOpacity>
                        }
                    >
                        <Menu.Item onPress={handleClearHistory}
                                   title="Clear History"/>
                    </Menu>
                </View>
            ),
        });
    }, [menuVisible, currentTheme]);

    const updateMessages = () => {
        netContext.getAllAIChatbotMessages().then((updatedMessages) => {
            const chatMessages = updatedMessages.map((msg, index) => ({
                _id: index,
                text: msg.content,
                createdAt: new Date(),
                user: msg.role === "user"
                    ? {_id: undefined, name: undefined}
                    : {_id: 2, name: "Assistant"},
            }));
            // Sort oldest to newest
            chatMessages.reverse();
            setMessages(chatMessages);
        });
    };

    useEffect(() => {
        updateMessages();
    }, []);

    const onSend = async (newMessages = []) => {
        setMessages((prev) => GiftedChat.append(prev, newMessages));
        const userMessage = newMessages[0];
        const response = await netContext.sendAIChatbotMessage(userMessage.text);
        const botMessage = {
            _id: Math.random().toString(),
            text: response.response,
            createdAt: new Date(),
            user: {
                _id: 2,
                name: "Assistant",
            },
        };
        setMessages((prev) => GiftedChat.append(prev, [botMessage]));
    };

    const ChatComposer = (props) => {
        return (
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
        );
    };

    return (
        <PaperProvider>
            <SafeAreaView style={{flex: 1}}>
                <GiftedChat
                    messages={messages}
                    onSend={onSend}
                    renderComposer={ChatComposer}
                    isCustomViewBottom={true}
                    renderUsernameOnMessage={true}
                    renderDay={() => null}
                    renderTime={() => null}
                    renderSystemMessage={({currentMessage}) => (
                        <SystemMessage currentMessage={currentMessage}
                                       textStyle={styles.systemTextStyle}/>
                    )}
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
                            <View style={{ marginRight: 8, marginBottom: 8}}>
                                <Ionicons name="send" size={20} color={currentTheme.headerTitle} />
                            </View>
                        </Send>
                    )}
                />
            </SafeAreaView>
        </PaperProvider>
    );
};

const createStyles = (theme) => StyleSheet.create({
    linearGradient: {
        flex: 1,
    },
    container: {
        flex: 1,
        alignItems: "center",
    },
    systemTextStyle: {
        color: theme.text2,
        fontWeight: "bold",
        fontSize: 15,
    },
});

export default AIChatbot;