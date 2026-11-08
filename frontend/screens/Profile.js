import "react-native-gesture-handler";
import React from 'react';
import {
    StyleSheet,
    SafeAreaView,
    ScrollView,
    View,
    TouchableOpacity,
    Alert,
    Dimensions,
    Modal,
    RefreshControl,
} from "react-native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {Ionicons, MaterialIcons} from "@expo/vector-icons";
import {
    Avatar,
    Text,
    Button,
    Provider as PaperProvider,
    Paragraph,
    Chip,
} from "react-native-paper";
import {LinearGradient} from "expo-linear-gradient";

import {Platform, StatusBar, TextInput} from 'react-native';
import {
    createMaterialTopTabNavigator
} from '@react-navigation/material-top-tabs';
import UserStatisticsScreen from "./UserStatisticsScreen";
import Achievements from "./Achievements";
import ProfilePicture from "../components/ProfilePicture";
import Icon from "react-native-vector-icons/FontAwesome5";

// Must match with the MAX_BIO_LENGTH in backend/users/views.py above set_user_bio function
const MAX_BIO_LENGTH = 150;
// Must match with the MAX_PRONOUNS and MAX_PRONOUN_LENGTH in backend/users/views.py
// above set_user_pronouns function
const MAX_PRONOUNS = 4;
const MAX_PRONOUN_LENGTH = 10;

export default class Profile extends React.Component {
    static contextType = NetworkContext;

    state = {
        interests: "", // The interests currently held by this user
        isPhoneModalVisible: false, // Whether the phone number modal is visible
        isUsernameModalVisible: false, // Whether the username modal is visible
        usernameInput: "", // The username input for the modal
        isDisplayNameModalVisible: false, // Whether the display name modal is visible
        firstNameInput: "", // The first name input for the modal
        lastNameInput: "", // The last name input for the modal
        uploadedImageUri: null, // The URI of the uploaded profile picture
        isEmailModalVisible: false, // Whether the email modal is visible
        emailInput: "", // The email input for the modal
        isBioModalVisible: false, // Whether the bio modal is visible
        pronounsInput: [], // The pronoun tags being edited in the modal
        pronounTagInput: "", // The text box for typing one new pronoun tag
        bioInput: "", // The bio input for the modal
        refreshing: false,
    };

    // Initial get request to the backend that fills out required attributes
    // in state, etc
    componentDidMount() {
        // Check if we're viewing a friend's profile or our own
        const {username} = this.props.route.params || {};

        if (username && username !== this.context.username) {
            // We're viewing a friend's profile
            this.setState({
                isFriendProfile: true,
                loading: true
            });
            this.loadFriendProfile(username);
        } else {
            // We're viewing our own profile
            this.context.getUserMeta();
            this.getUserInterests();
            this.getUserEmail();
        }
    }

    onRefresh = async () => {
        this.setState({refreshing: true});

        try {
            await this.context.getUserMeta();
            await this.getUserInterests();
            await this.getUserEmail();
        } catch (error) {
            console.error("Refresh failed:", error);
        }

        this.setState({refreshing: false});
    };


    loadFriendProfile = async (username) => {
        try {
            let mainUser = await this.context.username;
            let friend = await this.context.fetchBuddyByUsername(mainUser, username);
            console.log("Friend:", friend);
            let profileData = await this.context.fetchUserByUsername(username);

            this.setState({
                friendProfile: profileData,
                isFriend: friend,
                loading: false
            });

            // Optionally fetch friend's interests if  API supports it
            // const interests = await this.context.getUserInterestsByUsername(username);
            // this.setState({ interests: interests });
        } catch (error) {
            console.error("Error loading friend profile:", error);
            this.setState({loading: false});
        }
    };

    handleInputFocus = () => {
        this.setState({showPlaceholder: false}); // Hide the placeholder when input is focused
    };

    handleInputBlur = () => {
        if (this.state.inputNumber === '') {
            this.setState({showPlaceholder: true}); // Show the placeholder again if input is empty
        }
    };

    addPhoneNumber = async () => {
        console.log('Phone number submitted:', this.state.inputNumber); // For debugging

        const {inputNumber} = this.state;
        // Check if input is exactly 10 digits and numeric
        if (!/^\d{10}$/.test(inputNumber)) {
            Alert.alert("Invalid Number", "Please enter a valid 10-digit phone number.");
            return;
        }

        try {
            let response = await this.context.setUserNumber(this.state.inputNumber);
            console.log("Set phone number response:", response);
            this.context.getUserMeta();
        } catch (error) {
            console.error("Error setting phone number:", error);
        }
        this.context.setUserNumber(this.state.inputNumber);
        //If anything needs to be done with the response, in this part of the code, it will be added
        this.context.getUserMeta();
        //console.log(phone_number);
    };

    // Function that retrives the User's interests from the backend
    getUserInterests = async () => {
        const resp = await this.context.getUserInterests();

        if (resp.length == 0) {
            this.setState({
                interests: "",
            });
            return;
        }

        var interests = "You are interested in ";
        for (var i = 0; i < resp.length; i++) {
            interests += resp[i];
        }

        this.setState({
            interests: interests,
        });
    };

    getUserEmail = async () => {
        const resp = await this.context.getUserEmail();
        if (resp) {
            this.setState({
                email: resp,
            });
        } else {
            this.setState({
                email: "Email not connected",
            });
        }
    };

    handleEditPhonePress = () => {
        const current = this.context.userInfo?.phoneNumber ?? "";
        this.setState({
            inputNumber: current === -1 ? "" : String(current),
            isPhoneModalVisible: true,
        });
    };

    handleEditUsernamePress = () => {
        const current = this.context.username ?? "";
        this.setState({
            usernameInput: current,
            isUsernameModalVisible: true,
        });
    };

