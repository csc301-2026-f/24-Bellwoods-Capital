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

const JourneyCard = ({
        item,
        handleJourneyTap,
        isLiked = false,
        isUserCreated = false,
        getFavouriteJourneys = () => {
        },
        navigation, 
    }) => {
    const netContext = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);

    const [chatModalVisible, setChatModalVisible] = useState(false);
    const [favorited, setfavorited] = useState(isLiked);

    const toggleFavorite = async () => {
        setfavorited(!favorited);
        try {
            if (!favorited) {
                await netContext.addToFavouriteJourneys(item.id, isUserCreated);
            } else {
                await netContext.removeFromFavouriteJourneys(item.id, isUserCreated);
                getFavouriteJourneys();
            }
        } catch (err) {
            console.error("Could not favourite:", err);
            setfavorited(favorited);
        }
    };

    const deleteJourney = async () => {
        Alert.alert("Warning", "Do you want to permanently delete this journey?",
            [
                {
                    text: "Yes",
                    onPress: async () => {
                        const res = await netContext.deleteUserSubmittedJourney(item.id);
                        if (res?.response === "Successfully deleted") {
                            getJourneys();
                        }
                    },
                },
                {text: "No", style: "cancel"},
            ]
        );
    };

    const shareJourneyToChat = async (chat_id) => {
        setChatModalVisible(false);
        const response = await netContext.sendSharedJourneyMessage(chat_id, item.id);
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
    });

    const cardStyles = StyleSheet.create({
        cardContainer: {
            margin: 10,
            borderRadius: 10,
            padding: 10,
            backgroundColor: currentTheme.cardBackground,
            elevation: 4,
            minWidth: "90%",
        },
    });

    return (
        <>
            <ChatSelectModal
                onPressChatRoom={(chat) => shareJourneyToChat(chat.chat_id)}
                title="Who would you like to share this Journey with?"
                visible={chatModalVisible}
                setVisible={setChatModalVisible}
            />

            <Card style={cardStyles.cardContainer}>
                {item.media && <ImageBackground source={{uri: item.media}}
                                                style={styles.image}/>}
                <View style={{marginHorizontal: 10}}>
                    <Text style={styles.title}>{item.name}</Text>
                    <Paragraph style={styles.paragraph}
                               numberOfLines={item.media ? 2 : 4}>
                        {item.description}
                    </Paragraph>
                </View>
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
                        <Ionicons
                            name={favorited ? "heart" : "heart-outline"}
                            size={24}
                            color={favorited ? "red" : currentTheme.text}
                            style={{marginRight: 20}}
                            onPress={toggleFavorite}
                        />
                        {isUserCreated && (
                            <>
                                <Ionicons
                                    name="create-outline"
                                    size={24}
                                    color={currentTheme.text}
                                    style={{marginRight: 20}}
                                    onPress={() => navigation?.navigate("Edit Journey", { journey: item })}
                                />
                                <Ionicons
                                    name="trash-outline"
                                    size={24}
                                    color={currentTheme.text}
                                    style={{marginRight: 20}}
                                    onPress={deleteJourney}
                                />
                            </>
                        )}
                        <Ionicons name="share-social-outline" size={24}
                                  color={currentTheme.text}
                                  onPress={() => setChatModalVisible(true)}/>
                    </View>
                    <Button
                        style={{backgroundColor: currentTheme.headerTitle}}
                        labelStyle={{
                            fontSize: 14,
                            color: currentTheme.background,
                        }}
                        onPress={() => handleJourneyTap(item)}
                    >
                        View Journey
                    </Button>
                </Card.Actions>
            </Card>
        </>
    );
};

export default JourneyCard;