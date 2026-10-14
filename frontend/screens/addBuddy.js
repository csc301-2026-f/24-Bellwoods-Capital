import React from "react";
import {
    Animated,
    View,
    StyleSheet,
    Alert,
    TouchableOpacity,
    FlatList,
    Linking,
} from "react-native";
import * as Contacts from 'expo-contacts';
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {Button} from "react-native-paper";
import {
    TextInput,
    Text
} from 'react-native';
import ScreenWrapper from "../components/ScreenWrapper";
import {AntDesign, Ionicons} from "@expo/vector-icons";

export default class AddBuddy extends React.Component {
    static contextType = NetworkContext;
    // state to keep track of email and password data

    state = {
        buddy: "",
    };

    constructor(props) {
        super(props);
        this.state = {
            buddy: "",
            matchingUsers: [],
            inputText: "",
            dropdownAnim: new Animated.Value(0),
            contacts: [],
            linkedContacts: [],
            unlinkedContacts: [],
            filteredLinkedContacts: [],
            filteredUnlinkedContacts: [],
            isVisible: false,
            showUnlinkedDropdown: false,
            selectedUnlinkedContact: null,
        };
    }

    componentDidMount() {
        this.loadContacts();
    }

    componentDidUpdate(prevProps, prevState) {
        if (prevState.matchingUsers.length === 0 && this.state.matchingUsers.length > 0) {
            // Show dropdown
            Animated.timing(this.state.dropdownAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        } else if (prevState.matchingUsers.length > 0 && this.state.matchingUsers.length === 0) {
            // Hide dropdown
            Animated.timing(this.state.dropdownAnim, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
            }).start();
        }
    }

    onChangeText = async (key, value) => {
        this.setState({[key]: value});
        this.state.inputText = value;
        this.filterContacts(value);

        if (value !== "") {
            try {
                const matchingUsers = await this.context.updateSuggestedUsers(value);
                const limitedUsers = matchingUsers.slice(0, 5); //Top 5 users are shown

                const usersWithRealNames = await Promise.all(limitedUsers.map(async (user) => {
                    const realName = await this.context.getRealName(user);
                    //console.log("REAL NAME:", realName);
                    return `${user} (${realName})`;
                }));

                this.setState({
                    matchingUsers: usersWithRealNames
                });
            } catch (error) {
                console.error("Error fetching matching users:", error);
            }
        } else {
            this.setState({
                matchingUsers: [],
                filteredLinkedContacts: this.state.linkedContacts,
                filteredUnlinkedContacts: this.state.unlinkedContacts,
            });
        }
    };

    filterContacts = (query) => {
        const lowercasedQuery = query.toLowerCase();

        const filteredLinkedContacts = this.state.linkedContacts.filter(contact =>
            contact.name.toLowerCase().includes(lowercasedQuery) ||
            contact.phoneNumber.includes(lowercasedQuery) ||
            contact.username.toLowerCase().includes(lowercasedQuery)
        );

        const filteredUnlinkedContacts = this.state.unlinkedContacts.filter(contact =>
            contact.name.toLowerCase().includes(lowercasedQuery) ||
            contact.phoneNumber.includes(lowercasedQuery)
        );

        this.setState({filteredLinkedContacts, filteredUnlinkedContacts});
    };

    handleUserSelection = (user) => {
        const username = user.split(' ')[0];
        console.log("USERNAME:" + username);
        this.props.navigation.navigate("Profile", { username: username })
        this.setState({
            buddy: username,
            matchingUsers: [],
        });
    };

    // Check the input before sending data to the server
    checkInput = () => {
        // i.e. check if the email (unless using login) is valid etc
        const {buddy} = this.state;
        if (this.state.buddy === "") {
            this.displayEmptyFieldsAlert();
            return;
        }
        this.context.sendBuddyRequest(buddy);
    };

    displayEmptyFieldsAlert = () => {
        Alert.alert(
            "Empty input",
            "Please make sure to fill all required fields.",
            [
                {
                    text: "Close",
                    style: "cancel",
                },
            ]
        );
    };

    handleRandomRequest = async () => {
        this.context.sendRandomNonBuddyRequest()
    }