    saveNewUsername = async () => {
        try {
            const result = await this.context.setUsername(this.state.usernameInput);
            if (result?.error) {
                Alert.alert("Error", result.error);
            } else {
                this.context.getUserMeta();
                this.setState({isUsernameModalVisible: false});
            }
        } catch (e) {
            console.log("Error saving new username:", e);
            Alert.alert("Error", "Something went wrong while updating your username. Please try again later.");
        }
    };

    handleEditDisplayNamePress = () => {
        const meta = this.context.userInfo;
        console.log("INFOOO", meta);
        this.setState({
            isDisplayNameModalVisible: true,
            firstNameInput: meta.firstname || "",
            lastNameInput: meta.lastname || "",
        });
    };

    saveDisplayName = async () => {
        const {firstNameInput, lastNameInput} = this.state;
        if (!firstNameInput || !lastNameInput) {
            Alert.alert("Error", "Both first and last names are required.");
            return;
        }
        try {
            const result = await this.context.setDisplayName(firstNameInput, lastNameInput);
            if (result?.error) {
                Alert.alert("Error", result.error);
            } else {
                this.context.getUserMeta();
                this.setState({isDisplayNameModalVisible: false});
            }
        } catch (e) {
            console.log("Error saving display name:", e);
            Alert.alert("Error", "Something went wrong while updating your display name. Please try again later.");
        }
    };

    handleProfileUpload = async (uri) => {
        try {
            const response = await this.context.uploadProfilePicture(uri);

            if (response?.profile_picture) {
                this.setState({uploadedImageUri: response.profile_picture});
                this.context.getUserMeta();
            } else if (response?.error) {
                Alert.alert("Upload Failed", response.error);
            } else {
                Alert.alert("Upload Failed", "The image might be too large. Please try a smaller image.");
            }

        } catch (error) {
            console.error("Error uploading profile picture:", error);
            Alert.alert("Upload Failed", "Please try a smaller image (under 1MB).");
        }
    };

    handleEditEmailPress = () => {
        const meta = this.context.userInfo;
        const current = this.state.email || "";
        const currentPhone = meta?.phoneNumber ?? "";

        this.setState({
            emailInput: current,
            firstNameInput: meta?.firstname || "",
            lastNameInput: meta?.lastname || "",
            usernameInput: this.context.username || "",
            pronounsInput: meta?.pronouns || [],
            pronounTagInput: "",
            bioInput: meta?.bio || "",
            inputNumber: currentPhone === -1 ? "" : String(currentPhone),
            isEmailModalVisible: true,
        });
    };

    handleEditBioPress = () => {
        const meta = this.context.userInfo;
        this.setState({
            bioInput: meta?.bio || "",
            isBioModalVisible: true,
        });
    };

    addPronoun = () => {
        const tag = this.state.pronounTagInput.trim();
        const {pronounsInput} = this.state;
        if (!tag || pronounsInput.length >= MAX_PRONOUNS) {
            return;
        }
        if (tag.includes("/")) {
            Alert.alert("Error", "Pronouns can't contain '/'. Add each one separately.");
            return;
        }
        if (pronounsInput.some((pronoun) => pronoun.toLowerCase() === tag.toLowerCase())) {
            this.setState({pronounTagInput: ""});
            return;
        }
        this.setState({pronounsInput: [...pronounsInput, tag], pronounTagInput: ""});
    };

    removePronoun = (index) => {
        this.setState((prevState) => ({
            pronounsInput: prevState.pronounsInput.filter((_, i) => i !== index),
        }));
    };

    savePronouns = async () => {
        const result = await this.context.setPronouns(this.state.pronounsInput);
        if (!result) {
            Alert.alert("Error", "Couldn't save your pronouns. Please check your connection and try again.");
        } else if (result.error) {
            Alert.alert("Error", result.error);
        } else {
            this.context.getUserMeta();
        }
    };

    saveBio = async () => {
        const result = await this.context.setBio(this.state.bioInput);
        if (!result) {
            Alert.alert("Error", "Couldn't save your bio. Please check your connection and try again.");
        } else if (result.error) {
            Alert.alert("Error", result.error);
        } else {
            this.context.getUserMeta();
        }
    };

    saveNewEmail = async () => {
        try {
            const result = await this.context.requestEmailChange(this.state.emailInput);
            if (result?.error) {
                Alert.alert("Error", result.error);
            } else {
                Alert.alert("Confirmation Sent", "Please check your new email to confirm the change.");
                this.setState({isEmailModalVisible: false});
            }
        } catch (e) {
            console.error("Error saving new email:", e);
            Alert.alert("Error", "Something went wrong. Try again.");
        }
    };

    handleAddFriendQuest = async (quest) => {
        try {
            const resp = await this.context.addSharedQuest(quest.id);

            if (resp?.error) {
                Alert.alert("Error", resp.error);
            } else {
                Alert.alert("Success", "Quest added to your Received Quests.");
            }
        } catch (error) {
            console.error("Error adding shared quest:", error);
            Alert.alert("Error", "Something went wrong. Please try again.");
        }
    };

