import React, { useState, useContext } from "react";
import {
  StyleSheet,
  View,
  Text,
  Alert,
  ImageBackground,
  Dimensions
} from "react-native";
import { NetworkContext } from "../contexts/Networking";
import { Card, Title, Paragraph, Button, Menu } from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";
import { ChatSelectModal } from "./ChatSelectModal";


const UserQuestCard = ({
    item,
    index,
    handleJourneyTap,
    setSnackbarText,
    setSnackbarVisible,
    isPlaylist=false,
    getPlaylistQuests=(() => {}),
    getUserQuests=(() => {}),
}) => {
    const netContext = useContext(NetworkContext);
    const [visible, setVisible] = useState(false);
    const [menuAnchor, setMenuAnchor] = useState({ x: 0, y: 0 });
    const [chatSelectModalVisible, setChatSelectModalVisible] = useState(false);
    const openMenu = () => setVisible(true);
    const closeMenu = () => setVisible(false);

    let isntDoable = index > 1

    const onMenuPress = (event) => {
        const { nativeEvent } = event;
        const anchor = {
            x: nativeEvent.pageX,
            y: nativeEvent.pageY,
        };

        setMenuAnchor(anchor);
        openMenu();
    }

    const shareQuestToChat = async (chat_id, quest_id) => {
        setChatSelectModalVisible(false);
        console.log(" 1   ", chat_id)
        const response = await netContext.sendSharedSubmittedQuestMessage(chat_id, quest_id);
        if (response != null) {
            setSnackbarText("Shared with friend");
            setSnackbarVisible(true);
            setTimeout(() => setSnackbarVisible(false), 10000);
        }
        closeMenu();
    }

    showWarning = (quest_id) => {
        Alert.alert(
            "Warning",
            "Do you want to permanently delete this quest?",
            [
                { text: "Yes", onPress: () => handleDeleteQuest(quest_id) },
                { text: "No", onPress: () => console.log("Cancel Pressed"), style: "cancel"}
            ],
            { cancelable: true }
        );
    }

    const onAddToPlaylistPress = async (quest_id) => {
        const response = await netContext.addUserSubmittedQuest(quest_id);
        if (response?.error) {
            setSnackbarText(response.error);
            setSnackbarVisible(true);
        }
        if (response?.Sucess) {
            setSnackbarText("Added to your playlist");
            setSnackbarVisible(true);
            setTimeout(() => setSnackbarVisible(false), 10000);
        }
        closeMenu();
    };

    const onRemoveFromPlaylistPress = async (quest_id) => {
        const response = await netContext.removeFromPlaylist(quest_id);
        if (response?.length > 0) {
            console.log("Removed from your playlist");
            setSnackbarText("Removed from your playlist");
            setSnackbarVisible(true);
            setTimeout(() => setSnackbarVisible(false), 10000);
        }
        console.log("Removed from your playlist");
        closeMenu();
        getPlaylistQuests();
    };

    const handleDeleteQuest = async (quest_id) => {
        const response = await netContext.deleteUserSubmittedQuest(quest_id);
        if (response.response === "Sucessfully deleted") {
            console.log("Quest deleted from database");
            setSnackbarText("Quest permanently deleted");
            setSnackbarVisible(true);
            setTimeout(() => setSnackbarVisible(false), 10000);
            closeMenu();
            getUserQuests();
        }
        else
        {
            console.log("Quest not deleted from database");
            setSnackbarText("Error deleting quest");
            setSnackbarVisible(true);
            setTimeout(() => setSnackbarVisible(false), 10000);
        }
    };

    return ( 
        <>
            <ChatSelectModal
                onPressChatRoom={chat => shareQuestToChat(chat.chat_id, item.id)}
                title={"Who would you like to share this Quest with?"}
                visible={chatSelectModalVisible}
                setVisible={setChatSelectModalVisible}>
            </ChatSelectModal>
        <Card style={[cardStyles.cardContainer]}>
            {item.media && (
              <ImageBackground source={{uri: item.media}} style={styles.image}>
              </ImageBackground>)}
            <Card.Content>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text accessibilityRole="header" style={styles.title}>{item.name}</Text>
                    <Title accessibilityLabel={`Difficulty: ${item.difficulty}`} style={{ fontSize: 15, flex: 1, color:'black'}}>{item.difficulty} ★ </Title>
                    <MaterialIcons
                        style={styles.icon}
                        name='keyboard-control'
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel={`Options for ${item.name}`}
                        accessibilityState={{expanded: visible}}
                        color="#590de4"
                        size={20}
                        onPress={onMenuPress}
                    />
                    <Menu
                        visible={visible}
                        onDismiss={closeMenu}
                        anchor={menuAnchor}
                    >
                        {isPlaylist ? (
                            <Menu.Item onPress={() => onRemoveFromPlaylistPress(item.id)} title="Remove from Favourites" />
                        ) : (
                            <>
                            <Menu.Item onPress={() => onAddToPlaylistPress(item.id)} title="Add to Favourites" />
                            <Menu.Item onPress={() => showWarning(item.id)} title="Delete Quest" />
                            </>
                        )}
                        <Menu.Item
                                onPress={() => {
                                    closeMenu();
                                    setChatSelectModalVisible(true);
                                }}
                                title="Share with Friend"
                            />
                    </Menu>
                </View>
                {item.estimated_time ? 
                    <View style={{ flexDirection: "row" }}>
                    
                        <Paragraph style={{ fontWeight: "bold", color:'black' }}>Estimated Time: </Paragraph>
                        <Paragraph style={{color:'black'}}>{item.estimated_time} Minutes </Paragraph>
                    </View>
                    :
                    <View style={{ flexDirection: "row" }}>
                    
                    <Paragraph style={{ fontWeight: "bold", color:'black' }}>Estimated Time: </Paragraph>
                    <Paragraph style={{color:'black'}}>Unknown</Paragraph>
                </View>
                }
                

                <Paragraph style={{ fontWeight: "bold", color:'black' }}>Instructions</Paragraph>
                <Paragraph style={styles.paragraph} numberOfLines={item.media ? 2 : 4}>{item.instructions}</Paragraph>
            </Card.Content>
            <Card.Actions style={{ margin: 0, padding: 0, justifyContent: "flex-end" }}>
                <Button
                    icon={isntDoable ? "lock" : undefined}
                    accessibilityLabel={`Start quest: ${item.name}${isntDoable ? ', locked' : ''}`}
                    labelStyle={{ fontSize: 14, color: isntDoable ? '#D0D3D3' : "#561d70"}}
                    onPress={() => handleJourneyTap(item, isntDoable)}
                >
                    Start Quest
                </Button>
            </Card.Actions>
        </Card>
    </>
    )
}

export default UserQuestCard;

const styles = StyleSheet.create({
    title:{
        marginRight: 20,
        marginTop: 5,
        fontSize: 18,
        color: "#561d70",
        fontWeight: 'bold',
        maxWidth: "70%",
    },
    paragraph:{
        color: "black",
        fontSize: 12
    },
    icon: {
        marginTop: 5,
    },
    image: {
    height: Dimensions.get('window').width / 2.5,
    flex: 1,
    margin: -10,
    marginBottom: 5,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    overflow: 'hidden'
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
  
  const cardStyles = StyleSheet.create({
    cardContainer: {
        margin: 10,
        borderRadius: 10, 
        marginHorizontal: 10,
        padding: 10,
        backgroundColor: "#edf7f5",
        elevation: 4,
        minWidth: "90%",
    },
  });