    loadContacts = async () => {
        try {
            const {status} = await Contacts.requestPermissionsAsync();
            if (status === "granted") {
                const {data} = await Contacts.getContactsAsync({
                    fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
                });
                const allContacts = data.filter(
                    (contact) => contact.phoneNumbers && contact.phoneNumbers.length > 0
                );

                const linkedContacts = [];
                const unlinkedContacts = [];

                const isPhoneNumberLinked = async (phoneNumber) => {
                    const cleanPhoneNumber = phoneNumber.replace(/[^\d]/g, ''); // Remove non-numeric characters
                    const {
                        linked,
                        username
                    } = await this.context.numberIsConnected(cleanPhoneNumber);
                    return {linked, username};
                };

                for (let contact of allContacts) {
                    const phone = contact.phoneNumbers[0].number;
                    const {linked, username} = await isPhoneNumberLinked(phone);

                    if (linked) {
                        //console.log("USERNAME:" + username);
                        linkedContacts.push({
                            id: contact.id,
                            name: contact.name || "Unknown",
                            phoneNumber: phone,
                            username,
                        });
                    } else {
                        unlinkedContacts.push({
                            id: contact.id,
                            name: contact.name || "Unknown",
                            phoneNumber: phone,
                        });
                    }
                }

                this.setState({
                    linkedContacts,
                    unlinkedContacts,
                    filteredLinkedContacts: linkedContacts,
                    filteredUnlinkedContacts: unlinkedContacts,
                });
            } else {
                Alert.alert("Permission Required", "Please enable contacts access in your device settings.");
            }
        } catch (error) {
            Alert.alert("Error", "Failed to load contacts");
            console.error(error);
        }
    };

    renderLinkedContactItem = ({item}) => {
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <TouchableOpacity
                            onPress={() => this.handleLinkedContactSelection(item.username)} // Trigger the handleLinkedContactSelection function
                        >
                            <View style={styles.contactItemContainer}>
                                <View style={styles.contactInfoContainer}>
                                    <Text style={styles.boldText}>{item.name}</Text>
                                    <Text style={styles.boldText}>{item.phoneNumber}</Text>
                                </View>
                                <Text style={styles.linkedToText}>Linked
                                    to: {item.username}</Text>
                            </View>
                        </TouchableOpacity>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }

    handleLinkedContactSelection = (username) => {
        this.setState({
            buddy: username,
        });
    };