    render() {
        const {navigate} = this.props.navigation;
        const {isFriendProfile, friendProfile, loading} = this.state;

        // Check if we're viewing a friend's profile
        if (isFriendProfile) {
            // Show loading indicator while friend data loads
            if (loading) {
                return (
                    <ThemeContext.Consumer>
                        {({currentTheme}) => {
                            const styles = createStyles(currentTheme);
                            return (
                                <SafeAreaView style={[styles.container, {
                                    justifyContent: 'center',
                                    alignItems: 'center'
                                }]}>
                                    <View style={{
                                        flex: 1,
                                        justifyContent: 'center',
                                        alignItems: 'center'
                                    }}>
                                        <Text style={{
                                            fontSize: 18,
                                            marginBottom: 20,
                                            color: currentTheme.text
                                        }}>Loading
                                            profile...</Text>
                                        <Button loading={true}
                                                mode="contained">Loading</Button>
                                    </View>
                                </SafeAreaView>
                            );
                        }}
                    </ThemeContext.Consumer>
                );
            }

            // Friend profile view
            const viewingUsername = this.props.route.params?.username;
            let displayName = friendProfile.firstname.trim()[0] + friendProfile.lastname.trim()[0];
            let initials = displayName.toUpperCase();
            const friendAchievements = friendProfile?.achievements || [];
            const publicQuests = friendProfile?.public_quests || [];
            const questsCompleted = Math.ceil(friendProfile?.xp_carryover / 10);
            const isLocked = friendProfile.is_private && friendProfile.level === undefined;
            const friendStats = [
                {label: "Level", value: friendProfile?.level},
                {label: "XP this month", value: friendProfile?.xp_carryover},
                {label: "Quests Completed", value: questsCompleted},
            ].filter((stat) => stat.value !== undefined && stat.value !== null);
            return (
                <ThemeContext.Consumer>
                    {({currentTheme}) => {
                        const styles = createStyles(currentTheme);
                        return (
                            <View style={{flex: 1}}>
                                <View style={styles.statusBarSpacer}/>
                                <SafeAreaView style={styles.container}>

                                    <ScrollView>
                                        <View style={{
                                            flexDirection: 'row',
                                            marginHorizontal: 20
                                        }}>
                                            <View style={{marginRight: 15}}>
                                                {friendProfile.profile_picture ? (
                                                    <Avatar.Image size={120}
                                                                  source={{uri: friendProfile.profile_picture}}
                                                    />
                                                ) : (
                                                    <Avatar.Text
                                                        size={120}
                                                        label={initials}
                                                        labelStyle={{color: currentTheme.headerTitle }}
                                                        style={{
                                                            backgroundColor: currentTheme.cardBackground,
                                                            borderWidth: 2,
                                                            borderColor: currentTheme.text + "99",
                                                        }}
                                                    />
                                                )}
                                            </View>
                                            <View style={{
                                                flex: 1,
                                                flexDirection: 'column',
                                                justifyContent: 'center'
                                            }}>
                                                <View style={{flexDirection: "row", flexWrap: "wrap", alignItems: "baseline"}}>
                                                    <Text
                                                        style={styles.name}>{friendProfile.firstname} {friendProfile.lastname}</Text>
                                                    {friendProfile.pronouns?.length > 0 ? (
                                                        <Text style={styles.pronouns} accessibilityLabel={`Pronouns: ${friendProfile.pronouns.join(", ")}`}>
                                                            {friendProfile.pronouns.join("/")}
                                                        </Text>
                                                    ) : null}
                                                </View>
                                                <Text
                                                    style={styles.info}>@{friendProfile.username}</Text>
                                                {!isLocked ? (
                                                    <Text
                                                        style={styles.info}>Level {friendProfile.level}</Text>
                                                ) : null}
                                                {friendProfile.bio ? (
                                                    <Text style={[styles.info, { marginTop: 10}]}>
                                                        {friendProfile.bio}
                                                    </Text>
                                                ) : null}                                        
                                            </View>
                                        </View>

                                        <View style={styles.body}>
                                            <View style={styles.bodyContent}>
                                                <View style={{
                                                    flexDirection: 'row',
                                                    marginTop: 20,
                                                    justifyContent: 'center'
                                                }}>
                                                    {this.state.isFriend ? (
                                                        <>
                                                            <Button
                                                                icon={() =>
                                                                    <Ionicons
                                                                        name="chatbubble-outline"
                                                                        size={24}
                                                                        color={currentTheme.background}/>}
                                                                mode="contained"
                                                                style={{
                                                                    marginRight: 10,
                                                                    backgroundColor: currentTheme.headerTitle
                                                                }}
                                                                onPress={() => this.startChatWithFriend(viewingUsername)}
                                                            >
                                                                <Text style={{
                                                                    color: currentTheme.background,
                                                                    fontWeight: "bold",
                                                                    fontSize: 15
                                                                }}>Message</Text>
                                                            </Button>

                                                            <Button
                                                                icon={() =>
                                                                    <Ionicons
                                                                        name="person-remove-outline"
                                                                        size={24}
                                                                        color="crimson"/>}
                                                                mode="outlined"
                                                                style={{borderColor: 'crimson'}}
                                                                textColor="#f44336"
                                                                onPress={() => this.confirmUnfriend(viewingUsername)}
                                                            >
                                                                <Text style={{
                                                                    color: "crimson",
                                                                    fontWeight: "bold",
                                                                    fontSize: 15
                                                                }}>Unfriend</Text>
                                                            </Button>
                                                        </>
                                                    ) : (
                                                        <Button
                                                            icon={() =>
                                                                <Ionicons
                                                                    name="person-add-outline"
                                                                    size={24}
                                                                    color={currentTheme.background}/>}
                                                            mode="contained"
                                                            style={{
                                                                backgroundColor: currentTheme.headerTitle,
                                                                width: 200
                                                            }}
                                                            onPress={() => {
                                                                this.setState({buddy: viewingUsername}, () => {
                                                                    const {buddy} = this.state;
                                                                    if (!buddy || buddy === "") {
                                                                        Alert.alert("Error", "No user specified.");
                                                                        return;
                                                                    }
                                                                    this.context.sendBuddyRequest(buddy);
                                                                });
                                                            }}
                                                        >
                                                            <Text style={{
                                                                color: currentTheme.background,
                                                                fontWeight: "bold",
                                                                fontSize: 15
                                                            }}>Send Friend
                                                                Request</Text>
                                                        </Button>
                                                    )}
                                                </View>

                                                {!isLocked && friendStats.length > 0 && (
                                                    <View style={styles.sectionCard}>
                                                        <Text style={styles.sectionTitle}>Stats</Text>
                                                        <View style={styles.statGrid}>
                                                            {friendStats.map((stat) => (
                                                                <View key={stat.label} style={styles.statCard}>
                                                                    <Text style={styles.statLabel}>{stat.label}</Text>
                                                                    <Text style={styles.statValue}>{stat.value}</Text>
                                                                </View>
                                                            ))}
                                                        </View>
                                                    </View>
                                                )}

                                                {isLocked ? (
                                                    <View style={[styles.sectionCard, {alignItems: "center"}]}>
                                                        <Ionicons name="lock-closed-outline" size={32}
                                                                  color={currentTheme.text}/>
                                                        <Text style={styles.sectionTitle}>This profile is private</Text>
                                                        <Text style={styles.mutedText}>
                                                            Add {friendProfile.firstname} as a friend to see their level, stats and achievements.
                                                        </Text>
                                                    </View>
                                                ) : (
                                                <View style={styles.sectionCard}>
                                                    <Text style={styles.sectionTitle}>Achievements</Text>
                                                    {friendAchievements.length > 0 ? (
                                                        friendAchievements.map((achievement, index) => (
                                                            <View key={achievement.id || achievement.title || achievement.name || index}
                                                                  style={styles.achievementRow}>
                                                                <View style={{flex: 1}}>
                                                                    <Text style={styles.achievementTitle}>
                                                                        {achievement.title || achievement.name || "Achievement"}
                                                                    </Text>
                                                                    {achievement.description ? (
                                                                        <Text style={styles.achievementSubtitle}>
                                                                            {achievement.description}
                                                                        </Text>
                                                                    ) : null}
                                                                </View>
                                                                {achievement.progress !== undefined && achievement.threshold !== undefined && (
                                                                    <Text style={styles.achievementProgress}>
                                                                        {achievement.progress}/{achievement.threshold}
                                                                    </Text>
                                                                )}
                                                            </View>
                                                        ))
                                                    ) : (
                                                        <Text style={styles.mutedText}>
                                                            This user has not earned any achievements yet.
                                                        </Text>
                                                    )}
                                                </View>
                                                )}

                                                {publicQuests && publicQuests.length > 0 ? (
                                                    <View style={styles.sectionCard}>
                                                        <Text style={styles.sectionTitle}>Public Quests</Text>
                                                        {publicQuests.map((quest, index) => (
                                                            <View key={index}
                                                                  style={styles.questItem}>
                                                                <View style={{
                                                                    flexDirection: "row",
                                                                    justifyContent: "space-between",
                                                                    alignItems: "center"
                                                                }}>
                                                                    <Text
                                                                        style={styles.questTitle}>{quest.name}</Text>
                                                                    <Text
                                                                        style={styles.questDifficulty}>{quest.difficulty} ?~.</Text>
                                                                </View>

                                                                <View
                                                                    style={{flexDirection: "row"}}>
                                                                    <Paragraph
                                                                        style={styles.questFields}>Estimated
                                                                        Time: </Paragraph>
                                                                    <Paragraph
                                                                        style={styles.questDetails}>{quest.estimated_time} Minutes </Paragraph>
                                                                </View>

                                                                <Paragraph
                                                                    style={styles.questFields}>Instructions:</Paragraph>
                                                                <Paragraph
                                                                    style={{
                                                                        ...styles.questDetails,
                                                                        marginBottom: 10
                                                                    }}>{quest.instructions}</Paragraph>

                                                                {quest.survey_question && (
                                                                    <View
                                                                        style={{flexDirection: "row"}}>
                                                                        <Text
                                                                            style={styles.questFields}>Survey: </Text>
                                                                        <Text
                                                                            style={styles.questDetails}>{quest.survey_question}</Text>
                                                                    </View>
                                                                )}

                                                                <Button
                                                                    style={styles.receivedQuestsButton}
                                                                    mode="outlined"
                                                                    onPress={() => this.handleAddFriendQuest(quest)}
                                                                >
                                                                    Add to
                                                                    Received
                                                                    Quests
                                                                </Button>

                                                            </View>
                                                        ))}
                                                    </View>
                                                ) : !isLocked ? (
                                                    <View style={styles.sectionCard}>
                                                        <Text style={styles.sectionTitle}>Public Quests</Text>
                                                        <Text style={styles.mutedText}>
                                                            This user hasn't shared any public quests yet.
                                                        </Text>
                                                    </View>
                                                ) : null}

                                            </View>
                                        </View>
                                    </ScrollView>
                                </SafeAreaView>
                            </View>
                        );
                    }}
                </ThemeContext.Consumer>
            );
        }

        // Original profile view for current user
        const user = this.context.userInfo;
        const user_name = this.context.username;

        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => {
                    return (
                        <PaperProvider>
                            <View style={{flex: 1}}>
                                <View style={{flex: 1, height: 500}}>
                                    <ProfileTabs
                                        user={user}
                                        username={user_name}
                                        interests={this.state.interests}
                                        inputNumber={this.state.inputNumber}
                                        email={this.state.email}
                                        pronouns={this.context.userInfo?.pronouns || []}
                                        bio={this.context.userInfo?.bio || ""}
                                        onImagePicked={this.handleProfileUpload}
                                        uploadedImageUri={this.state.uploadedImageUri}
                                        onEditPhonePress={this.handleEditPhonePress}
                                        onEditUsernamePress={this.handleEditUsernamePress}
                                        onEditDisplayNamePress={this.handleEditDisplayNamePress}
                                        onEditEmailPress={this.handleEditEmailPress}
                                        onEditBioPress={this.handleEditBioPress}
                                        onChangeInput={(text) => this.setState({inputNumber: text})}
                                        onSubmitInput={this.addPhoneNumber}
                                        isAdmin={this.context.isAdmin}
                                        navigate={navigate}
                                        refreshing={this.state.refreshing}
                                        onRefresh={this.onRefresh}
                                        currentTheme={currentTheme}
                                    />
                                </View>
                                {this.renderEditModal(currentTheme)}
                            </View>
                        </PaperProvider>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }

    renderEditModal = (theme) => (
        <Modal
            animationType="none"
            transparent={true}
            visible={this.state.isEmailModalVisible}
            onRequestClose={() => this.setState({isEmailModalVisible: false})}
        >
            <View style={createStyles(theme).modalOverlay}>
                <View style={createStyles(theme).modalContent}>
                    <Text style={createStyles(theme).modalTitle}>Edit</Text>
                    <Text style={createStyles(theme).modalSubtitle}>Edit Display
                        Name</Text>
                    <TextInput
                        textColor={theme.text}
                        selectionColor={theme.headerTitle}
                        underlineColor={"transparent"}
                        value={this.state.firstNameInput}
                        onChangeText={(text) => this.setState({firstNameInput: text})}
                        placeholder="First Name"
                        placeholderTextColor={theme.text + "99"}
                        style={createStyles(theme).modalInput}
                    />
                    <TextInput
                        value={this.state.lastNameInput}
                        onChangeText={(text) => this.setState({lastNameInput: text})}
                        selectionColor={theme.headerTitle}
                        placeholder="Last Name"
                        placeholderTextColor={theme.text + "99"}
                        style={createStyles(theme).modalInput}
                        textColor={theme.text}
                    />
                    <Text style={createStyles(theme).modalSubtitle}>Edit
                        Username</Text>
                    <TextInput
                        value={this.state.usernameInput}
                        onChangeText={(text) => this.setState({usernameInput: text})}
                        selectionColor={theme.headerTitle}
                        placeholder="Enter new username"
                        placeholderTextColor={theme.text + "99"}
                        autoCapitalize="none"
                        style={createStyles(theme).modalInput}
                        textColor={theme.text}
                    />
                    <Text style={createStyles(theme).modalSubtitle}>Edit
                        Pronouns</Text>
                    <View style={{flexDirection: "row", flexWrap: "wrap"}}>
                        {this.state.pronounsInput.map((pronoun, index) => (
                            <Chip
                                key={pronoun}
                                onClose={() => this.removePronoun(index)}
                                closeIconAccessibilityLabel={`Remove ${pronoun}`}
                                style={{marginRight: 6, marginBottom: 6}}
                            >
                                {pronoun}
                            </Chip>
                        ))}
                    </View>
                    <View style={{flexDirection: "row", alignItems: "center", marginBottom: 4}}>
                        <TextInput
                            value={this.state.pronounTagInput}
                            onChangeText={(text) => this.setState({pronounTagInput: text})}
                            onSubmitEditing={this.addPronoun}
                            blurOnSubmit={false}
                            returnKeyType="done"
                            selectionColor={theme.headerTitle}
                            placeholder={this.state.pronounsInput.length >= MAX_PRONOUNS
                                ? "Max 4 pronouns"
                                : "Add a pronoun, e.g. they"}
                            placeholderTextColor={theme.text + "99"}
                            autoCapitalize="none"
                            maxLength={MAX_PRONOUN_LENGTH}
                            editable={this.state.pronounsInput.length < MAX_PRONOUNS}
                            accessibilityLabel="New pronoun"
                            style={[createStyles(theme).modalInput, {flex: 1, marginBottom: 0}]}
                        />
                        <TouchableOpacity
                            onPress={this.addPronoun}
                            disabled={this.state.pronounsInput.length >= MAX_PRONOUNS}
                            accessibilityLabel="Add pronoun"
                            style={{marginLeft: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8,
                                backgroundColor: theme.headerTitle}}
                        >
                            <Text style={{color: theme.background}}>Add</Text>
                        </TouchableOpacity>
                    </View>
                    <Text style={{color: theme.text, alignSelf: "flex-end", marginBottom: 12}}>
                        {this.state.pronounsInput.length}/{MAX_PRONOUNS}
                    </Text>
                    <Text style={createStyles(theme).modalSubtitle}>Edit
                        Bio</Text>
                    <TextInput
                        value={this.state.bioInput}
                        onChangeText={(text) => this.setState({bioInput: text})}
                        selectionColor={theme.headerTitle}
                        placeholder="Add a bio..."
                        placeholderTextColor={theme.text + "99"}
                        style={createStyles(theme).modalBioInput}
                        textColor={theme.text}
                        multiline={true}
                        numberOfLines={4}
                        maxLength={MAX_BIO_LENGTH}
                        accessibilityLabel="Bio"
                    />
                    <Text style={{color: theme.text, alignSelf: "flex-end", marginTop: 4}}>
                        {this.state.bioInput.length}/{MAX_BIO_LENGTH}
                    </Text>
                    <Text style={createStyles(theme).modalSubtitle}>Edit Phone
                        Number</Text>
                    <TextInput
                        keyboardType="numeric"
                        value={this.state.inputNumber}
                        onChangeText={(text) => this.setState({inputNumber: text})}
                        selectionColor={theme.headerTitle}
                        placeholder="Enter 10-digit phone number"
                        placeholderTextColor={theme.text + "99"}
                        maxLength={10}
                        style={createStyles(theme).modalInput}
                        textColor={theme.text}
                    />
                    <Text style={createStyles(theme).modalSubtitle}>Change
                        Email</Text>
                    <TextInput
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={this.state.emailInput}
                        onChangeText={(text) => this.setState({emailInput: text})}
                        selectionColor={theme.headerTitle}
                        placeholder="Enter new email"
                        placeholderTextColor={theme.text + "99"}
                        style={createStyles(theme).modalInput}
                        textColor={theme.text}
                    />
                    <View style={createStyles(theme).modalButtons}>
                        <TouchableOpacity
                            style={[createStyles(theme).modalButton, {backgroundColor: theme.cardBackground}]}
                            onPress={() => this.setState({isEmailModalVisible: false})}
                        >
                            <Text style={{color: theme.text}}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[createStyles(theme).modalButton, {backgroundColor: theme.headerTitle}]}
                            onPress={() => {
                                const meta = this.context.userInfo;
                                const currentEmail = this.state.email || "";
                                const currentPhone = meta?.phoneNumber ?? "";
                                const currentPhoneStr = currentPhone === -1 ? "" : String(currentPhone);
                                if (this.state.emailInput !== currentEmail) {
                                    this.saveNewEmail();
                                }
                                if (this.state.firstNameInput !== meta?.firstname ||
                                    this.state.lastNameInput !== meta?.lastname) {
                                    this.saveDisplayName();
                                }
                                if (this.state.usernameInput !== this.context.username) {
                                    this.saveNewUsername();
                                }
                                if (JSON.stringify(this.state.pronounsInput) !== JSON.stringify(meta?.pronouns || [])) {
                                    this.savePronouns();
                                }
                                if (this.state.bioInput !== (meta?.bio || "")) {
                                    this.saveBio();
                                }
                                if (this.state.inputNumber !== currentPhoneStr) {
                                    this.addPhoneNumber();
                                }
                                this.setState({isEmailModalVisible: false});
                            }}
                        >
                            <Text style={{color: theme.background}}>Save</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );


    startChatWithFriend = async (friendUsername) => {
        // Directs to the user's existing chat with the friend if it exists
        // Creates a new chat otherwise
        try {
            let usedChatId;

            if (!this.context.chats || this.context.chats.length === 0) {
                await this.context.getChats();
            }

            const existingChat = this.context.chats.find(chat =>
                chat.members.length === 2 &&
                chat.members.some(member => member.username === friendUsername)
            );

            if (existingChat) {
                usedChatId = existingChat.chat_id;
            } else {
                const groupName = [friendUsername, this.context.username].sort().join(", ");
                const members = [{username: friendUsername}];
                const chat = await this.context.createChat(groupName, members);

                if (!chat || !chat.chat_id) {
                    throw new Error("Failed to create chat");
                }

                await this.context.sendSystemMessage(
                    chat.chat_id,
                    `You're now friends, ${this.context.username} and ${friendUsername}! Say hi!`
                );

                usedChatId = chat.chat_id;
            }

            this.props.navigation.navigate("Chat", {
                chat_id: usedChatId,
                name: friendUsername,
            });

        } catch (error) {
            console.error("Error starting chat with friend:", error);
        }
    };

    confirmUnfriend = (friendUsername) => {
        Alert.alert(
            "Unfriend",
            `Are you sure you want to remove ${friendUsername} from your friends?`,
            [
                {text: "Cancel", style: "cancel"},
                {
                    text: "Unfriend",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await this.context.removeBuddy(friendUsername);
                            this.props.navigation.goBack();
                        } catch (error) {
                            console.error("Error unfriending:", error);
                            Alert.alert("Error", "Failed to unfriend. Please try again.");
                        }
                    }
                }
            ]
        );
    };
};

