import React, { useState, useRef} from "react";
import {
  Animated,
  View,
  StyleSheet,
  _TextInput,
  _Button,
  Alert,
  _Text,
  TouchableOpacity,
  FlatList,
  Linking,
} from "react-native";
import * as Contacts from 'expo-contacts';
import { NetworkContext } from "../contexts/Networking";
import { LinearGradient } from 'expo-linear-gradient';
import { TextInput, Text, Button, Provider as PaperProvider } from 'react-native-paper';
import ScreenWrapper from "../components/ScreenWrapper";
import { Keyboard, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

//import { Button } from "react-native-paper";

export default class AddBuddy extends React.Component {
  cacheContacts = async (contacts) => {
    await AsyncStorage.setItem('cachedContacts', JSON.stringify(contacts));
  };

  getCachedContacts = async () => {
    const cached = await AsyncStorage.getItem('cachedContacts');
    return cached ? JSON.parse(cached) : null;
  };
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
      keyboardVisible: false
    };
  }

  componentDidMount() {
      this.loadContacts();
      // Add keyboard listeners
      this.keyboardDidShowListener = Keyboard.addListener(
          'keyboardDidShow',
          this._keyboardDidShow,
      );
      this.keyboardDidHideListener = Keyboard.addListener(
          'keyboardDidHide',
          this._keyboardDidHide,
      );
    }

  // Remove listeners in componentWillUnmount
  componentWillUnmount() {
      // Remove keyboard listeners
      this.keyboardDidShowListener.remove();
      this.keyboardDidHideListener.remove();
  }

  // Keyboard event handlers
  _keyboardDidShow = () => {
      this.setState({ keyboardVisible: true });
  }

  _keyboardDidHide = () => {
      this.setState({ keyboardVisible: false });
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
    this.setState({ [key]: value });
    this.state.inputText = value;
    this.filterContacts(value);

    if (value != ""){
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

    this.setState({ filteredLinkedContacts, filteredUnlinkedContacts });
  };

  handleUserSelection = (user) => {
    const username = user.split(' ')[0];
    this.setState({
      buddy: username,
      matchingUsers: [],
    });
  };

  // Check the input before sending data to the server
  checkInput = () => {
    // i.e. check if the email (unless using login) is valid etc
    const { buddy } = this.state;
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
    // First try to load cached contacts for immediate display
    try {
        const cachedContacts = await this.getCachedContacts();
        if (cachedContacts) {
            this.setState({
                linkedContacts: cachedContacts.linked || [],
                unlinkedContacts: cachedContacts.unlinked || [],
                filteredLinkedContacts: cachedContacts.linked || [],
                filteredUnlinkedContacts: cachedContacts.unlinked || [],
            });
        }
    } catch (cacheError) {
        console.error("Error loading cached contacts:", cacheError);
    }

    // Then load fresh contacts
    try {
        const { status } = await Contacts.requestPermissionsAsync();
        if (status === "granted") {
            const { data } = await Contacts.getContactsAsync({
                fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
            });

            const allContacts = data.filter(
                (contact) => contact.phoneNumbers && contact.phoneNumbers.length > 0
            );

            // Process contacts in chunks to prevent UI freezing
            const CHUNK_SIZE = 50;
            const chunks = [];
            for (let i = 0; i < allContacts.length; i += CHUNK_SIZE) {
                chunks.push(allContacts.slice(i, i + CHUNK_SIZE));
            }

            const linkedContacts = [];
            const unlinkedContacts = [];

            // Process each chunk
            for (let i = 0; i < chunks.length; i++) {
                const chunk = chunks[i];

                // Update UI to show progress if processing large contacts list
                if (i === 0 || i === chunks.length - 1) {
                    this.setState({
                        linkedContacts,
                        unlinkedContacts,
                        filteredLinkedContacts: linkedContacts,
                        filteredUnlinkedContacts: unlinkedContacts,
                    });
                }

                // Process chunk in parallel
                await Promise.all(
                    chunk.map(async (contact) => {
                        if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
                            const phone = contact.phoneNumbers[0].number;
                            const cleanPhoneNumber = phone.replace(/[^\d]/g, '');

                            try {
                                const { linked, username } = await this.context.numberIsConnected(cleanPhoneNumber);

                                if (linked) {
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
                            } catch (error) {
                                console.error("Error checking if phone number is linked:", error);
                            }
                        }
                    })
                );
            }

            // Cache the final results
            await this.cacheContacts({
                linked: linkedContacts,
                unlinked: unlinkedContacts
            });

            // Update state with all contacts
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

  renderLinkedContactItem = ({ item }) => {
    return (
      <TouchableOpacity
        onPress={() => this.handleLinkedContactSelection(item.username)} // Trigger the handleLinkedContactSelection function
      >
        <View style={styles.contactItemContainer}>
          <View style={styles.contactInfoContainer}>
            <Text style={styles.boldText}>{item.name}</Text>
            <Text style={styles.boldText}>{item.phoneNumber}</Text>
          </View>
          <Text style={styles.linkedToText}>Linked to: {item.username}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  handleLinkedContactSelection = (username) => {
    this.setState({
      buddy: username,
    });
  };

  renderUnlinkedContactItem = ({ item }) => {
    return (
      <TouchableOpacity
        onPress={() => this.handleInviteContact(item)} // Trigger the handleInviteContact function
      >
        <View style={styles.contactItemContainer}>
          {/* Friends Name and Phone Number in a row */}
          <View style={styles.contactInfoContainer}>
            <Text style={styles.contactNameText}>{item.name}</Text>
            <Text style={styles.contactPhoneNumberText}>{item.phoneNumber}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  handleInviteContact = (contact) => {
    Alert.alert(
      "Invite Contact",
      `Would you like to invite ${contact.name} to download Thrive?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Invite",
          onPress: () => this.sendInviteMessage(contact.phoneNumber),
        },
      ],
      { cancelable: true }
    );
  };

  sendInviteMessage = (phoneNumber) => {
    //console.log('PHONE NUMBER ' + phoneNumber);
    const iosLink = "https://apps.apple.com/ca/app/thrive-happy-habits/id6473956994";
    const message = `You should check out this app called Thrive!
    App Store download: ${iosLink}`;
    ;
    const smsUrl = `sms:${phoneNumber}?body=${encodeURIComponent(message)}`;

    Linking.openURL(smsUrl).catch((error) => {
      console.error("Failed to open SMS app:", error);
      Alert.alert("Error", "Failed to open SMS app");
    });
  };

  seeBuddyRequest = () => {
    this.props.navigation.navigate("seeBuddyRequest");
  };

  render() {
    const { navigate } = this.props.navigation;
    const { matchingUsers, inputText, contacts, isVisible } = this.state;

    //Might need to be
    const linkedContactsHeight = ((Math.min(this.state.linkedContacts.length, 3)) * 10 + 20) + '%';
    const unlinkedContactsHeight = ((Math.min(this.state.unlinkedContacts.length, 5) + 1) * 5 + 15) + '%'

    return (
      <LinearGradient
          colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
          style={styles.linearGradient}
      >
      <ScreenWrapper style={{alignItems: 'space-between'}}>
        <View style={[styles.inputContainer, {marginTop: '10%'}]}>
          <TextInput
            style={styles.input}
            placeholder="Username / Phone Number / Real Name"
            autoCapitalize="none"
            autoCorrect={false}
            placeholderTextColor="grey"
            value={this.state.buddy}
            onChangeText={(val) => this.onChangeText("buddy", val)}
          />
        </View>

        {this.state.matchingUsers.length > 0 && this.state.inputText !== '' && (
            <FlatList
                style={styles.dropdown}
                data={this.state.matchingUsers}
                keyExtractor={(item, index) => index.toString()}
                renderItem={({ item, index }) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.dropdownItem}
                        onPress={() => this.handleUserSelection(item)}
                    >
                        <Text style={styles.dropdownItemText}>
                            {item}
                        </Text>
                    </TouchableOpacity>
                )}
                nestedScrollEnabled={true}
                scrollEnabled={true}
                bounces={true}
                showsVerticalScrollIndicator={true}
            />
        )}

        <View style={styles.container}>
        {/* Header for Linked Contacts */}
        <View style={[styles.sectionHeaderContainer, {borderTopLeftRadius: 20, borderTopRightRadius: 20, marginTop: '5%'}]}>
          <Text style={styles.sectionHeaderText}>Current Thrive Users</Text>
        </View>

        {/* Linked Contacts FlatList with Dynamic Height */}
        {this.state.filteredLinkedContacts.length > 0 ? (
          <FlatList
            data={this.state.filteredLinkedContacts}
            keyExtractor={(item) => item.id}
            renderItem={this.renderLinkedContactItem}
            contentContainerStyle={[styles.flatListContainer, {flexGrow: 0}]}
            style={[styles.flatList, { maxHeight: linkedContactsHeight, flexGrow: 0 }]}
            windowSize={5}
            maxToRenderPerBatch={10}
            initialNumToRender={5}
            removeClippedSubviews={true}
            scrollEnabled={true}
            bounces={true}  // iOS
            overScrollMode="auto"  // Android
          />
        ) : (
          <View style={styles.sectionHeaderContainer}>
            <Text style={styles.emptyMessage}>No linked contacts found.</Text>
          </View>
        )}

        {/* Header for Unlinked Contacts */}
        <View style={styles.sectionHeaderContainer}>
          <Text style={styles.sectionHeaderText}>Contacts without an account</Text>
        </View>

        {/* Unlinked Contacts FlatList with Dynamic Height */}
        {this.state.filteredUnlinkedContacts.length > 0 ? (
          <FlatList
            data={this.state.filteredUnlinkedContacts}
            keyExtractor={(item) => item.id}
            renderItem={this.renderUnlinkedContactItem}
            contentContainerStyle={styles.flatListContainer}
            style={[styles.flatList, { maxHeight: unlinkedContactsHeight, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 }]}  // Dynamic maxHeight
            windowSize={5}
            maxToRenderPerBatch={10}
            initialNumToRender={5}
            removeClippedSubviews={true}
            scrollEnabled={true}
            bounces={true}  // iOS
            overScrollMode="auto"  // Android
          />
        ) : (
          <View style={styles.sectionHeaderContainer}>
            <Text style={styles.emptyMessage}>No unlinked contacts found.</Text>
          </View>
        )}
      </View>

      {!this.state.keyboardVisible &&
          !(this.state.matchingUsers.length > 0 && this.state.inputText != '') && (
      <View style={[styles.buttonView, { marginTop: '10%', bottom: '10%'}]}>
          <View>
            <Button
              autoCapitalize="none"
              style={styles.button}
              title='continue'
              mode="contained"
              onPress={this.checkInput}
            >
              <Text style={styles.buttonText}> Send Buddy Request </Text>
            </Button>
          </View>
        </View>
      )}
      </ScreenWrapper>
      </LinearGradient>
    );
  }
}

const styles = StyleSheet.create({
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
  input: {
    width: "85%",
    fontSize: 16,
    fontWeight: "500",
    height: 55,
    backgroundColor: "transparent",
    color: "green",
    // margin: 10,
    padding: 8,
    borderRadius: 14,
  },
  container: {
    flex: 1,
    alignItems: "center",
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactItemContainer: {
    backgroundColor: "white",
    padding: 10,
    borderWidth: 3,
    width: "100%",
    borderColor: '#d1d1d1',
    elevation: 1,
    alignSelf: 'center',
    flexDirection: 'column'
  },
  contactInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    flexWrap: 'wrap'
  },
  contactNameText: {
    fontWeight: 'bold',
    flexGrow: 1,
    fontSize: 16,
    flexShrink: 1,
    marginRight: 8
  },
  contactPhoneNumberText: {
    fontSize: 16,
    textAlign: 'right',
    flexShrink: 1
  },
  contactNameText: {
    flexGrow: 1,
    fontSize: 16,
  },
  contactPhoneNumberText: {
    fontSize: 16,
    textAlign: 'right',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
  },
  phoneContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  phone: {
    fontSize: 14,
    color: '#495057',
    marginRight: 8,
  },
  label: {
    fontSize: 12,
    color: '#6c757d',
    backgroundColor: '#e9ecef',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  inputContainer: {
    marginTop: 30,
    width: "100%",
    alignItems: "center",
  },
  button:{
    width: '100%',
    borderRadius: 50,
  },
  buttonText:{
    color: "white",
    fontSize: 14
  },
  buttoncontainer: {
    margin: 30,
  },
  checkbox: {
    alignSelf: "center",
  },
  label: {
    margin: 8,
    fontWeight: "bold",
  },
  buttonView: {
    flexDirection: "column",
    justifyContent: "center",
    marginHorizontal: 20,
    marginVertical: 10,
    gap: 10
  },
  dropdown: {
    borderWidth: 5,
    borderColor: '#e0e0e0',
    backgroundColor: 'white',
    borderRadius: 10,
    marginTop: 5,
    width: "85%",
    alignSelf: "center",
    maxHeight: 200,
    overflow: 'scroll'
  },
  dropdownItem: {
    padding: 10,
    borderBottomWidth: 2,
    borderColor: '#e0e0e0',
  },
  dropdownItemText: {
    fontSize: 14,
    color: 'black',
  },
  info: {
    fontSize: 18,
    color: "#22AAAA",
  },
  emptyMessage: {
    fontSize: 16,
    color: 'black',
    textAlign: 'center',
  },
  flatList: {
    maxHeight: '30%',
    width: "75%",
    alignSelf: 'center'
  },
  sectionHeaderText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  sectionHeaderContainer: {
    backgroundColor: "white",
    padding: 10,
    width: "75%",
    borderWidth: 3,
    borderColor: '#d1d1d1',
    fontSize: 18,
    alignSelf: "center",
  },
});
