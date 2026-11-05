import React, {useState, useContext} from "react";
import {
    StyleSheet,
    View,
    Text,
    Alert,
    ImageBackground,
    Dimensions
} from "react-native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {Card, Title, Paragraph, Button, Menu} from "react-native-paper";
import {Ionicons, MaterialIcons} from "@expo/vector-icons";
import {ChatSelectModal} from "./ChatSelectModal";


const ShopQuestCard = ({
                           item,
                           index,
                           unlocked,
                           handleJourneyTap,
                           setSnackbarText,
                           setSnackbarVisible,
                           handleUnlock
                       }) => {
    const netContext = useContext(NetworkContext);
    const [visible, setVisible] = useState(false);
    const [menuAnchor, setMenuAnchor] = useState({x: 0, y: 0});
    const [chatSelectModalVisible, setChatSelectModalVisible] = useState(false);
    const openMenu = () => setVisible(true);
    const closeMenu = () => setVisible(false);

    let isntDoable = index > 1

    const shareQuestToChat = async (chat_id, quest_id) => {
        setChatSelectModalVisible(false);
        const response = await netContext.sendSharedSubmittedQuestMessage(chat_id, quest_id);
        if (response != null) {
            setSnackbarText("Shared with friend");
            setSnackbarVisible(true);
            setTimeout(() => setSnackbarVisible(false), 10000);
        }
        closeMenu();
    }

    return (
        <ThemeContext.Consumer>
            {({ currentTheme }) => {
                const styles = createStyles(currentTheme);
                const cardStyles = createCardStyles(currentTheme);
                return (
                    <>
                        <ChatSelectModal
                            onPressChatRoom={chat => shareQuestToChat(chat.chat_id, item.id)}
                            title={"Who would you like to share this Quest with?"}
                            visible={chatSelectModalVisible}
                            setVisible={setChatSelectModalVisible}>
                        </ChatSelectModal>

                        {unlocked ? <Card style={[cardStyles.cardContainer]}>
                                {item.media && (
                                    <ImageBackground source={{uri: item.media}}
                                                     style={styles.image}>
                                    </ImageBackground>)}
                                <Card.Content>
                                    <View style={{
                                        flexDirection: "row",
                                        justifyContent: "space-between"
                                    }}>
                                        <Text accessibilityRole="header" style={styles.title}>{item.name}</Text>
                                        <View style={{flexDirection: "col"}}>
                                            <View style={{flexDirection: "row", marginTop: 5}}>
                                                <Ionicons name="time-outline" size={18}
                                                          accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                                          color={currentTheme.text}
                                                          style={{marginRight: 4}}/>
                                                <Text accessibilityLabel={item.estimated_time ? `Estimated time: ${item.estimated_time} minutes` : 'Estimated time unknown'} style={{color: currentTheme.text, fontSize: 13}}>
                                                    {item.estimated_time ? `${item.estimated_time} min` : "Unknown"}
                                                </Text>
                                            </View>
                                            <View style={{flexDirection: "row", marginTop: 5}}>
                                                <Ionicons name="star-outline" size={18}
                                                          accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                                          color={currentTheme.text}
                                                          style={{marginRight: 4}}/>
                                                <Text accessibilityLabel={item.difficulty != null ? `Difficulty: ${item.difficulty}` : 'Difficulty unknown'} style={{color: currentTheme.text, fontSize: 13}}>
                                                    {item.difficulty != null ? `${item.difficulty}` : "Unknown"}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>

                                    <Paragraph style={styles.paragraph}
                                               numberOfLines={item.media ? 2 : 4}>
                                        {item.instructions}
                                    </Paragraph>
                                </Card.Content>
                                <Card.Actions
                                    style={{
                                        margin: 0,
                                        padding: 0,
                                        justifyContent: "flex-end",
                                        marginTop: 7
                                    }}>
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
                                </Card.Actions>
                            </Card>

                            : <Card style={[cardStyles.cardContainer]}>
                                <View style={[cardStyles.cardWrapper]}>
                                    {item.media && (
                                        <ImageBackground source={{uri: item.media}}
                                                         style={styles.image}>
                                        </ImageBackground>)}
                                    <Card.Content>
                                        <View style={{
                                            flexDirection: "row",
                                            justifyContent: "space-between"
                                        }}>
                                            <Text accessibilityRole="header" style={styles.title}>{item.name}</Text>
                                            <View style={{flexDirection: "col"}}>
                                                <View style={{
                                                    flexDirection: "row",
                                                    marginTop: 5
                                                }}>
                                                    <Ionicons name="time-outline" size={18}
                                                              accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                                              color={currentTheme.text}
                                                              style={{marginRight: 4}}/>
                                                    <Text accessibilityLabel={item.estimated_time ? `Estimated time: ${item.estimated_time} minutes` : 'Estimated time unknown'} style={{
                                                        color: currentTheme.text,
                                                        fontSize: 13
                                                    }}>
                                                        {item.estimated_time ? `${item.estimated_time} min` : "Unknown"}
                                                    </Text>
                                                </View>
                                                <View style={{
                                                    flexDirection: "row",
                                                    marginTop: 5
                                                }}>
                                                    <Ionicons name="star-outline" size={18}
                                                              accessible={false} accessibilityElementsHidden importantForAccessibility="no"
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
                                            {item.instructions}
                                        </Paragraph>
                                    </Card.Content>
                                    <Card.Actions style={{
                                        margin: 0,
                                        padding: 0,
                                        justifyContent: "flex-end"
                                    }}>
                                        <Button
                                            icon={isntDoable ? "lock" : undefined}
                                            accessibilityLabel={`Unlock ${item.name} with ${item.unlock_price} coins`}
                                            labelStyle={{
                                                fontSize: 14,
                                                color: isntDoable ? currentTheme.text : currentTheme.text
                                            }}
                                            onPress={() => handleUnlock(item)}
                                        >
                                            Unlock with 🪙 <Text
                                            style={{color: "gold"}}>{item.unlock_price}</Text>
                                        </Button>
                                    </Card.Actions>
                                </View>
                            </Card>}
                    </>
                );
            }}
        </ThemeContext.Consumer>
    )
}

export default ShopQuestCard;

const createStyles = (theme) => StyleSheet.create({
    title: {
        marginRight: 20,
        marginTop: 5,
        fontSize: 18,
        color: theme.headerTitle,
        fontWeight: "bold",
        maxWidth: "70%",
    },
    paragraph: {
        color: theme.text2,
        fontSize: 12,
    },
    icon: {
        marginTop: 5,
    },
    image: {
        height: Dimensions.get("window").width / 2.5,
        flex: 1,
        margin: -10,
        marginBottom: 5,
        borderTopLeftRadius: 10,
        borderTopRightRadius: 10,
        overflow: "hidden",
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
        borderRadius: 10,
        margin: -10,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    }
});

const createCardStyles = (theme) => StyleSheet.create({
    cardContainer: {
        margin: 10,
        borderRadius: 10,
        marginHorizontal: 10,
        padding: 10,
        backgroundColor: theme.cardBackground,
        elevation: 4,
        minWidth: "90%",
    },
});