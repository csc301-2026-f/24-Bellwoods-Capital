import React, {useContext, useEffect, useLayoutEffect, useState} from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    SafeAreaView,
    TextInput,
    Image
} from "react-native";
import {ActivityIndicator, Avatar} from "react-native-paper";
import {Ionicons} from "@expo/vector-icons";
import {useNavigation} from "@react-navigation/native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import * as ImagePicker from "expo-image-picker";

const CreateGroupChat = () => {
    const netContext = useContext(NetworkContext);
    const navigation = useNavigation();

    const [groupName, setGroupName] = useState("");
    const [buddies, setBuddies] = useState([]);
    const [selected, setSelected] = useState([]);
    const [filteredBuddies, setFilteredBuddies] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [groupImage, setGroupImage] = useState(null);

    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        loadBuddies();
    }, []);

    const loadBuddies = async () => {
        try {
            const buddiesList = await netContext.fetchBuddy();
            setBuddies(buddiesList);
            setFilteredBuddies(buddiesList);
        } catch (error) {
            console.error("Failed to load buddies:", error);
            setBuddies([]);
        } finally {
            setIsLoading(false);
        }
    };

    const filterBuddies = (query) => {
        setSearchQuery(query);
        if (query.trim() === "") {
            setFilteredBuddies(buddies);
        } else {
            const filtered = buddies.filter((buddy) =>
                `${buddy.firstname} ${buddy.lastname}`.toLowerCase().includes(query.toLowerCase()) ||
                buddy.username.toLowerCase().includes(query.toLowerCase())
            );
            setFilteredBuddies(filtered);
        }
    };

    useLayoutEffect(() => {
        if (selected.length >= 2) {
            navigation.setOptions({
                headerRight: () => (
                    <ThemeContext.Consumer>
                        {({ currentTheme }) => (
                            <TouchableOpacity onPress={handleCreate}>
                                <Text
                                    style={[createStyles(currentTheme).createButton, {color: currentTheme.headerTitle}]}>Create</Text>
                            </TouchableOpacity>
                        )}
                    </ThemeContext.Consumer>
                ),
            });
        } else {
            navigation.setOptions({headerRight: () => null});
        }
    }, [selected, groupName]);

    const toggleSelect = (username) => {
        setSelected((prev) =>
            prev.includes(username)
                ? prev.filter((u) => u !== username)
                : [...prev, username]
        );
    };

    const handleCreate = async () => {
        if (selected.length === 0) return;
        setIsCreating(true);
        const members = selected.map((username) => ({username}));
        members.push({username: netContext.username});

        const finalName =
            groupName.trim() !== ""
                ? groupName
                : [...selected, netContext.username].join(", ");

        const chat = await netContext.createChat(finalName, members);
        if (chat) {
            if (groupImage) {
                await netContext.uploadChatProfilePicture(chat.chat_id, groupImage);
            }
            await netContext.sendSystemMessage(
                chat.chat_id,
                `${netContext.username} created the group chat`
            );
        }
        navigation.navigate("Chats");
    };

    const renderBuddy = ({item}) => {
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    const isSelected = selected.includes(item.username);
                    let displayName = item.firstname + " " + item.lastname;
                    let name = displayName.split(' ').filter(word => word.trim() !== '');
                    const initials = name.length >= 2 ? (name[0][0] + name[1][0]).toUpperCase() : name[0][0].toUpperCase();
                    return (
                        <TouchableOpacity
                            style={[
                                styles.friendContainer,
                                {backgroundColor: isSelected ? currentTheme.cardBackground : currentTheme.background},
                            ]}
                            onPress={() => toggleSelect(item.username)}
                        >
                            <View style={styles.friendInfo}>
                                <View
                                    style={[styles.avatar, {borderColor: currentTheme.headerTitle}]}>
                                    {item.profile_picture ? (
                                        <Image source={{uri: item.profile_picture}} style={{
                                            width: 40,
                                            height: 40,
                                            borderRadius: 20
                                        }}/>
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
                                    <Text style={[styles.name, {color: currentTheme.text}]}>
                                        {item.firstname} {item.lastname}
                                    </Text>
                                    <Text
                                        style={[styles.subText, {color: currentTheme.text + "99"}]}>
                                        @{item.username}
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.circleWrapper}>
                                {isSelected ? (
                                    <View
                                        style={[styles.circleFilled, {backgroundColor: currentTheme.headerTitle}]}>
                                        <Ionicons name="checkmark" size={24} color={currentTheme.background}/>
                                    </View>
                                ) : (
                                    <View
                                        style={[styles.circleOutline, {borderColor: currentTheme.headerTitle}]}/>
                                )}
                            </View>
                        </TouchableOpacity>
                    );
                }}
            </ThemeContext.Consumer>
        );
    };

    return (
        <ThemeContext.Consumer>
            {({ currentTheme }) => {
                const styles = createStyles(currentTheme);
                return (
                    <SafeAreaView style={{flex: 1, backgroundColor: currentTheme.background}}>
                        {(isLoading || isCreating) ? (
                            <View style={{marginTop: 50}}>
                                <ActivityIndicator/>
                            </View>
                        ) : (
                            <View style={{flex: 1}}>
                                <View style={styles.photoRow}>
                                    <TouchableOpacity
                                        style={[styles.groupPhoto, {borderColor: currentTheme.headerTitle}]}
                                        onPress={async () => {
                                            const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
                                            if (status !== "granted") {
                                                alert("Permission required to access photos.");
                                                return;
                                            }
                                            const result = await ImagePicker.launchImageLibraryAsync({
                                                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                                                allowsEditing: true,
                                                aspect: [1, 1],
                                                quality: 0.8,
                                            });
                                            if (!result.canceled) {
                                                setGroupImage(result.assets[0].uri);
                                            }
                                        }}
                                        disabled={isCreating}
                                    >
                                        {groupImage ? (
                                            <Image source={{uri: groupImage}} style={styles.groupPhotoImage}/>
                                        ) : (
                                            <Ionicons name="camera" size={28} color={currentTheme.headerTitle}/>
                                        )}
                                    </TouchableOpacity>
                                    <View style={{flex: 1, marginLeft: 12}}>
                                        <Text style={{color: currentTheme.text, fontWeight: "bold"}}>Group photo</Text>
                                        <Text style={{color: currentTheme.text + "99", fontSize: 12}}>Optional — shown in chat list</Text>
                                    </View>
                                    {groupImage ? (
                                        <TouchableOpacity onPress={() => setGroupImage(null)}>
                                            <Text style={{color: currentTheme.headerTitle}}>Remove</Text>
                                        </TouchableOpacity>
                                    ) : null}
                                </View>

                                <View style={styles.header}>
                                    <TextInput
                                        value={groupName}
                                        onChangeText={setGroupName}
                                        placeholder="Group name (optional)"
                                        placeholderTextColor={currentTheme.text + "99"}
                                        style={[styles.input, {
                                            backgroundColor: currentTheme.cardBackground,
                                            color: currentTheme.text
                                        }]}
                                        selectionColor={currentTheme.headerTitle}
                                    />
                                </View>

                                <View style={styles.searchContainer}>
                                    <View
                                        style={[styles.searchBar, {backgroundColor: currentTheme.cardBackground}]}>
                                        <Ionicons name="search" size={20} color={currentTheme.text}
                                                  style={{marginRight: 10}}/>
                                        <TextInput
                                            style={[styles.searchInput, {color: currentTheme.text}]}
                                            placeholder="Search"
                                            placeholderTextColor={currentTheme.text + "99"}
                                            value={searchQuery}
                                            onChangeText={filterBuddies}
                                            selectionColor={currentTheme.headerTitle}
                                        />
                                    </View>
                                </View>

                                <FlatList
                                    data={filteredBuddies}
                                    keyExtractor={(item) => item.username}
                                    renderItem={renderBuddy}
                                    contentContainerStyle={{paddingBottom: 40}}
                                />
                            </View>
                        )}
                    </SafeAreaView>
                );
            }}
        </ThemeContext.Consumer>
    );
};

