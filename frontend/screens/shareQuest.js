import React, { useState, useEffect, useContext } from 'react';
import DropDownPicker from 'react-native-dropdown-picker';
import { CheckBox } from 'react-native-elements';
import { NetworkContext } from '../contexts/Networking';
import { ThemeContext } from '../contexts/ThemeContext';
import url from '../contexts/networkingHelpers/BackendURL';
import { Modal, Portal, Button, ActivityIndicator } from 'react-native-paper';
import ScreenWrapper from '../components/ScreenWrapper';
import ShiftAway from '../components/ShiftAway';
import Fade from '../components/Fade';
import {
    StyleSheet,
    Text,
    View,
    Share,
    TouchableOpacity,
    Image,
    KeyboardAvoidingView,
    SafeAreaView,
    Platform,
} from 'react-native';

const ShareQuest = ({ navigation, route }) => {
    const netContext = useContext(NetworkContext);
    const { currentTheme } = useContext(ThemeContext);
    const styles = createStyles(currentTheme);

    const [noShare, setNoShare] = useState(true);
    const [shareQuest, setShareQuest] = useState(false);
    const [shareResponse, setShareResponse] = useState(false);
    const [addToPlaylist, setAddToPlaylist] = useState(false);
    const [removeFromPlaylist, setRemoveFromPlaylist] = useState(false);
    const [questInPlaylist, setQuestInPlaylist] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [checked, setChecked] = useState('first');
    const [chats, setChats] = useState([]);
    const [checkCompletionCalled, setCheckCompletionCalled] = useState(false);
    const [showNotification, setShowNotification] = useState(false);
    const [selectedChats, setSelectedChats] = useState([]);
    const [open, setOpen] = useState(false);
    const [isShift, setShift] = useState(false);

    // --- Helper functions ---
    const checkCompletion = async () => {
        if (!route.params?.journey) return;

        try {
            const res = await fetch(
                `${url}/api/progress/checkCompleteJourney/${route.params.journey.id}/`,
                {
                    method: 'GET',
                    headers: { Authorization: 'Token ' + netContext.token },
                }
            );
            const data = await res.json();
            if (data.response === 'true') setShowNotification(true);
        } catch (err) {
            console.error('Error occurred:', err);
        }
    };

    const hideNotification = () => setShowNotification(false);

    const onShare = async () => {
        try {
            await Share.share({
                title: 'Thrive Happiness App',
                message: 'I just completed this journey! Check it out',
            });
        } catch (error) {
            alert(error.message);
        }
    };

    const onSubmit = () => {
        if (checked !== 'first') sendMessages();

        const { quest } = route.params;
        const id = quest.id;
        const userQuest = quest.is_user_quest;

        if (userQuest) {
            if (addToPlaylist) netContext.addUserSubmittedQuest(id);
            else if (removeFromPlaylist) netContext.removeFromPlaylist(id, true);
        } else {
            if (addToPlaylist) netContext.addToPlaylist(id);
            else if (removeFromPlaylist) netContext.removeFromPlaylist(id, false);
        }

        navigation.popToTop();
    };

    const sendMessages = async () => {
        const { quest, answer } = route.params;
        const messageType = checked === 'second' ? 'success' : 'response';

        for (const chat of selectedChats) {
            const chatId = chat.chat_id;

            if (quest.is_user_quest) {
                if (messageType === 'success')
                    netContext.sendSubmittedQuestSuccessMessage(chatId, quest.id);
                else
                    netContext.sendSubmittedQuestResponseMessage(chatId, quest.id, answer);
            } else if (quest.is_ai_generated) {
                if (messageType === 'success')
                    netContext.sendAIGeneratedUserQuestSuccessMessage(chatId, quest.id);
                else
                    netContext.sendAIGeneratedUserQuestResponseMessage(chatId, quest.id, answer);
            } else {
                if (messageType === 'success')
                    netContext.sendQuestSuccessMessage(chatId, quest.id);
                else
                    netContext.sendQuestResponseMessage(chatId, quest.id, answer);
            }
        }
    };

    // --- useEffects ---
    useEffect(() => {
        netContext.getUserMeta();
        navigation.setOptions({ headerLeft: null, gestureEnabled: false });

        const getChats = async () => {
            const fetchedChats = await netContext.getChats();
            const validChats = fetchedChats.filter((chat) => chat.members.length > 1);
            const chatItems = [];

            for (const chat of validChats) {
                if (chat.name === netContext.username) continue;

                let chatName = chat.name?.trim();
                if (chatName.includes(netContext.username)) {
                    const members = chat.members.filter(
                        (m) => m.username && m.username !== netContext.username
                    );
                    chatName = members.map((m) => m.username).join(', ');
                }
                chatItems.push({ label: chatName, value: chat });
            }

            chatItems.sort((a, b) => a.label.localeCompare(b.label));
            setChats(chatItems);
        };

        getChats();
    }, []);

    useEffect(() => {
        const getPlaylist = async () => {
            const playlist = await netContext.getPlaylistQuests();
            const exists = playlist?.some((q) => q.id === route.params.quest.id);
            setQuestInPlaylist(!!exists);
            setIsLoading(false);
        };
        getPlaylist();
    }, []);

    if (!checkCompletionCalled) {
        checkCompletion();
        setCheckCompletionCalled(true);
    }

    // --- UI ---
    return (
        <ScreenWrapper>
            <ShiftAway visible={!isShift} duration={225} shift={-340}>
                {isLoading ? (
                    <SafeAreaView style={styles.centeredContainer}>
                        <ActivityIndicator />
                    </SafeAreaView>
                ) : (
                    <>
                        {/* Playlist Section */}
                        <View style={styles.section}>
                            <Text style={styles.title}>Favourite Quests</Text>
                            <CheckBox
                                title={
                                    questInPlaylist
                                        ? 'Remove Quest from Favourites'
                                        : 'Add Quest to Favourites'
                                }
                                checked={questInPlaylist ? removeFromPlaylist : addToPlaylist}
                                checkedIcon={questInPlaylist ? 'trash' : 'bookmark'}
                                uncheckedIcon={questInPlaylist ? 'trash' : 'bookmark'}
                                checkedColor={currentTheme.headerTitle}
                                uncheckedColor={currentTheme.inactiveTint}
                                textStyle={{ color: currentTheme.text }}
                                containerStyle={{
                                    backgroundColor: currentTheme.cardBackground,
                                    borderWidth: 0,
                                }}
                                onPress={() => {
                                    if (questInPlaylist)
                                        setRemoveFromPlaylist(!removeFromPlaylist);
                                    else setAddToPlaylist(!addToPlaylist);
                                }}
                            />
                        </View>

                        {/* Share Section */}
                        <View style={styles.section}>
                            <Text style={styles.title}>Share Quest</Text>
                            {['Don’t Share Quest', 'Share Quest Success', 'Share Quest Response'].map(
                                (label, i) => {
                                    const ids = ['first', 'second', 'third'];
                                    const setters = [setNoShare, setShareQuest, setShareResponse];
                                    const states = [noShare, shareQuest, shareResponse];
                                    return (
                                        <CheckBox
                                            key={i}
                                            title={label}
                                            checked={states[i]}
                                            checkedIcon="dot-circle-o"
                                            uncheckedIcon="circle-o"
                                            checkedColor={currentTheme.headerTitle}
                                            uncheckedColor={currentTheme.inactiveTint}
                                            textStyle={{ color: currentTheme.text }}
                                            containerStyle={{
                                                backgroundColor: currentTheme.cardBackground,
                                                borderWidth: 0,
                                            }}
                                            onPress={() => {
                                                setters.forEach((s, j) => s(i === j));
                                                setChecked(ids[i]);
                                            }}
                                        />
                                    );
                                }
                            )}
                        </View>

                        {/* Chat Selection */}
                        <KeyboardAvoidingView
                            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                            keyboardVerticalOffset={150}>
                            <Fade
                                visible={checked !== 'first'}
                                duration={300}
                                style={styles.dropdownWrapper}>
                                <DropDownPicker
                                    listMode="SCROLLVIEW"
                                    schema={{ label: 'label', value: 'value' }}
                                    open={open}
                                    value={selectedChats}
                                    items={chats}
                                    setOpen={setOpen}
                                    setValue={setSelectedChats}
                                    setItems={setChats}
                                    onOpen={() => setShift(true)}
                                    onClose={() => setShift(false)}
                                    style={{
                                        backgroundColor: currentTheme.cardBackground,
                                        borderColor: currentTheme.text,
                                    }}
                                    dropDownContainerStyle={{
                                        backgroundColor: currentTheme.cardBackground,
                                        borderColor: currentTheme.text,
                                        position: 'relative',
                                        top: 0,
                                    }}
                                    placeholder="Find Chats"
                                    placeholderStyle={{
                                        color: currentTheme.text,
                                        fontWeight: 'bold',
                                    }}
                                    searchTextInputStyle={{
                                        color: currentTheme.text,
                                        backgroundColor: currentTheme.cardBackground,
                                    }}
                                    multiple
                                    mode="BADGE"
                                    badgeDotColors={['#5951f5']}
                                />
                            </Fade>
                        </KeyboardAvoidingView>
                    </>
                )}
            </ShiftAway>

            {/* Submit Button */}
            <View style={styles.buttonsView}>
                <Button style={styles.submitButton} mode="contained" onPress={onSubmit}>
                    <Text style={styles.submitButtonText}>
                        {noShare || selectedChats.length === 0 ? 'Finish' : 'Share'}
                    </Text>
                </Button>
            </View>

            {/* Completion Modal */}
            {showNotification && (
                <Portal>
                    <Modal
                        visible={showNotification}
                        onDismiss={hideNotification}
                        contentContainerStyle={styles.streakModalContainer}>
                        <Text style={styles.modalTitle}>You did it!</Text>
                        <Text style={styles.modalBody}>
                            You've completed this journey! Check out more exciting journeys!
                        </Text>
                        <View style={styles.imageContainer}>
                            <Image
                                style={styles.image}
                                source={require('../assets/streakModalIcon.jpg')}
                            />
                        </View>
                        <View style={styles.modalCompletedOptions}>
                            <Button style={styles.button} mode="contained" onPress={onShare}>
                                <Text style={styles.buttonText}>Share</Text>
                            </Button>
                            <TouchableOpacity onPress={hideNotification}>
                                <Text style={styles.modalQuit}>Not now</Text>
                            </TouchableOpacity>
                        </View>
                    </Modal>
                </Portal>
            )}
        </ScreenWrapper>
    );
};

