import React, {useState, useContext} from "react";
import {
    StyleSheet,
    View,
    Text,
    Dimensions,
    ImageBackground,
    Alert
} from "react-native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {Card, Paragraph, Button} from "react-native-paper";
import {Ionicons} from "@expo/vector-icons";
import {ChatSelectModal} from "./ChatSelectModal";

const QuestCard = ({
        item,
        index,
        handleJourneyTap,
        setSnackbarText,
        setSnackbarVisible,
        getPlaylistQuests = () => {
        },
        getUserQuests = () => {
        },
        getSharedQuests = () => {
        },
        getFeaturedQuests = () => {
        },
        isPlaylist = false,
        isUserQuest = false,
        isDailyQuest = false,
        isSharedQuest = false,
        viewingOnly = false,
        navigation,
        onHide,
        onUnhide, 
    }) => {
    const netContext = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);

    const [menuVisible, setMenuVisible] = useState(false);
    const [menuAnchor, setMenuAnchor] = useState({x: 0, y: 0});
    const [chatModalVisible, setChatModalVisible] = useState(false);
    const [favorited, setFavorited] = useState(isPlaylist);

    const isntDoable = index > 1 && !item.is_ai_generated;

    // Code simplified and reorganized for clarity using ChatGPT, October 11, 2025
    const onMenuPress = (event) => {
        const {nativeEvent} = event;
        setMenuAnchor({x: nativeEvent.pageX, y: nativeEvent.pageY});
        setMenuVisible(true);
    };
    const closeMenu = () => setMenuVisible(false);

    const toggleFavorite = async () => {
        setFavorited(!favorited);
        try {
            if (!favorited) {
                if (isUserQuest || isSharedQuest) {
                    await netContext.addUserSubmittedQuest(item.id);
                } else {
                    await netContext.addToPlaylist(item.id);
                }
            } else {
                if (isSharedQuest) {
                    await netContext.removeFromPlaylist(item.id, isSharedQuest);
                } else {
                    await netContext.removeFromPlaylist(item.id, isUserQuest);
                }
                getPlaylistQuests();
            }
            setTimeout(() => setSnackbarVisible(false), 10000);
        } catch (err) {
            console.error("Could not favourite:", err);
            setFavorited(favorited);
        }
        closeMenu();
    };

    const deleteQuest = async () => {
        Alert.alert("Warning", "Do you want to permanently delete this quest?",
            [
                {
                    text: "Yes",
                    onPress: async () => {
                        await netContext.deleteUserSubmittedQuest(item.id);
                    },
                },
                {text: "No", style: "cancel"},
            ]
        );
    };

    const shareQuestToChat = async (chat_id) => {
        setChatModalVisible(false);
        const response = isUserQuest
            ? await netContext.sendSharedSubmittedQuestMessage(chat_id, item.id)
            : await netContext.sendSharedQuestMessage(chat_id, item.id);

        if (response) {
            setSnackbarText("Shared with friend");
            setSnackbarVisible(true);
            setTimeout(() => setSnackbarVisible(false), 10000);
        }
        closeMenu();
    };

    const styles = StyleSheet.create({
        title: {
            marginRight: 20,
            marginTop: 5,
            fontSize: 18,
            color: currentTheme.headerTitle,
            fontWeight: "bold",
            maxWidth: "70%",
        },
        paragraph: {
            color: currentTheme.text2,
            fontSize: 12,
            marginHorizontal: 10,
        },
        icon: {marginTop: 5},
        image: {
            height: Dimensions.get("window").width / 2.5,
            flex: 1,
            margin: -10,
            marginBottom: 5,
            borderTopLeftRadius: 10,
            borderTopRightRadius: 10,
            overflow: "hidden",
        },
    });

    const cardStyles = StyleSheet.create({
        cardContainer: {
            margin: 10,
            borderRadius: 10,
            marginHorizontal: 10,
            padding: 10,
            backgroundColor: currentTheme.cardBackground,
            elevation: 4,
            minWidth: "90%",
        },
    });

    return (
        <>
            <ChatSelectModal
                onPressChatRoom={(chat) => shareQuestToChat(chat.chat_id)}
                title="Who would you like to share this Quest with?"
                visible={chatModalVisible}
                setVisible={setChatModalVisible}
            />

            <Card style={cardStyles.cardContainer}>
                {item.media && <ImageBackground source={{uri: item.media}}
                                                style={styles.image}/>}

                <View style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    marginHorizontal: 10,
                }}>
                    <Text accessibilityRole="header" style={styles.title}>{item.name}</Text>
                    <View style={{flexDirection: "col"}}>
                        <View style={{flexDirection: "row", marginTop: 5}}>
                            <Ionicons name="time-outline" size={18}
                                      accessible={false}
                                      accessibilityElementsHidden
                                      importantForAccessibility="no"
                                      color={currentTheme.text}
                                      style={{marginRight: 4}}/>
                            <Text accessibilityLabel={item.estimated_time ? `Estimated time: ${item.estimated_time} minutes` : 'Estimated time unknown'} style={{
                                color: currentTheme.text,
                                fontSize: 13
                            }}>
                                {item.estimated_time ? `${item.estimated_time} min` : "Unknown"}
                            </Text>
                        </View>
                        <View style={{flexDirection: "row", marginTop: 5}}>
                            <Ionicons name="star-outline" size={18}
                                      accessible={false}
                                      accessibilityElementsHidden
                                      importantForAccessibility="no"
                                      color={currentTheme.text}
                                      style={{marginRight: 4}}/>
                            <Text accessibilityLabel={item.difficulty != null ? `Difficulty: ${item.difficulty}` : 'Difficulty unknown'} style={{
                                color: currentTheme.text,
                                fontSize: 13
                            }}>
                                {item.difficulty != null ? `${item.difficulty}` : "Unknown"}
                            </Text>
                        </View>
                    </View>
                </View>

                <Paragraph style={styles.paragraph}
                           numberOfLines={item.media ? 2 : 4}>
                    {item.instructions || item.description || "No instructions provided yet."}
                </Paragraph>

                <Card.Actions
                    style={{
                        margin: 0,
                        padding: 0,
                        justifyContent: "flex-end",
                        marginTop: 7
                    }}>
                    <View style={{
                        flexDirection: "row",
                        alignItems: "center",
                        flex: 1,
                    }}>
                        {!isDailyQuest && !viewingOnly && !item.is_unlocked && (
                            <Ionicons
                                name={favorited ? "heart" : "heart-outline"}
                                accessible
                                accessibilityRole="button"
                                accessibilityLabel={favorited ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`}
                                accessibilityState={{selected: favorited}}
                                size={24}
                                color={favorited ? "red" : currentTheme.text}
                                style={{marginRight: 20}}
                                onPress={toggleFavorite}
                            />
                        )}
                        {isUserQuest && !isSharedQuest && !viewingOnly && (
                            <>
                                <Ionicons
                                    name="create-outline"
                                    accessible
                                    accessibilityRole="button"
                                    accessibilityLabel={`Edit ${item.name}`}
                                    size={24}
                                    color={currentTheme.text}
                                    style={{marginRight: 20}}
                                    onPress={() => navigation?.navigate("Edit Quest", { quest: item })}
                                />
                                <Ionicons
                                    name="trash-outline"
                                    accessible
                                    accessibilityRole="button"
                                    accessibilityLabel={`Delete ${item.name}`}
                                    accessibilityHint="Opens a confirmation before permanently deleting this quest"
                                    size={24}
                                    color={currentTheme.text}
                                    style={{marginRight: 20}}
                                    onPress={deleteQuest}
                                />
                            </>
                        )}
                        {!isSharedQuest && !item.is_unlocked && (!viewingOnly || onUnhide) && (
                            <Ionicons name="share-social-outline" size={24}
                                      accessible
                                      accessibilityRole="button"
                                      accessibilityLabel={`Share ${item.name}`}
                                      accessibilityHint="Choose a chat to share this quest with"
                                      color={currentTheme.text}
                                      style={{marginRight: 20}}
                                      onPress={() => setChatModalVisible(true)}/>
                        )}
                        {onHide && !viewingOnly && !item.is_unlocked && (
                            <Ionicons name="eye-off-outline" size={24}
                                      accessible
                                      accessibilityRole="button"
                                      accessibilityLabel={`Hide ${item.name}`}
                                      color={currentTheme.text}
                                      onPress={() => onHide(item)}/>
                        )}
                    </View>
                    {!viewingOnly && (
                        <Button
                            icon={isntDoable ? "lock" : undefined}
                            accessibilityLabel={`Start quest: ${item.name}${isntDoable ? ', locked' : ''}`}
                            style={{backgroundColor: currentTheme.headerTitle}}
                            labelStyle={{
                                fontSize: 14,
                                color: currentTheme.background,
                            }}
                            onPress={() => handleJourneyTap(item, isntDoable)}
                        >
                            Start Quest
                        </Button>
                    )}
                    {viewingOnly && !onUnhide &&(
                        <Button
                    style={{backgroundColor: currentTheme.headerTitle}}
                    labelStyle={{
                        fontSize: 14,
                        color: currentTheme.background,
                    }}
                    onPress={() => handleJourneyTap(item, isntDoable)}
                    accessibilityLabel={`View quest: ${item.name}`}
                >
                    View Quest
                    
                    </Button>
                     )}
                     
                    {onUnhide &&(
                        <Button
                    style={{backgroundColor: currentTheme.headerTitle}}
                    labelStyle={{
                        fontSize: 14,
                        color: currentTheme.background,
                    }}
                    onPress={() => onUnhide(item)}
                    accessibilityLabel={`Restore ${item.name}`}
                >
                    Restore
                    
                </Button>
                        )}
                </Card.Actions>
            </Card>
        </>
    );
};

export default QuestCard;
