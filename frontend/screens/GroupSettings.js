import React, {useContext, useEffect, useLayoutEffect, useState} from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Alert,
    TouchableOpacity,
    Modal,
    TextInput,
    Image,
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {useNavigation} from "@react-navigation/native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {
    ActivityIndicator,
    Menu,
    Provider,
    Avatar
} from "react-native-paper";
import * as ImagePicker from "expo-image-picker";

const GroupSettings = ({route}) => {
    const {chat_id, name} = route.params;
    const navigation = useNavigation();
    const netContext = useContext(NetworkContext);

    const [members, setMembers] = useState([]);
    const [currentUserIsAdmin, setCurrentUserIsAdmin] = useState(route.params?.current_user_is_admin ?? false);
    const [isLoading, setLoading] = useState(true);

    const [menuVisible, setMenuVisible] = useState(false);
    const openMenu = () => setMenuVisible(true);
    const closeMenu = () => setMenuVisible(false);

    const [newGroupName, setNewGroupName] = useState(name);
    const [renameModalVisible, setRenameModalVisible] = useState(false);

    const [addParticipantVisible, setAddParticipantVisible] = useState(false);
    const [buddies, setBuddies] = useState([]);
    const [filteredBuddies, setFilteredBuddies] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [buddiesToAdd, setBuddiesToAdd] = useState([]);
    const [loadingBuddies, setLoadingBuddies] = useState(false);

    const [removeParticipantVisible, setRemoveParticipantVisible] = useState(false);
    const [chatProfilePicture, setChatProfilePicture] = useState(route.params?.profile_picture || null);
    const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);

    // Setting the header to Back instead of default group name
    useLayoutEffect(() => {
        navigation.setOptions({
            headerBackTitle: "Back",
            headerLeft:
                currentUserIsAdmin && removeParticipantVisible
                    ? () => (
                        <TouchableOpacity
                            onPress={() => setRemoveParticipantVisible(false)}
                            style={{paddingLeft: 15}}>
                            <Text style={{
                                color: "rgb(0, 122, 255)",
                                fontSize: 17
                            }}>Cancel</Text>
                        </TouchableOpacity>
                    )
                    : undefined,

            headerTitle: "Group Settings",
            headerRight: undefined,
        });
    }, [navigation, menuVisible, removeParticipantVisible, currentUserIsAdmin]);

    useEffect(() => {
        loadMembers();
    }, []);

    useEffect(() => {
        const loadChatDetails = async () => {
            try {
                const chats = await netContext.getChats();
                const match = Array.isArray(chats) ? chats.find((chat) => chat.chat_id === chat_id) : null;
                if (match) {
                    setChatProfilePicture(match.profile_picture || null);
                    setNewGroupName(match.name || newGroupName);
                    const isAdminForUser = (match.admins || []).includes(netContext.username);
                    setCurrentUserIsAdmin(isAdminForUser);
                }
            } catch (err) {
                console.error("Failed to load chat details:", err);
            }
        };
        loadChatDetails();
    }, []);

    useEffect(() => {
        const handler = setTimeout(async () => {
            if (newGroupName.trim() && newGroupName !== name && currentUserIsAdmin) {
                try {
                    const res = await netContext.renameChat(chat_id, newGroupName.trim());
                    if (res?.success) {
                        await netContext.sendSystemMessage(
                            chat_id,
                            `${netContext.username} renamed the chat to "${newGroupName.trim()}".`
                        );
                    }
                } catch (err) {
                    console.error("Failed to auto-rename chat:", err);
                }
            }
        }, 800);

        return () => clearTimeout(handler);
    }, [newGroupName]);

    const refreshChatRouteParams = async (extraParams = {}) => {
        try {
            const chats = await netContext.getChats();
            if (Array.isArray(chats)) {
                const updatedChat = chats.find((chat) => chat.chat_id === chat_id);
                if (updatedChat) {
                    navigation.navigate({
                        name: "Chat",
                        params: {
                            name: updatedChat.name,
                            chat_members: updatedChat.members,
                            chat_admins: updatedChat.admins || [],
                            ...extraParams,
                        },
                        merge: true,
                    });
                    return;
                }
            }
        } catch (error) {
            console.error("Failed to refresh chat route params:", error);
        }

        if (Object.keys(extraParams).length > 0) {
            navigation.navigate({
                name: "Chat",
                params: extraParams,
                merge: true,
            });
        }
    };

    const pickChatPhoto = async () => {
        if (!currentUserIsAdmin || isUpdatingPhoto) {
            return;
        }

        setIsUpdatingPhoto(true);
        const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
            Alert.alert("Permission required", "Allow photo access to update the chat picture.");
            setIsUpdatingPhoto(false);
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (result.canceled) {
            setIsUpdatingPhoto(false);
            return;
        }

        const uri = result.assets[0]?.uri;
        const res = await netContext.uploadChatProfilePicture(chat_id, uri);
        setIsUpdatingPhoto(false);

        if (!res?.success) {
            Alert.alert("Error", res?.error || "Failed to update chat photo.");
            return;
        }

        const newPhoto = res?.data?.chat?.profile_picture || null;
        setChatProfilePicture(newPhoto);
        await refreshChatRouteParams({profile_picture: newPhoto});
    };

    const removeChatPhoto = async () => {
        if (!currentUserIsAdmin || isUpdatingPhoto) {
            return;
        }
        setIsUpdatingPhoto(true);
        const res = await netContext.removeChatProfilePicture(chat_id);
        setIsUpdatingPhoto(false);

        if (!res?.success) {
            Alert.alert("Error", res?.error || "Failed to remove chat photo.");
            return;
        }

        setChatProfilePicture(null);
        await refreshChatRouteParams({profile_picture: null});
    };

    const loadMembers = async () => {
        try {
            const response = await netContext.getChatMembers(chat_id);
            const chat_members = response?.members || [];
            const formatted = await Promise.all(
                chat_members.map(async (member, index) => {
                    const userInfo = await netContext.fetchUserByUsername(member.username);
                    const username = member.username;
                    const isAdmin = !!member.is_admin;
                    const profilePicture = userInfo.profile_picture;
                    try {
                        const realName = await netContext.getRealName(username);
                        return {
                            id: String(index),
                            name: username,
                            realName: realName || "Unknown",
                            isAdmin,
                            profilePicture,
                        };
                    } catch {
                        return {
                            id: String(index),
                            name: username,
                            realName: "Unknown",
                            isAdmin,
                            profilePicture,
                        };
                    }
                })
            );
            setMembers(formatted);
            const isAdminForUser = formatted.some((member) => member.name === netContext.username && member.isAdmin);
            setCurrentUserIsAdmin(isAdminForUser);
        } catch (e) {
            console.error("Error in getting chat members", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!currentUserIsAdmin) {
            setRemoveParticipantVisible(false);
        }
    }, [currentUserIsAdmin]);

    const showLeaveChatDialog = () => {
        Alert.alert("Leave this chat?", "Are you sure you want to leave this chat?", [
            {text: "No"},
            {
                text: "Yes",
                onPress: async () => {
                    await netContext.sendSystemMessage(chat_id, `${netContext.username} has left the chat.`);
                    const res = await netContext.deleteChat(chat_id);
                    if (res) {
                        navigation.navigate("Chats");
                    } else {
                        Alert.alert("Error", "Unable to leave the chat. Ensure another admin is assigned first.");
                    }
                },
            },
        ]);
    };

    const handleClearChat = () => {
        Alert.alert(
            "Clear chat history?",
            "This will remove all messages for everyone in the chat.",
            [
                {text: "Cancel", style: "cancel"},
                {
                    text: "Clear",
                    style: "destructive",
                    onPress: async () => {
                        const result = await netContext.clearChatMessages(chat_id);
                        if (result?.success) {
                            await refreshChatRouteParams({chatCleared: Date.now()});
                            Alert.alert("Chat cleared", "All messages have been deleted for this chat.");
                        } else {
                            Alert.alert("Error", result?.error || "Failed to clear chat history.");
                        }
                    },
                },
            ]
        );
    };

    const promoteMemberToAdmin = async (memberName) => {
        try {
            const result = await netContext.makeChatAdmin(chat_id, memberName);
            if (!result?.success) {
                Alert.alert("Error", result?.error || "Failed to make this member an admin.");
                return;
            }
            await netContext.sendSystemMessage(chat_id, `${netContext.username} made ${memberName} an admin.`);
            await loadMembers();
            await refreshChatRouteParams();
            Alert.alert("Success", `${memberName} is now an admin.`);
        } catch (error) {
            console.error("Failed to promote admin", error);
            Alert.alert("Error", "Failed to make this member an admin.");
        }
    };

    const demoteMemberFromAdmin = async (memberName) => {
        try {
            const result = await netContext.removeChatAdmin(chat_id, memberName);
            if (!result?.success) {
                Alert.alert("Error", result?.error || "Failed to remove admin role.");
                return;
            }
            await netContext.sendSystemMessage(chat_id, `${netContext.username} removed ${memberName} as an admin.`);
            await loadMembers();
            await refreshChatRouteParams();
            Alert.alert("Success", `${memberName} is no longer an admin.`);
        } catch (error) {
            console.error("Failed to demote admin", error);
            Alert.alert("Error", "Failed to remove admin role.");
        }
    };

    const showRoleActions = (member) => {
        if (!currentUserIsAdmin || member.name === netContext.username) {
            return;
        }

        const actions = [];
        if (member.isAdmin) {
            actions.push({
                text: "Remove Admin",
                onPress: () => demoteMemberFromAdmin(member.name),
                style: "destructive",
            });
        } else {
            actions.push({
                text: "Make Admin",
                onPress: () => promoteMemberToAdmin(member.name),
            });
        }
        actions.push({text: "Cancel", style: "cancel"});

        Alert.alert(member.realName || member.name, "Choose an action", actions);
    };

    const showRemoveParticipantDialog = (member) => {
        if (!currentUserIsAdmin) {
            return;
        }

        Alert.alert(
            `Remove ${member.name}?`,
            `Are you sure you want to remove ${member.name} from this chat?`,
            [
                {
                    text: "Cancel",
                    onPress: () => setRemoveParticipantVisible(false)
                },
                {
                    text: "Remove",
                    onPress: async () => {
                        const res = await netContext.removeMemberFromChat(chat_id, member.name);
                        if (res?.success) {
                            await netContext.sendSystemMessage(chat_id, `${netContext.username} removed ${member.name} from the chat.`);
                            await loadMembers();
                            await refreshChatRouteParams();
                            setRemoveParticipantVisible(false);
                        } else {
                            Alert.alert("Error", "Failed to remove participant. Please try again.");
                        }
                    },
                },
            ]
        );
    };


    // Handling adding new participants
    const addParticipantsModal = async () => {
        if (!currentUserIsAdmin) {
            return;
        }

        setAddParticipantVisible(true);
        setLoadingBuddies(true);
        const allBuddies = await netContext.fetchBuddy();

        const response = await netContext.getChatMembers(chat_id);
        const currentMembers = (response?.members || []).map((member) => member.username);

        const eligibleBuddies = await Promise.all(
            allBuddies
                .filter(name => !currentMembers.includes(name))
                .map(async (name, index) => {
                    const userInfo = await netContext.fetchUserByUsername(name);
                    const realName = await netContext.getRealName(name);
                    const profilePicture = userInfo.profile_picture;
                    return {
                        id: String(index),
                        name,
                        realName: realName || "",
                        profilePicture,
                    };
                })
        );

        setBuddies(eligibleBuddies);
        setFilteredBuddies(eligibleBuddies);
        setLoadingBuddies(false);
    };

    const filterBuddies = (query) => {
        setSearchQuery(query);
        if (query.trim() === "") {
            setFilteredBuddies(buddies);
        } else {
            const filtered = buddies.filter((buddy) =>
                buddy.name.toLowerCase().includes(query.toLowerCase())
            );
            setFilteredBuddies(filtered);
        }
    };

    const toggleBuddySelection = (buddy) => {
        setBuddiesToAdd((prev) =>
            prev.includes(buddy)
                ? prev.filter((b) => b !== buddy)
                : [...prev, buddy]
        );
    };

    const handleAddParticipants = async () => {
        if (!currentUserIsAdmin) {
            return;
        }

        try {
            for (const buddy of buddiesToAdd) {
                const response = await netContext.addMemberToChat(chat_id, buddy);
                if (!response?.success) {
                    Alert.alert("Error", response?.error || `Could not add ${buddy}. Please try again.`);
                    continue;
                }

                await netContext.sendSystemMessage(chat_id, `${netContext.username} added ${buddy} to the chat.`);
            }
            setAddParticipantVisible(false);
            setBuddiesToAdd([]);
            await loadMembers();
            await refreshChatRouteParams();
        } catch (error) {
            console.error("Failed to add participants", error);
            Alert.alert("Error", "Failed to add participants. Please try again.");
        }
    };

    const renderAddParticipantsModal = () => {
        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <Modal
                            animationType="none"
                            transparent={true}
                            visible={addParticipantVisible}
                            onRequestClose={() => setAddParticipantVisible(false)}
                        >
                            <View style={styles.modalOverlay}>
                                <View style={[styles.modalContent, {
                                    height: "80%",
                                    width: "90%"
                                }]}>
                                    <Text style={styles.modalTitle}>Add
                                        Participants</Text>

                                    {loadingBuddies ? (
                                        <View style={{
                                            flex: 1,
                                            justifyContent: "center",
                                            alignItems: "center"
                                        }}>
                                            <ActivityIndicator/>
                                        </View>
                                    ) : (
                                        <View style={{flex: 1}}>
                                            <FlatList
                                                ListHeaderComponent={
                                                    <TextInput
                                                        value={searchQuery}
                                                        onChangeText={filterBuddies}
                                                        placeholder="Search buddies"
                                                        style={styles.modalInput}
                                                    />
                                                }
                                                data={filteredBuddies}
                                                keyExtractor={(item) => item.id}
                                                renderItem={({item}) => {
                                                    const isSelected = buddiesToAdd.includes(item.name);
                                                    return (
                                                        <TouchableOpacity
                                                            style={[
                                                                styles.modalMemberCard,
                                                                isSelected && {backgroundColor: "#e0dcff"}
                                                            ]}
                                                            onPress={() => toggleBuddySelection(item.name)}
                                                        >
                                                            <View
                                                                style={styles.memberInfo}>
                                                                <View
                                                                    style={styles.avatar}>
                                                                    <Ionicons
                                                                        name="person-outline"
                                                                        size={25}
                                                                        color="#561d70"/>
                                                                </View>
                                                                <View
                                                                    style={styles.textBox}>
                                                                    <Text
                                                                        style={styles.name}>
                                                                        {item.name.length > 40
                                                                            ? item.name.slice(0, 40) + "..."
                                                                            : item.name}
                                                                    </Text>
                                                                    <Text
                                                                        style={styles.subText}>{item.realName}</Text>
                                                                </View>
                                                            </View>
                                                            <View
                                                                style={styles.circleWrapper}>
                                                                {isSelected ? (
                                                                    <View
                                                                        style={styles.circleFilled}>
                                                                        <Ionicons
                                                                            name="checkmark"
                                                                            size={30}
                                                                            color="white"/>
                                                                    </View>
                                                                ) : (
                                                                    <View
                                                                        style={styles.circleOutline}/>
                                                                )}
                                                            </View>
                                                        </TouchableOpacity>
                                                    );
                                                }}
                                                contentContainerStyle={{paddingBottom: 20}}
                                            />

                                            <View style={styles.modalButtons}>
                                                <TouchableOpacity
                                                    style={[styles.modalButton, {backgroundColor: "#ccc"}]}
                                                    onPress={() => setAddParticipantVisible(false)}
                                                >
                                                    <Text>Cancel</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={[
                                                        styles.modalButton,
                                                        {
                                                            backgroundColor: buddiesToAdd.length > 0 ? "#561d70" : "#3b3b3b",
                                                        },
                                                    ]}
                                                    onPress={handleAddParticipants}
                                                    disabled={buddiesToAdd.length === 0}
                                                >
                                                    <Text
                                                        style={{color: "white"}}>
                                                        Add
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    )}
                                </View>
                            </View>
                        </Modal>
                    );
                }}
            </ThemeContext.Consumer>
        );
    };

    // Renaming the group
    const renderRenameModal = () => {
        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => {
                    const styles = createStyles(currentTheme);
                    return (
                        renameModalVisible && (
                            <Modal
                                animationType="none"
                                transparent={true}
                                visible={renameModalVisible}
                                onRequestClose={() => setRenameModalVisible(false)}
                            >
                                <View style={styles.modalOverlay}>
                                    <View style={styles.modalContent}>
                                        <Text style={styles.modalTitle}>Edit
                                            Group Name</Text>
                                        <TextInput
                                            value={newGroupName}
                                            onChangeText={setNewGroupName}
                                            placeholder="Enter new group name"
                                            style={styles.modalInput}
                                        />
                                        <View style={styles.modalButtons}>
                                            <TouchableOpacity
                                                style={[styles.modalButton, {backgroundColor: "#ccc"}]}
                                                onPress={() => setRenameModalVisible(false)}
                                            >
                                                <Text>Cancel</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[styles.modalButton, {backgroundColor: "#561d70"}]}
                                                onPress={async () => {
                                                    if (!currentUserIsAdmin) {
                                                        setRenameModalVisible(false);
                                                        return;
                                                    }

                                                    let updatedName = newGroupName.trim();

                                                    // Default to participants if the name is empty
                                                    if (!updatedName) {
                                                        updatedName = members.map(member => member.name).join(", ");
                                                    }

                                                    try {
                                                        const res = await netContext.renameChat(chat_id, updatedName);
                                                        if (!res?.success) {
                                                            Alert.alert("Error", res?.error || "Failed to rename chat.");
                                                            return;
                                                        }

                                                        await netContext.sendSystemMessage(chat_id, `${netContext.username} renamed the chat to "${updatedName}".`);
                                                        setRenameModalVisible(false);
                                                        setNewGroupName(updatedName);
                                                        await refreshChatRouteParams({name: updatedName});
                                                    } catch (error) {
                                                        console.error("Failed to rename chat", error);
                                                        Alert.alert("Error", "Failed to rename chat. Please try again.");
                                                    }

                                                }}
                                            >
                                                <Text
                                                    style={{color: "white"}}>Save</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                            </Modal>
                        )
                    );
                }}
            </ThemeContext.Consumer>
        );
    };

    const renderMember = ({item}) => {
        const isSelf = item.name === netContext.username;
        const canManageMember = currentUserIsAdmin && !isSelf;
        const disableRoleActions = !canManageMember || removeParticipantVisible;
        const profilePicture = item.profilePicture;

        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => {
                    const styles = createStyles(currentTheme);
                    let displayName = name.split(' ').filter(word => word.trim() !== '');
                    const initials = displayName.length >= 2 ? (displayName[0][0] + displayName[1][0]).toUpperCase() : displayName[0][0].toUpperCase();
                    return (
                        <TouchableOpacity
                            style={styles.memberCard}
                            activeOpacity={disableRoleActions ? 1 : 0.8}
                            onPress={() => navigation.navigate("Profile", {username: item.name})}
                        >
                            <View style={styles.memberInfo}>
                                <View style={styles.avatar}>
                                    {profilePicture ? (
                                        <Avatar.Image size={50}
                                                      source={{uri: profilePicture}}/>
                                    ) : (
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
                                    <Text
                                        style={styles.name}>{item.realName}</Text>
                                    <Text style={styles.subText}>
                                        @{item.name.length > 40 ? item.name.slice(0, 40) + "..." : item.name}
                                    </Text>
                                </View>
                            </View>
                            {currentUserIsAdmin && !isSelf && !item.isAdmin && (
                                <TouchableOpacity
                                    style={{marginRight: 15}}
                                    onPress={() => showRemoveParticipantDialog(item)}
                                >
                                    <Ionicons name="person-remove"
                                              size={20} color="crimson"/>
                                </TouchableOpacity>
                            )}
                            {item.isAdmin && (
                                <Ionicons
                                    name={item.isAdmin ? "shield-checkmark" : "shield-outline"}
                                    size={24}
                                    color={currentTheme.headerTitle}
                                    style={{marginRight: 6}}
                                />
                            )}

                            {!item.isAdmin && (
                                <TouchableOpacity
                                    style={styles.adminActionButton}
                                    onPress={() => showRoleActions(item)}
                                    accessibilityLabel={item.isAdmin ? "Remove admin role" : "Promote to admin"}
                                >
                                    <Ionicons
                                        name={item.isAdmin ? "shield-checkmark" : "shield-outline"}
                                        size={24}
                                        color={currentTheme.headerTitle}
                                    />
                                </TouchableOpacity>
                            )}
                        </TouchableOpacity>
                    );
                }}
            </ThemeContext.Consumer>
        );
    };

    return (
        <ThemeContext.Consumer>
            {({currentTheme}) => {
                const styles = createStyles(currentTheme);
                return (
                    <Provider>
                        <View style={styles.linearGradient}>
                            {(isLoading) ? (
                                <View style={{marginTop: 50}}>
                                    <ActivityIndicator/>
                                </View>
                            ) : (
                                <>
                                    <Text
                                        style={styles.settingsText}>Chat Settings</Text>
                                    <View style={styles.photoRow}>
                                        <TouchableOpacity
                                            style={[styles.chatPhoto, {borderColor: currentTheme.headerTitle}]}
                                            onPress={pickChatPhoto}
                                            disabled={!currentUserIsAdmin || isUpdatingPhoto}
                                        >
                                            {chatProfilePicture ? (
                                                <Image source={{uri: chatProfilePicture}} style={styles.chatPhotoImage}/>
                                            ) : (
                                                <Ionicons name="camera" size={28} color={currentTheme.headerTitle}/>
                                            )}
                                        </TouchableOpacity>
                                        <View style={{flex: 1, marginLeft: 12}}>
                                            <Text style={{color: currentTheme.text, fontWeight: "bold"}}>Group photo</Text>
                                            <Text style={{color: currentTheme.text + "99", fontSize: 12}}>
                                                {currentUserIsAdmin ? "Tap to change" : "Only admins can change"}
                                            </Text>
                                        </View>
                                        {currentUserIsAdmin && chatProfilePicture ? (
                                            <TouchableOpacity onPress={removeChatPhoto} disabled={isUpdatingPhoto}>
                                                <Text style={{color: currentTheme.headerTitle}}>Remove</Text>
                                            </TouchableOpacity>
                                        ) : null}
                                    </View>
                                    <View style={styles.header}>
                                        <TextInput
                                            value={newGroupName}
                                            onChangeText={setNewGroupName}
                                            placeholder="Group name"
                                            placeholderTextColor={currentTheme.text + "99"}
                                            style={[
                                                styles.input,
                                                {
                                                    backgroundColor: currentTheme.cardBackground,
                                                    color: currentTheme.text2,
                                                },
                                            ]}
                                            selectionColor={currentTheme.headerTitle}
                                        />
                                    </View>
                                    <View style={styles.header3}>
                                        <View style={{ flexDirection: "row", justifyContent: "space-between"}}>
                                            {currentUserIsAdmin && (
                                                <TouchableOpacity
                                                    style={[styles.actionButton, { backgroundColor: currentTheme.headerTitle }]}
                                                    onPress={handleClearChat}
                                                >
                                                    <Text style={{ color: currentTheme.background, fontWeight: "bold" }}>
                                                        Clear Chat
                                                    </Text>
                                                </TouchableOpacity>
                                            )}

                                            <TouchableOpacity
                                                style={[styles.actionButton, { backgroundColor: "crimson" }]}
                                                onPress={showLeaveChatDialog}
                                            >
                                                <Text style={{ color: currentTheme.text2, fontWeight: "bold" }}>Leave Chat</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                    <FlatList
                                        data={members}
                                        keyExtractor={(item) => item.id}
                                        renderItem={renderMember}
                                        refreshing={isLoading}
                                        onRefresh={() => {
                                        }}
                                        contentContainerStyle={{paddingBottom: 40}}
                                        ListHeaderComponent={
                                            <View style={styles.header2}>
                                                <Text
                                                    style={styles.people}>Members</Text>

                                                {currentUserIsAdmin && (
                                                    <TouchableOpacity
                                                        style={styles.addButton}
                                                        onPress={() => addParticipantsModal()}
                                                    >
                                                        <Ionicons
                                                            name="add-circle-outline"
                                                            size={26}
                                                            color={currentTheme.headerTitle}/>
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        }

                                    />
                                </>
                            )}
                        </View>
                        {renderRenameModal()}
                        {renderAddParticipantsModal()}
                    </Provider>
                );
            }}
        </ThemeContext.Consumer>
    );
};

const createStyles = (theme) => StyleSheet.create({
    linearGradient: {
        flex: 1,
        backgroundColor: theme.background,
    },
    addButton: {
        marginRight: 10,
    },
    header: {
        paddingHorizontal: 16,
        paddingVertical: 15,
    },
    header2: {
        paddingHorizontal: 16,
        paddingVertical: 15,
        flexDirection: "row",
        justifyContent: "space-between",
    },
    header3: {
        paddingHorizontal: 16,
    },
    people: {
        fontSize: 20,
        fontWeight: "bold",
        color: theme.headerTitle,
    },
    settingsText: {
        fontSize: 20,
        fontWeight: "bold",
        paddingHorizontal: 16,
        marginTop: 10,
        color: theme.headerTitle,
    },
    photoRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    chatPhoto: {
        width: 64,
        height: 64,
        borderRadius: 32,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
    },
    chatPhotoImage: {
        width: 60,
        height: 60,
        borderRadius: 30,
    },
    memberCard: {
        backgroundColor: theme.background,
        marginVertical: 13,
        marginHorizontal: 20,
        flexDirection: "row",
        alignItems: "center",
    },
    memberInfo: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        alignItems: "center",
        justifyContent: "center",
    },
    textBox: {
        marginLeft: 10,
        justifyContent: "center",
    },
    name: {
        fontSize: 16,
        fontWeight: "bold",
        color: theme.text2,
    },
    subText: {
        fontSize: 12,
        color: theme.text,
    },
    adminBadge: {
        backgroundColor: theme.headerTitle,
        color: theme.background,
        alignSelf: "center",
        paddingHorizontal: 6,
    },
    adminActionButton: {
        paddingHorizontal: 6,
        paddingVertical: 4,
    },
    actionButton: {
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderRadius: 10,
    },
    leaveButton: {
        padding: 10,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        justifyContent: "center",
        alignItems: "center",
    },
    modalContent: {
        width: "80%",
        backgroundColor: "white",
        borderRadius: 20,
        padding: 20,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 10,
        color: "#561d70",
    },
    modalInput: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 10,
        padding: 10,
        marginBottom: 20,
    },
    input: {borderRadius: 10, paddingHorizontal: 10, fontSize: 16},
    modalButtons: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    modalButton: {
        flex: 1,
        alignItems: "center",
        padding: 10,
        marginHorizontal: 5,
        borderRadius: 10,
    },
    circleWrapper: {
        paddingHorizontal: 6,
    },
    modalMemberCard: {
        backgroundColor: "white",
        marginVertical: 10,
        borderRadius: 25,
        borderWidth: 1,
        borderColor: "grey",
        padding: 15,
        flexDirection: "row",
        alignItems: "center",
    },
    circleOutline: {
        width: 30,
        height: 30,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: "#561d70",
    },
    circleFilled: {
        width: 30,
        height: 30,
        borderRadius: 10,
        backgroundColor: "#561d70",
        alignItems: "center",
        justifyContent: "center",
    },
});

export default GroupSettings;
