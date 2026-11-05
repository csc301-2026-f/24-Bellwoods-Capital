import "react-native-gesture-handler";
import React, {useContext, useRef} from "react";
import {Ionicons} from "@expo/vector-icons";
import {
    StyleSheet,
    SafeAreaView,
    ScrollView,
    View,
    TouchableOpacity,
    RefreshControl,
    Animated,
    Alert,
} from "react-native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {Text, Avatar} from 'react-native-paper';
import {Dimensions} from "react-native";
import {useState, useEffect} from "react";
import {useNavigation} from '@react-navigation/native';

const windowWidth = Dimensions.get('window').width; //full widthDimensions.get('window').height;
import {notifyOfNewlyCompletedAchievements} from "./Achievements";

export default function SeeBuddyRequests() {
    let netContext = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    let navigation = useNavigation();
    // A list of BuddyRequest components
    let [buddyRequests, setBuddyRequests] = useState([]);
    let [refreshing, setRefreshing] = useState(false);
    let [getPrevBuddyRequests, setPrevBuddyRequests] = useState([]);
    const [celebration, setCelebration] = useState(0);
    const onFriendAdded = () => setCelebration(value => value + 1);

    const fetchBuddyRequests = async () => {
        let buddies = await netContext.fetchBuddyRequest();
        let b_requests = [];
        for (let i = 0; i < buddies.length; i++) {
            const buddyInfo = await netContext.fetchUserByUsername(buddies[i]);
            b_requests.push(<BuddyRequest key={buddies[i]} buddyInfo={buddyInfo} onFriendAdded={onFriendAdded}/>);
        }
        setPrevBuddyRequests(buddyRequests);
        setBuddyRequests(b_requests);
        return buddies;
    }

    const refreshBuddyRequests = () => {
        setRefreshing(true);
        fetchBuddyRequests().then(() => {
            setRefreshing(false);
        });
    }

    const navigateToAddBuddy = () => {
        navigation.navigate("addBuddy");
    }

    useEffect(() => {
        fetchBuddyRequests();
    }, []);

    const styles = createStyles(currentTheme);

    return (
        <SafeAreaView
            style={[styles.linearGradient, {backgroundColor: currentTheme.background}]}>
            <ScrollView style={styles.body} contentContainerStyle={{
                alignItems: "center",
                paddingHorizontal: 20
            }}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={refreshBuddyRequests}
                                tintColor={currentTheme.headerTitle}/>}
            >
                {buddyRequests}
                {buddyRequests.length === 0 &&
                    <Text style={{color: currentTheme.text}}> No Buddy
                        Requests</Text>}
            </ScrollView>
            {celebration > 0 && <FriendAddedAnimation key={celebration}/>}
        </SafeAreaView>
    );
}

function FriendAddedAnimation() {
    const {currentTheme} = useContext(ThemeContext);
    const progress = useRef(new Animated.Value(0)).current;
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const animation = Animated.sequence([
            Animated.timing(progress, {toValue: 1, duration: 250, useNativeDriver: true}),
            Animated.timing(progress, {toValue: 2, duration: 200, useNativeDriver: true}),
            Animated.delay(700),
            Animated.timing(progress, {toValue: 3, duration: 300, useNativeDriver: true}),
        ]);
        animation.start(({finished}) => {
            if (finished) setVisible(false);
        });
        return () => animation.stop();
    }, [progress]);

    if (!visible) return null;
    const styles = createStyles(currentTheme);
    return (
        <View pointerEvents="none" style={styles.celebrationOverlay}>
            <Animated.View
                accessibilityLiveRegion="polite"
                accessibilityLabel="Friend Added!"
                style={[styles.celebrationCard, {
                    opacity: progress.interpolate({inputRange: [0, 1, 2, 3], outputRange: [0, 1, 1, 0]}),
                }]}>
                <Animated.Text style={[styles.heart, {transform: [{scale: progress.interpolate({
                    inputRange: [0, 1, 2, 3], outputRange: [0.4, 1, 1.15, 1.15],
                })}]}]}>❤️</Animated.Text>
                <Text style={styles.celebrationText}>Friend Added!</Text>
            </Animated.View>
        </View>
    );
}

