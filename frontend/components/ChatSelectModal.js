import React, {useState, useContext, useEffect} from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import {IconButton, Modal, Portal, Avatar} from "react-native-paper";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {Ionicons} from "@expo/vector-icons";

export const ChatSelectModal = ({
                                    onPressChatRoom,
                                    title,
                                    visible,
                                    setVisible
                                }) => {
    const netContext = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const [chats, setChats] = useState([]);

    const styles = createStyles(currentTheme);

    const processChatsForDisplay = async (chats, metadata) => {
        const validChats = [];
        for (const chat of chats) {
            chat.admins = chat.admins || [];
            const meta = metadata[chat.chat_id];
            if (chat.members.length === 1) continue;
            if (chat.name && chat.name.includes(netContext.username)) {
                const members = chat.name.split(", ").filter(member => member !== netContext.username);
                chat.name = members.join(", ");
            }
            chat.profile_picture = chat.profile_picture || chat.members[0]?.avatar;

            if (chat.members.length === 2) {
                const buddy = await netContext.fetchUserByUsername(chat.name);
                chat.profile_picture = buddy.profile_picture;
                chat.name = buddy.firstname + " " + buddy.lastname;
            }

            chat.time = meta?.latest_message_time !== -1
                ? new Date(meta.latest_message_time).getTime()
                : 0;
            chat.numUnreadMessages = meta?.num_unread_messages || 0;
            validChats.push(chat);
        }
        validChats.sort((a, b) => b.time - a.time);
        return validChats;
    };

    useEffect(() => {
        const getChats = async () => {
            try {
                const fetchedChats = await netContext.getChats();
                const metadata = await netContext.getAllChatMetadata();

                const processedChats = await processChatsForDisplay(fetchedChats, metadata);
                setChats(processedChats);
            } catch (error) {
                console.error("Error fetching chats:", error);
                const validChats = fetchedChats.filter(chat => chat.members.length > 1);

                for (const chat of validChats) {
                    if (chat.name && chat.name.includes(netContext.username)) {
                        const members = chat.members.filter(
                            (member) =>
                                member.username.trim().length > 0 &&
                                member.username !== netContext.username
                        );
                        chat.name = members.map(m => m.username).join(", ");
                    }
                    if (chat.members.length === 2) {
                        const buddy = await netContext.fetchUserByUsername(chat.name);
                        chat.profile_picture = buddy.profile_picture;
                        chat.name = buddy.firstname + " " + buddy.lastname;
                    } else {
                        chat.profile_picture = chat.profile_picture || chat.members[0]?.avatar;
                    }
                }
                validChats.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
                setChats(validChats);
            }
        };

        if (visible) {
            getChats();
        }
    }, [visible]);

    return (
        <Portal>
            <Modal visible={visible} onDismiss={() => setVisible(false)}
                   contentContainerStyle={styles.containerStyle}>
                <View>
                    <View style={{alignItems: "flex-end"}}>
                        <IconButton style={{margin: 0}} icon={"close-circle"}
                                    iconColor={currentTheme.text}
                                    onPress={() => {
                                        setVisible(false)
                                    }} size={20}/>
                    </View>
                    <Text style={styles.title}>{title}</Text>
                </View>
                <ScrollView>
                    {
                        chats.map((chat, i) => {
                            return (
                                <ChatRoom
                                    testID={"chat" + i}
                                    key={chat.chat_id || i}
                                    name={chat.name}
                                    onPress={() => onPressChatRoom(chat)}
                                    theme={currentTheme}
                                    profilePicture={chat.profile_picture}
                                    isGroupChat={chat.members.length > 2}
                                />
                            );
                        })
                    }
                </ScrollView>
            </Modal>
        </Portal>
    );
};

const ChatRoom = ({
                      testID,
                      name,
                      onPress,
                      theme,
                      profilePicture,
                      isGroupChat
                  }) => {
    const styles = createStyles(theme);
    let chatName = name.split(' ').filter(word => word.trim() !== '');
    const initials = chatName.length >= 2 ? (chatName[0][0] + chatName[1][0]).toUpperCase() : chatName[0][0].toUpperCase();
    return (
        <View testID={testID} style={styles.chat}>
            <View style={styles.friend}>
                <View style={styles.avatar}>
                    {profilePicture ? (
                        <Avatar.Image
                            size={48}
                            source={{uri: profilePicture}}
                            style={styles.avatarImage}
                        />
                    ) : (
                        <Avatar.Text
                            size={48}
                            label={initials}
                            labelStyle={{
                                color: theme.headerTitle,
                                textAlign: 'center',
                                textAlignVertical: 'center',
                                bottom: 2
                            }}
                            style={{
                                backgroundColor: theme.cardBackground,
                                borderWidth: 2,
                                borderColor: theme.text + "99",
                            }}
                        />
                    )}
                </View>
                <View style={styles.textBox}>
                    <Text style={styles.name}>
                        {name.length > 40 ? name.substring(0, 40) + "..." : name}
                    </Text>
                </View>
                <TouchableOpacity onPress={onPress}>
                    <Ionicons name="send" size={20} color={theme.headerTitle}/>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const createStyles = (theme) => StyleSheet.create({
    containerStyle: {
        backgroundColor: theme.progressCardBackground,
        padding: 20,
        margin: 20,
        borderRadius: 10,
        maxHeight: '80%',
    },
    chat: {
        backgroundColor: theme.progressCardBackground,
        display: "flex",
        alignContent: "center",
    },
    friend: {
        padding: 15,
        flexDirection: "row",
        alignItems: "center",
    },
    name: {
        fontSize: 16,
        color: theme.text,
        fontWeight: "bold",
    },
    avatar: {
        borderRadius: 25,
        overflow: 'hidden',
    },
    avatarImage: {
        backgroundColor: 'transparent',
    },
    title: {
        marginBottom: 10,
        fontSize: 24,
        alignItems: "center",
        textAlign: "center",
        color: theme.headerTitle,
        fontWeight: "bold",
    },
    textBox: {
        paddingLeft: 10,
        flex: 1,
        justifyContent: "center",
    },
});
