import "react-native-gesture-handler";
import React, {useContext} from "react";
import {Ionicons} from "@expo/vector-icons";
import {
    StyleSheet,
    SafeAreaView,
    ScrollView,
    View,
    TouchableOpacity,
    RefreshControl,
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

    const fetchBuddyRequests = async () => {
        let buddies = await netContext.fetchBuddyRequest();
        let b_requests = [];
        for (let i = 0; i < buddies.length; i++) {
            const buddyInfo = await netContext.fetchUserByUsername(buddies[i]);
            b_requests.push(<BuddyRequest key={i} buddyInfo={buddyInfo}/>);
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
        </SafeAreaView>
    );
}

function BuddyRequest({buddyInfo}) {
    const {currentTheme} = useContext(ThemeContext);
    const navigation = useNavigation();
    // A flag denoting whether this BuddyRequest has been accepted/rejected.
    // True => user has not yet interacted with this BuddyRequest
    // False => This BuddyRequest has been accepted/rejected
    let [opened, setOpened] = useState(true);
    let displayName = buddyInfo.firstname + " " + buddyInfo.lastname;
    let name = displayName.split(' ').filter(word => word.trim() !== '');
    const initials = name.length >= 2 ? (name[0][0] + name[1][0]).toUpperCase() : name[0][0].toUpperCase();
    if (!opened) {
        return;
    }
    const styles = createStyles(currentTheme);
    return (
            <TouchableOpacity testID={buddyInfo.username} style={styles.buddyRequest} onPress={() => navigation.navigate("Profile", {username: buddyInfo.username})}>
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
                                           buddyName={buddyInfo.username}></AcceptBuddyButton>
                        <RejectBuddyButton setOpened={setOpened}
                                           buddyName={buddyInfo.username}></RejectBuddyButton>
                    </View>
                </View>
        </TouchableOpacity>
    );
}

function AcceptBuddyButton({setOpened, buddyName}) {
    let navigation = useNavigation();
    let netContext = useContext(NetworkContext);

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
        // Adding a friend may trigger an Achievement, so check for any new achievements
        const oldAchievements = await netContext.getAllAchievements();
        await netContext.acceptBuddyRequest(buddyName);
        await startChatWithNewBuddy();
        setOpened(false);
        const currAchievements = await netContext.getAllAchievements();
        notifyOfNewlyCompletedAchievements(oldAchievements, currAchievements);
    }

    return (
        <TouchableOpacity
            style={{justifyContent: "flex-end", marginHorizontal: 10}}
            onPress={acceptBuddyRequestAndStartChat}>
            <Ionicons name="checkmark" size={30} color="green"/>
        </TouchableOpacity>
    );
}

function RejectBuddyButton({setOpened, buddyName}) {
    let netContext = useContext(NetworkContext);

    const rejectBuddyRequest = () => {
        netContext.rejectBuddyRequest(buddyName);
        setOpened(false);
    }

    return (
        <TouchableOpacity
            style={{justifyContent: "flex-end", marginHorizontal: 10}}
            onPress={rejectBuddyRequest}>
            <Ionicons name="close" size={30} color="red"/>
        </TouchableOpacity>
    )
}

const createStyles = (theme) => StyleSheet.create({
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