const Tab = createMaterialTopTabNavigator();

function ProfileTabs(props) {
    return (
        <ThemeContext.Consumer>
            {({currentTheme}) => {
                const styles = createStyles(currentTheme);
                return (
                    <SafeAreaView style={{
                        flex: 1,
                        backgroundColor: currentTheme.background
                    }}>
                        <ScrollView contentContainerStyle={{flexGrow: 1}}
                                    style={{backgroundColor: currentTheme.background}}>
                            <View
                                style={[styles.container, {backgroundColor: currentTheme.background}]}>
                                <Overview
                                    backgroundColor={currentTheme.background}
                                    user={props.user}
                                    username={props.username}
                                    interests={props.interests}
                                    inputNumber={props.inputNumber}
                                    onEditPhonePress={props.onEditPhonePress}
                                    onEditUsernamePress={props.onEditUsernamePress}
                                    onEditDisplayNamePress={props.onEditDisplayNamePress}
                                    onImagePicked={props.onImagePicked}
                                    uploadedImageUri={props.uploadedImageUri}
                                    email={props.email}
                                    pronouns={props.pronouns}
                                    bio={props.bio}
                                    onEditEmailPress={props.onEditEmailPress}
                                    onEditBioPress={props.onEditBioPress}
                                    onChangeInput={props.onChangeInput}
                                    onSubmitInput={props.onSubmitInput}
                                    isAdmin={props.isAdmin}
                                    navigate={props.navigate}
                                    refreshing={props.refreshing}
                                    onRefresh={props.onRefresh}
                                    currentTheme={currentTheme}
                                />
                            </View>
                            {/* Reduced margin between Overview and tab bar */}
                            <View style={{flex: 1}}>
                                <Tab.Navigator
                                    lazy={true}
                                    screenOptions={{
                                        tabBarScrollEnabled: true,
                                        tabBarItemStyle: {
                                            width: "auto",
                                            alignItems: "flex-start",
                                            paddingBottom: 12,
                                        },
                                        tabBarIndicatorStyle: {
                                            backgroundColor: currentTheme.headerTitle,
                                            height: 2,
                                        },
                                        tabBarStyle: {
                                            backgroundColor: currentTheme.background,
                                            elevation: 0,
                                            shadowOpacity: 0,
                                            maxHeight: 40,
                                            borderBottomWidth: 1,
                                            borderBottomColor: currentTheme.tabBarBorder,
                                        },
                                        tabBarActiveTintColor: currentTheme.headerTitle,
                                        tabBarInactiveTintColor: currentTheme.text,
                                        tabBarLabelStyle: {
                                            fontWeight: "600",
                                            textTransform: "uppercase",
                                        },
                                        headerShown: false,
                                    }}
                                    initialLayout={{width: Dimensions.get("window").width}}
                                >
                                    <Tab.Screen name="Achievements"
                                                component={Achievements}/>
                                    <Tab.Screen name="Statistics"
                                                component={UserStatisticsScreen}/>
                                </Tab.Navigator>
                            </View>
                        </ScrollView>
                    </SafeAreaView>
                );
            }}
        </ThemeContext.Consumer>
    );
}