function BuddyRequest({buddyInfo, onFriendAdded}) {
    const {currentTheme} = useContext(ThemeContext);
    const navigation = useNavigation();
    // A flag denoting whether this BuddyRequest has been accepted/rejected.
    // True => user has not yet interacted with this BuddyRequest
    // False => This BuddyRequest has been accepted/rejected
    let [opened, setOpened] = useState(true);
    const [accepting, setAccepting] = useState(false);
    let displayName = buddyInfo.firstname + " " + buddyInfo.lastname;
    let name = displayName.split(' ').filter(word => word.trim() !== '');
    const initials = name.length >= 2 ? (name[0][0] + name[1][0]).toUpperCase() : name[0][0].toUpperCase();
    if (!opened) {
        return;
    }
    const styles = createStyles(currentTheme);
    return (
            <TouchableOpacity testID={buddyInfo.username} disabled={accepting} style={styles.buddyRequest} onPress={() => navigation.navigate("Profile", {username: buddyInfo.username})}>
                <View style={styles.buddy}>
                    <View>
                        <View flexDirection="row" alignItems="center">
                            <View style={styles.avatar}>
                                {buddyInfo.profile_picture ? (
                                    <Avatar.Image size={50}
                                                  source={{uri: buddyInfo.profile_picture}}/>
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
                            <Text
                                style={styles.name}> {buddyInfo.firstname} {buddyInfo.lastname} </Text>
                        </View>
                    </View>
                    <View style={{flexDirection: "row"}}>
                        <AcceptBuddyButton setOpened={setOpened}
                                           accepting={accepting} setAccepting={setAccepting}
                                           onFriendAdded={onFriendAdded}
                                           buddyName={buddyInfo.username}></AcceptBuddyButton>
                        <RejectBuddyButton setOpened={setOpened}
                                           disabled={accepting}
                                           buddyName={buddyInfo.username}></RejectBuddyButton>
                    </View>
                </View>
        </TouchableOpacity>
    );
}

function AcceptBuddyButton({setOpened, buddyName, accepting, setAccepting, onFriendAdded}) {
    let netContext = useContext(NetworkContext);
    const inFlight = useRef(false);

    const startChatWithNewBuddy = async () => {
        const existingChats = await netContext.getChats();
        const existingChat = existingChats.find(chat => {
            if (chat.members.length === 2) {
                const memberUsernames = chat.members.map(member => member.username);
                return memberUsernames.includes(netContext.username) &&
                    memberUsernames.includes(buddyName);
            }
            return false;
        });
        if (existingChat) {
            console.log("Chat already exists with this buddy:", existingChat.chat_id);
            return existingChat;
        } else {
            let group = {
                name: buddyName + ", " + netContext.username,
                members: [{username: buddyName}]
            };
            let chat = await netContext.createChat(group.name, group.members);
            if (chat !== undefined) {
                await netContext.sendSystemMessage(chat.chat_id,
                    "You're now friends, " + netContext.username + " and " + buddyName + "! Say hi!");
            }
            return chat;
        }
    }

    const acceptBuddyRequestAndStartChat = async () => {
        if (inFlight.current) return;
        inFlight.current = true;
        setAccepting(true);
        let accepted = false;
        try {
            // Achievement or chat failures must not hide a successful acceptance.
            const oldAchievements = await netContext.getAllAchievements().catch(() => null);
            accepted = await netContext.acceptBuddyRequest(buddyName);
            if (!accepted) {
                Alert.alert("Unable to add friend", "Please try accepting the request again.");
                return;
            }
            onFriendAdded();
            setOpened(false);
            await startChatWithNewBuddy();
            if (oldAchievements) {
                const currAchievements = await netContext.getAllAchievements();
                notifyOfNewlyCompletedAchievements(oldAchievements, currAchievements);
            }
        } catch (error) {
            console.warn("Could not finish accepting buddy request", error);
            if (!accepted) {
                Alert.alert("Unable to add friend", "Please try accepting the request again.");
            }
        } finally {
            inFlight.current = false;
            setAccepting(false);
        }
    }

    return (
        <TouchableOpacity
            accessibilityLabel={`Accept friend request from ${buddyName}`}
            accessibilityRole="button"
            disabled={accepting}
            style={{justifyContent: "flex-end", marginHorizontal: 10}}
            onPress={acceptBuddyRequestAndStartChat}>
            <Ionicons name="checkmark" size={30} color="green"/>
        </TouchableOpacity>
    );
}

function RejectBuddyButton({setOpened, buddyName, disabled}) {
    let netContext = useContext(NetworkContext);

    const rejectBuddyRequest = () => {
        netContext.rejectBuddyRequest(buddyName);
        setOpened(false);
    }

    return (
        <TouchableOpacity
            disabled={disabled}
            style={{justifyContent: "flex-end", marginHorizontal: 10}}
            onPress={rejectBuddyRequest}>
            <Ionicons name="close" size={30} color="red"/>
        </TouchableOpacity>
    )
}

const createStyles = (theme) => StyleSheet.create({
    celebrationOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
    },
    celebrationCard: {
        backgroundColor: theme.cardBackground,
        borderRadius: 24,
        padding: 28,
        alignItems: "center",
    },
    heart: {fontSize: 64, lineHeight: 88},
    celebrationText: {color: theme.text, fontSize: 22, fontWeight: "bold", marginTop: 12},
    linearGradient: {
        flex: 1,
        alignItems: "center",
    },
    body: {
        backgroundColor: "transparent",
        width: windowWidth,
        marginTop: 10,
    },
    name: {
        fontSize: 16,
        color: theme.text,
        fontWeight: "bold",
        textAlign: "justify",
        marginLeft: 5
    },
    buddyRequest: {
        backgroundColor: theme.background,
        display: "flex",
        alignContent: "center",
        marginVertical: 10,
        width: '100%',
        justifyContent: 'space-between'
    },
    buddy: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: 'space-between'
    }
});