const createStyles = (theme) => StyleSheet.create({
    header: {padding: 20},
    input: {borderRadius: 10, paddingHorizontal: 10, fontSize: 16},
    friendContainer: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    friendInfo: {flexDirection: "row", alignItems: "center"},
    searchContainer: {
        alignItems: "center",
        marginBottom: 20,
        paddingHorizontal: 20
    },
    searchBar: {
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 25,
        paddingHorizontal: 15,
        height: 40,
        elevation: 2
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        paddingVertical: 0,
        marginLeft: -10,
        marginRight: 5,
        backgroundColor: "transparent"
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center"
    },
    textBox: {marginLeft: 10, justifyContent: "center"},
    name: {fontSize: 16, fontWeight: "bold"},
    subText: {fontSize: 12},
    circleWrapper: {paddingHorizontal: 6},
    circleOutline: {
        width: 30,
        height: 30,
        borderRadius: 10,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center"
    },
    circleFilled: {
        width: 30,
        height: 30,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center"
    },
    createButton: {marginRight: 15, fontWeight: "bold", fontSize: 18},
    photoRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 5,
    },
    groupPhoto: {
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 2,
        alignItems: "center",
        justifyContent: "center",
    },
    groupPhotoImage: {
        width: 56,
        height: 56,
        borderRadius: 28,
    },
});

export default CreateGroupChat;