export default ShareQuest;

const createStyles = (theme) =>
    StyleSheet.create({
        centeredContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
        section: { marginTop: 30, justifyContent: 'center', marginHorizontal: 25 },
        title: { fontSize: 16, color: theme.headerTitle, fontWeight: 'bold', paddingBottom: 5 },
        buttonsView: {
            position: 'absolute',
            bottom: 0,
            width: '100%',
            backgroundColor: 'transparent',
            paddingVertical: 5,
        },
        submitButton: {
            marginVertical: 10,
            width: '70%',
            alignSelf: 'center',
            borderRadius: 50,
            backgroundColor: theme.headerTitle,
        },
        submitButtonText: { color: theme.background, fontSize: 16 },
        streakModalContainer: {
            backgroundColor: theme.cardBackground,
            padding: 30,
            margin: 30,
            borderRadius: 10,
            height: '70%',
        },
        modalTitle: { fontWeight: 'bold', fontSize: 32, color: theme.headerTitle },
        modalBody: { fontSize: 17, marginTop: 15, color: theme.text },
        imageContainer: { alignItems: 'center' },
        image: { height: 150, width: 150 },
        button: { marginTop: 30, width: 200 },
        buttonText: { color: theme.background },
        modalCompletedOptions: { alignItems: 'center' },
        modalQuit: {
            opacity: 0.6,
            fontSize: 17,
            fontWeight: 'bold',
            marginTop: 15,
            color: theme.text,
        },
        dropdownWrapper: {
            marginHorizontal: 25,
            marginTop: 30,
            justifyContent: 'flex-start',
            paddingHorizontal: 10,
        },
    });