    renderUnlinkedContactItem = ({item}) => {
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <TouchableOpacity
                            onPress={() => this.handleInviteContact(item)} // Trigger the handleInviteContact function
                        >
                            <View style={styles.contactItemContainer}>
                                {/* Friends Name and Phone Number in a row */}
                                <View style={styles.contactInfoContainer}>
                                    <Text style={styles.contactNameText}>{item.name}</Text>
                                    <Text
                                        style={styles.contactPhoneNumberText}>{item.phoneNumber}</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                }}
            </ThemeContext.Consumer>
        );
    };

    handleInviteContact = (contact) => {
        Alert.alert(
            "Invite Contact",
            `Would you like to invite ${contact.name} to download Thrive?`,
            [
                {text: "Cancel", style: "cancel"},
                {
                    text: "Invite",
                    onPress: () => this.sendInviteMessage(contact.phoneNumber),
                },
            ],
            {cancelable: true}
        );
    };

    sendInviteMessage = (phoneNumber) => {
        //console.log('PHONE NUMBER ' + phoneNumber);
        const iosLink = "https://apps.apple.com/ca/app/thrive-happy-habits/id6473956994";
        const message = `You should check out this app called Thrive!
    App Store download: ${iosLink}`;
        const smsUrl = `sms:${phoneNumber}?body=${encodeURIComponent(message)}`;

        Linking.openURL(smsUrl).catch((error) => {
            console.error("Failed to open SMS app:", error);
            Alert.alert("Error", "Failed to open SMS app");
        });
    };

    seeBuddyRequest = () => {
        this.props.navigation.navigate("seeBuddyRequest");
    };

    // The dropdown selection UI under connecting with contacts was redesigned with help using ChatGPT
    render() {
        const {navigate} = this.props.navigation;
        const {matchingUsers, inputText, contacts, isVisible} = this.state;

        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <ScreenWrapper>
                            <View style={styles.searchContainer}>
                                <View style={styles.searchBar}>
                                    <Ionicons name="search" size={20} color={currentTheme.text}
                                              style={styles.searchIcon}/>
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder="Search for a friend"
                                        placeholderTextColor={currentTheme.text + "99"}
                                        value={this.state.searchQuery}
                                        onChangeText={(val) => this.onChangeText("buddy", val)}
                                        underlineColor="transparent"
                                        underlineColorAndroid="transparent"
                                        selectionColor='rgb(0, 122, 255)'
                                        activeUnderlineColor='transparent'
                                        mode="flat"
                                    />
                                </View>
                            </View>
                            {matchingUsers.length > 0 && inputText !== '' && (
                                <View style={styles.dropdown}>
                                    {matchingUsers.map((user, idx) => (
                                        <TouchableOpacity
                                            key={idx}
                                            style={styles.dropdownItem}
                                            onPress={() => this.handleUserSelection(user)}
                                        >
                                            <Text
                                                style={styles.dropdownItemText}>{user}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}

                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Connect on
                                    Thrive</Text>
                                {this.state.filteredLinkedContacts.length > 0 ? (
                                    <FlatList
                                        data={this.state.filteredLinkedContacts}
                                        keyExtractor={(item) => item.id}
                                        renderItem={this.renderLinkedContactItem}
                                        style={styles.list}
                                    />
                                ) : (
                                    <Text style={styles.emptyMessage}>No linked contacts
                                        found.</Text>
                                )}
                            </View>

                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Connect with a
                                    Contact</Text>
                                <TouchableOpacity
                                    style={styles.dropdownHeader}
                                    onPress={() =>
                                        this.setState({showUnlinkedDropdown: !this.state.showUnlinkedDropdown})
                                    }
                                >
                                    <Text style={{color: currentTheme.text + "99", fontSize: 16}}>Select
                                        a contact</Text>
                                    <Ionicons
                                        name={this.state.showUnlinkedDropdown ? "chevron-up" : "chevron-down"}
                                        size={20}
                                        color={currentTheme.text}
                                        style={{marginLeft: 5}}
                                    />
                                </TouchableOpacity>

                                {this.state.showUnlinkedDropdown &&
                                this.state.filteredUnlinkedContacts.length > 0 ? (
                                    <View style={styles.unlinkedListContainer}>
                                        <FlatList
                                            data={this.state.filteredUnlinkedContacts}
                                            keyExtractor={(item) => item.id}
                                            renderItem={this.renderUnlinkedContactItem}
                                            style={styles.unlinkedList}
                                            nestedScrollEnabled={true}
                                        />
                                    </View>
                                ) : this.state.showUnlinkedDropdown ? (
                                    <Text style={styles.emptyMessage}>No unlinked
                                        contacts found.</Text>
                                ) : null}
                            </View>
                            <View style={styles.buttonContainer}>
                                <Button
                                    autoCapitalize="none"
                                    style={styles.button2}
                                    mode="contained"
                                    onPress={this.handleRandomRequest}
                                >
                                    <Text style={styles.buttonText2}>
                                        Random Buddy Request
                                    </Text>
                                </Button>
                            </View>
                        </ScreenWrapper>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) => StyleSheet.create({
    searchContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginHorizontal: 10,
        marginTop: 10,
        marginBottom: 10,
    },
    searchBar: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: theme.cardBackground,
        borderRadius: 10,
        paddingHorizontal: 10,
    },
    searchInput: {
        fontSize: 16,
        flex: 1,
        padding: 10,
        color: theme.text,
        backgroundColor: "transparent",
    },
    dropdown: {
        backgroundColor: theme.cardBackground,
        borderRadius: 10,
        elevation: 3,
        marginHorizontal: 10,
        marginTop: 5
    },
    dropdownItem: {
        padding: 12,
    },
    dropdownItemText: {
        fontSize: 14,
        color: theme.text,
    },
    section: {
        marginTop: 5,
        marginHorizontal: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "bold",
        marginBottom: 10,
        color: theme.headerTitle,
    },
    list: {
        backgroundColor: "white",
        borderRadius: 10,
        paddingVertical: 5,
        paddingHorizontal: 10,
        maxHeight: 250,
    },
    emptyMessage: {
        textAlign: "center",
        fontSize: 16,
        color: "#999",
        marginVertical: 10,
    },
    actionButtons: {
        marginTop: 5,
        marginBottom: 10,
        marginHorizontal: 20,
    },
    button: {
        borderRadius: 25,
        paddingVertical: 12,
    },
    unlinkedListContainer: {
        maxHeight: 250,
        marginTop: 5,
    },
    unlinkedList: {
        backgroundColor: theme.cardBackground,
        borderRadius: 10,
        elevation: 2,
        paddingVertical: 5,
    },
    unlinkedItem: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderBottomWidth: 1,
        borderColor: theme.tabBarBorder,
    },
    dropdownHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: theme.cardBackground,
        padding: 12,
        borderRadius: 10,
    },
    caret: {
        fontSize: 18,
        color: "#22AAAA",
    },
    buttonContainer: {
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 20,
    },
    button2: {
        marginTop: 20,
        backgroundColor: theme.headerTitle,
    },
    buttonText2: {
        color: theme.background,
        alignItems: "center",
        justifyContent: "center",
    },
    contactItemContainer: {
        padding: 12,
        borderBottomWidth: 1,
        borderColor: theme.tabBarBorder,
    },
    contactInfoContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 5,
    },
    boldText: {
        fontWeight: "bold",
        color: theme.text,
    },
    linkedToText: {
        color: theme.text,
        fontSize: 14,
    },
    contactNameText: {
        fontWeight: "bold",
        color: theme.text,
    },
    contactPhoneNumberText: {
        color: theme.text,
    },
});