function Overview({
                      user,
                      username,
                      interests,
                      isAdmin,
                      navigate,
                      email,
                      pronouns,
                      bio,
                      onImagePicked,
                      uploadedImageUri,
                      onEditEmailPress,
                      onEditBioPress,
                      refreshing,
                      onRefresh,
                      currentTheme
                  }) {
    const xp_progress = user.levelXpRequirement === 0 ? 0 : user.xpCarryover / user.levelXpRequirement;
    console.log("image uri:", uploadedImageUri);

    const styles = createStyles(currentTheme);

    return (
        <View style={{flex: 1, backgroundColor: currentTheme.background}}>
            <View
                style={{flex: 1, backgroundColor: currentTheme.background}}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                    />
                }
            >
                {/* Top Section with Avatar and User Info */}
                <View style={styles.topSection}>
                    {/* Avatar */}
                    <ProfilePicture style={styles.avatar}
                                    firstName={user.firstname}
                                    lastName={user.lastname}
                                    imageUri={uploadedImageUri || user.profile_picture}
                                    onImagePicked={onImagePicked}
                                    size={60} // Smaller avatar
                                    showUpload={true}
                    />

                    {/* Name and Username */}
                    <View style={styles.textContainer}>
                        <View style={{
                            flexDirection: "row",
                            alignItems: "center",
                            marginTop: 30
                        }}>
                            <View style={{flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", flexShrink: 1}}>
                                <Text
                                    style={styles.name}>{user.firstname} {user.lastname}</Text>
                                {pronouns?.length > 0 ? (
                                    <Text style={styles.pronouns} accessibilityLabel={`Pronouns: ${pronouns.join(", ")}`}>
                                        {pronouns.join("/")}
                                    </Text>
                                ) : null}
                            </View>
                            <TouchableOpacity onPress={onEditEmailPress}
                                              style={styles.edit}>
                                <MaterialIcons name="edit" size={18}
                                               color={currentTheme.text}
                                               style={{marginLeft: 6}}/>
                            </TouchableOpacity>
                        </View>

                        <View style={{
                            flexDirection: "row",
                            alignItems: "center"
                        }}>
                            <Text style={styles.username}>@{username}</Text>
                        </View>
                        {user.phoneNumber && user.phoneNumber !== -1 &&
                            <View style={{
                                flexDirection: "row",
                                alignItems: "center",
                                marginVertical: 5
                            }}>
                                <Text style={styles.info}>
                                    {user.phoneNumber && user.phoneNumber !== -1
                                        ? `${user.phoneNumber}`
                                        : "Phone number not connected"}
                                </Text>
                            </View>
                        }

                        <View style={{
                            flexDirection: "row",
                            alignItems: "center",
                            marginVertical: 5
                        }}>
                            <Text style={styles.info}>{email}</Text>
                        </View>
                    </View>
                </View>
                {bio &&
                    <View style={{
                        alignItems: "flex-start",
                        marginTop: 10,
                        marginHorizontal: 20,
                        marginBottom: 10
                    }}>
                        <Text style={[styles.info, {flex: 1, marginRight: 8}]}>
                            {bio || ""}
                        </Text>
                    </View>
                }
                <View style={styles.progressBarContainer}>
                    <View style={styles.progressBarBackground}>
                        <Icon name="flag-checkered" size={22}
                              color={currentTheme.inactiveTint}
                              style={{
                                  position: 'absolute',
                                  right: 10,
                                  top: 8
                              }}/>
                    </View>
                    <LinearGradient testID="progress-bar"
                                    colors={[currentTheme.filledProgressBar1, currentTheme.filledProgressBar2]}
                                    start={[0, 1]} end={[1, 0]} style={{
                        ...styles.progressBar,
                        width: `${xp_progress * 100}%`,
                    }}>
                        <Icon name="hiking" size={22} color="white" style={{
                            position: 'absolute',
                            right: 15,
                            top: 7
                        }}/>
                    </LinearGradient>
                </View>
                <View style={{flexDirection: "row", marginHorizontal: 25, marginTop: 5, justifyContent: "space-between"}}>
                    <Text style={styles.lvlText}>LVL {user.level}</Text>
                    <Text style={styles.xpText}>
                        XP: {user.xpCarryover}/{user.levelXpRequirement}
                    </Text>
                </View>
            </View>
        </View>
    );
}

const createStyles = (theme) => StyleSheet.create({
    button1: {
        marginTop: 20,
        width: 200,
    },
    button2: {
        marginTop: 20,
        width: 200,
    },
    buttonText1: {
        color: "white",
    },
    buttonText2: {
        color: "white",
        alignItems: "center",
        justifyContent: "center",
    },
    container: {
        backgroundColor: theme.background,
    },
    header: {
        flex: 1,
    },
    body: {
        flex: 1,
    },
    bodyContent: {
        paddingHorizontal: 20,
        marginBottom: 15,
    },
    name: {
        fontSize: 25, // Smaller font
        color: theme.headerTitle,
        fontWeight: "bold",
    },
    pronouns: {
        fontSize: 13,
        color: theme.text,
        opacity: 0.7,
        marginLeft: 6,
    },
    username: {
        fontSize: 14, // Smaller font
        color: theme.text,
        marginTop: 2,
    },
    info: {
        fontSize: 14, // Smaller font
        color: theme.text,
    },
    bioTitle: {
        fontSize: 18,
        fontWeight: "bold",
        color: theme.headerTitle,
    },
    phoneInput: {
        marginTop: 20,
        width: 200,
        paddingHorizontal: 5,
        fontSize: 16,
        borderRadius: 5,
        color: '#FFFFFF',
        textAlign: "center",
        backgroundColor: '#6200ee'
    },
    edit: {
        marginLeft: 8,
        color: theme.text,
    },
    description1: {
        fontSize: 14,
        color: theme.text,
        textAlign: "center",
        marginTop: 10,
    },
    description2: {
        fontSize: 14,
        color: "#696969",
        textAlign: "center",
    },
    buttonContainer: {
        marginTop: 8,
        height: 45,
        width: "48%",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 20,
        borderRadius: 30,
        textAlign: "center",
        backgroundColor: "#22AAAA",
    },
    xpContainer: {
        alignItems: 'flex-end',
    },
    xpProgressBar: {
        borderRadius: 8,
        marginVertical: 5,
        color: theme.filledProgressBar2,
    },
    lvlText: {
        alignSelf: "center",
        fontSize: 16,
        fontWeight: "bold",
        color: theme.headerTitle,
    },
    xpText: {
        alignSelf: "center",
        fontSize: 12,
        color: theme.filledProgressBar2,
        marginBottom: 3
    },
    headerWithBack: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    backButtonSafe: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'white',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    statusBarSpacer: {
        height: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    questsSection: {
        marginTop: 20,
        paddingHorizontal: 10,
    },
    sectionCard: {
        marginTop: 20,
        padding: 16,
        backgroundColor: theme.cardBackground,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: theme.tabBarBorder,
    },
    statGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        marginTop: 8,
        gap: 12,
    },
    statCard: {
        minWidth: "45%",
        padding: 10,
        borderRadius: 10,
        backgroundColor: theme.progressCardBackground,
    },
    statLabel: {
        fontSize: 13,
        color: theme.text,
    },
    statValue: {
        marginTop: 4,
        fontSize: 18,
        fontWeight: "700",
        color: theme.headerTitle,
    },
    achievementRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.tabBarBorder,
    },
    achievementTitle: {
        fontSize: 16,
        fontWeight: "600",
        color: theme.text,
    },
    achievementSubtitle: {
        marginTop: 2,
        fontSize: 13,
        color: theme.inactiveTint,
    },
    achievementProgress: {
        marginLeft: 12,
        fontWeight: "700",
        color: theme.headerTitle,
    },
    mutedText: {
        color: theme.inactiveTint,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: theme.headerTitle,
        marginBottom: 10,
    },
    questItem: {
        backgroundColor: "#edf7f5",
        padding: 20,
        marginBottom: 15,
        borderRadius: 10,
        elevation: 4,
        minWidth: "90%",
        alignSelf: "center",
    },
    questTitle: {
        fontSize: 20,
        fontWeight: "bold",
        color: "#561d70",
        marginBottom: 5,
    },
    questDifficulty: {
        fontSize: 17,
        fontWeight: "bold",
        marginLeft: 0,
    },
    questFields: {
        fontSize: 17,
        color: "black",
        marginBottom: 5,
        fontWeight: "bold",
    },
    questDetails: {
        fontSize: 16,
        marginBottom: 3,
    },
    questSurvey: {
        fontSize: 12,
        color: "#999",
        fontStyle: "italic",
    },
    receivedQuestsButton: {
        marginTop: 20,
        paddingHorizontal: 10,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        justifyContent: "center",
        alignItems: "center",
    },
    modalContent: {
        width: "80%",
        backgroundColor: theme.progressCardBackground,
        borderRadius: 20,
        padding: 20,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 10,
        color: theme.headerTitle,
    },
    modalInput: {
        borderRadius: 8,
        paddingVertical: 4,
        paddingHorizontal: 8,
        marginBottom: 20,
        height: 35,
        backgroundColor: theme.cardBackground,
        color: theme.text,
    },
    modalBioInput: {
        borderRadius: 8,
        paddingVertical: 8,
        paddingHorizontal: 8,
        marginBottom: 20,
        minHeight: 80,
        backgroundColor: theme.cardBackground,
        color: theme.text,
        textAlignVertical: "top",
    },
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
        backgroundColor: theme.cardBackground,
    },
    topSection: {
        flexDirection: "row",
        paddingHorizontal: 10,
        alignItems: 'flex-start',
    },
    textContainer: {
        flex: 1,
        marginLeft: 15,
        justifyContent: 'center',
    },
    progressBarContainer: {
        height: 40,
        alignSelf: "auto",
        marginTop: 2,
        marginHorizontal: 10,
        position: 'relative'
    },
    progressBarBackground: {
        height: '100%',
        width: '100%',
        backgroundColor: theme.unfilledProgressBar,
        borderRadius: 100,
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 1
    },
    progressBar: {
        height: '100%',
        minWidth: 45,
        backgroundColor: 'red',
        borderRadius: 100,
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 10
    },
    modalSubtitle: {
        fontSize: 16,
        fontWeight: "bold",
        marginBottom: 10,
        color: theme.text,
    }
});

