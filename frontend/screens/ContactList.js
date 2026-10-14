import {
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Alert,
  FlatList,
  TouchableOpacity,
  TextInput,
  Linking,
  ScrollView
} from "react-native";
import * as Contacts from "expo-contacts"; 
import { useState, useEffect, useContext } from 'react'
import DropDownPicker from 'react-native-dropdown-picker';
import { NetworkContext } from "../contexts/Networking";
import {Button} from "react-native-paper";
import ScreenWrapper from "../components/ScreenWrapper";
import ShiftAway from "../components/ShiftAway";
import { Platform } from 'react-native';

const ContactList = ({ navigation, route }) => {
  const netContext = useContext(NetworkContext);
  const [friends, setFriends] = useState([]);
  const [chats, setChats] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [open, setOpen] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [buddies, setBuddies] = useState([]);
  const [linkedContacts, setLinkedContacts] = useState([]);
  const [unlinkedContacts, setUnlinkedContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  

  const url = "https://thrive-testing.herokuapp.com";

  const loadContacts = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status === "granted") {
        const { data } = await Contacts.getContactsAsync({
          fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
        });
        const allContacts = data.filter(
          (contact) => contact.phoneNumbers && contact.phoneNumbers.length > 0
        );
  
        const linkedContactsTemp = [];
        const unlinkedContactsTemp = [];
  
        // Fetch buddies (current friends) to avoid duplication
        const currentBuddies = await netContext.fetchBuddy();
  
        const isPhoneNumberLinked = async (phoneNumber) => {
          const cleanPhoneNumber = phoneNumber.replace(/[^\d]/g, ""); // Remove non-numeric characters
          const { linked, username } = await netContext.numberIsConnected(cleanPhoneNumber);
          return { linked, username };
        };
  
        for (let contact of allContacts) {
          const phone = contact.phoneNumbers[0].number;
          const { linked, username } = await isPhoneNumberLinked(phone);
  
          if (linked && !currentBuddies.includes(username)) {
            linkedContactsTemp.push({
              id: contact.id,
              name: contact.name || "Unknown",
              phoneNumber: phone,
              username,
            });
          } else if (!linked) {
            unlinkedContactsTemp.push({
              id: contact.id,
              name: contact.name || "Unknown",
              phoneNumber: phone,
            });
          }
        }
        setLinkedContacts(linkedContactsTemp);
        setUnlinkedContacts(unlinkedContactsTemp);
      } else {
        Alert.alert("Permission Required", "Please enable contacts access in your device settings.");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load contacts");
      console.error(error);
    }
  };

  seeAddBuddy = () => {
    navigation.navigate("addBuddy");
  };
  
  const onSubmit = () => {
    var ret = handleCreateChat()
    if (ret != -1){
      navigation.popToTop();
    }
  }

  const addChat = async (group) => {
    try {
      await netContext.createChat(group.name, group.members);
      alert("Chat successfully created");
    } catch (e) {
      // Handle any unexpected errors
      console.log("Failed to create chat:", e);
      alert("Error with creating the chat");
    }
  }
      
  const handleCreateChat = () => {
    if(selectedFriends.length != 0){
      var newGroup = [];
      for(let i = 0 ; i < selectedFriends.length ; i++){
        newGroup.push(selectedFriends[i]);
      }
      
      let group = [];
      for(var i = 0; i < newGroup.length; i++){
        group.push(newGroup[i]);
      }
      group.push(netContext.username);
      group.sort();

      for(var i = 0; i < chats.length; i++){
        let memArr = [];
        for(var j = 0; j < chats[i].length; j++){
          memArr.push(chats[i][j].username) ;
        }
        memArr.sort();
        if (memArr.toString() === group.toString()){
          Alert.alert("Already Exists", "That chat already exists", [
            {
              text: "Close",
              style: "cancel",
            },
          ]);
          return -1;
        }
      }


      let toPost = {
        "name": "",
        "members": []
      }


      for(let i = 0 ; i < newGroup.length ; i++){
        toPost["members"].push({"username": newGroup[i]});
        toPost["name"] += newGroup[i] + ", ";
      }
      toPost["name"] += netContext.username

      addChat(toPost);
    }
  }

  const renderBuddy = ({ item }) => {
    const isSelected = selectedFriends.includes(item.name);

    return (
      <TouchableOpacity
        style={[
            styles.contactItemContainer,
            {
                backgroundColor: 'white',
                borderColor: isSelected ? '#6200ee' : 'gray',
            },
        ]}
        onPress={() => handleSelectBuddy(item.name)} // Pass username
      >
        <Text>{`${item.name} (${item.realName})`}</Text>
        {isSelected && (
            <Text style={{ color: '#6200ee', fontWeight: 'bold' }}>SELECTED FOR GROUP CHAT</Text>
        )}
      </TouchableOpacity>
    );
  };

  const handleSelectBuddy = (username) => {
    setSelectedFriends((prev) => {
      const newSelectedFriends = prev.includes(username)
        ? prev.filter((name) => name !== username)
        : [...prev, username];
      return newSelectedFriends;
    });
  };
  
  const loadBuddies = async () => {
    try {
      const buddiesList = await netContext.fetchBuddy();
      if (buddiesList && Array.isArray(buddiesList)) {
        const buddiesWithRealNames = await Promise.all(
          buddiesList.map(async (name, index) => {
            try {
              const realName = await netContext.getRealName(name); 
              //const phoneNumber = await netContext.getPhoneNumber(name); //Will add once backend function is made
              return { id: String(index), name, realName}; 
            } catch (realNameError) {
              console.error(`Failed to fetch realName for ${name}:`, realNameError);
              return { id: String(index), name, realName: "Unknown" };
            }
          })
        );
        setBuddies(buddiesWithRealNames);
      } else {
        console.error("Error: Buddies data is null or not an array.");
        setBuddies([]); 
      }
    } catch (error) {
      console.error("Failed to load buddies:", error);
      setBuddies([]); 
    }
  };

  const renderLinkedContact = ({ item }) => {
    return (
      <TouchableOpacity
        onPress={() => this.handleBuddyRequest(item)}
      >
        <View style={styles.contactItemContainer}>
          <View style={styles.contactInfoContainer}>
            <Text style={styles.boldText}>{item.name}</Text>
            <Text style={styles.boldText}>{item.phoneNumber}</Text>
          </View>
          <Text style={{fontSize: 12, color: 'dark gray'}}>Thrive Username: {item.username}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  handleBuddyRequest = (user) => {
    Alert.alert(
      "Add Buddy",
      `Would you like to add ${user.username} (${user.name}) on Thrive?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Add",
          onPress: () => netContext.sendBuddyRequest(user.username),
        },
      ],
      { cancelable: true }
    );
  };

  renderUnlinkedContactItem = ({ item }) => {
    return (
      <TouchableOpacity
        onPress={() => this.handleInviteContact(item)}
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

  const handleSearch = (query) => {
    setSearchQuery(query);
  };

  const filterBuddies = () => {
    return buddies.filter(buddy => {
      const query = searchQuery.toLowerCase();
      return (
        buddy.name.toLowerCase().includes(query) ||
        buddy.realName.toLowerCase().includes(query)       
      );
    });
  };

  const filterLinkedContacts = () => {
    return linkedContacts.filter(contact => {
      const query = searchQuery.toLowerCase();
      return (
        contact.name.toLowerCase().includes(query) ||
        contact.username.toLowerCase().includes(query) ||
        contact.phoneNumber.toLowerCase().includes(query)
      );
    });
  };

  const filterUnlinkedContacts = () => {
    return unlinkedContacts.filter(contact => {
      const query = searchQuery.toLowerCase();
      return (
        contact.name.toLowerCase().includes(query) ||
        contact.phoneNumber.toLowerCase().includes(query)
      );
    });
  };

  useEffect(() => {
    netContext.fetchBuddy().then(value => setFriends(
      value.map((friend, i) => ({ id: i, name: friend })))); // possible type error here. Need to fix. value.map is not a function. 
    netContext.getUserMeta();

    netContext.getChats().then(value => {
      var memArr = []
      for(var i = 0; i < value.length; i++){
        memArr.push(value[i].members)
        
      }
      setChats(memArr);
    });

    loadBuddies();
    loadContacts();
  }, []);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      <ScreenWrapper>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TextInput
            style={styles.searchBar}
            placeholder="Search Name/Username/Phone Number"
            placeholderTextColor="black"
            value={searchQuery}
            onChangeText={handleSearch}
          />
          <View style={styles.otherPageButtonContainer}>
            <TouchableOpacity style={styles.otherPageButton} onPress={seeAddBuddy}>
              <Text style={styles.buttonText}>Add Buddies</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.otherPageButton}
              onPress={() => handleCreateChat(selectedFriends)}
              disabled={selectedFriends.length === 0}
            >
              <Text style={styles.buttonText}>New Group Chat</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionText}>Buddies On Thrive</Text>
          <FlatList
            data={filterBuddies()}
            keyExtractor={(item) => item.id}
            renderItem={renderBuddy}
            scrollEnabled={false} 
          />

          <Text style={styles.sectionText}>Connect On Thrive</Text>
          <FlatList
            data={filterLinkedContacts()}
            keyExtractor={(item) => item.id}
            renderItem={renderLinkedContact}
            scrollEnabled={false}
          />

          <Text style={styles.sectionText}>Invite a Friend to Thrive</Text>
          <FlatList
            data={filterUnlinkedContacts()}
            keyExtractor={(item) => item.id}
            renderItem={renderUnlinkedContactItem}
            scrollEnabled={false}
          />
        </ScrollView>
      </ScreenWrapper>
    </KeyboardAvoidingView>
  )
}

export default ContactList;

const styles = StyleSheet.create({
  title:{
    fontSize: 15,
    color: "#561d70",
    fontWeight: 'bold'
  },
  sectionText:{
    fontSize: 15,
    color: "black",
    fontWeight: 'bold',
    marginLeft: '10%',
    marginTop: '5%',
    marginBottom: "3%",
  },
  paragraph:{
    color: "black"
  },
  moreButton:{
  },
  moreButtonText:{
    fontSize: 13, 
    color: "#561d70"
  },
  input: {
    width: 200,
    height: 60,
    backgroundColor: 'transparent',
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderColor: 'transparent',
    borderWidth: 1,
    borderRadius: 10,
    fontSize: 16,
    marginTop: 40,
  },
  journeyButton: {
    margin: 20,
    paddingTop: 15,
    paddingBottom: 15,
    backgroundColor: "#561d70",
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#efefef",
    alignItems: "center",
    justifyContent: "center",
  },
  button:{
    marginTop: 80,
    width: 200
  },
  buttonText:{
    color: "white",
  },
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
  container: {
    flex: 1,
    alignItems: 'center'
  },
  inputContainer: {
    marginTop: 30,
    width: '100%',
    alignItems: 'center',
  },
  line: {
    backgroundColor: "black",
    height: 10,
    width: "100%",
    position: "absolute",
  },
  Heading: {
    fontSize: 30,
    textAlign: "center",
    margin: 15
  },
  streakModalContainer: {
    backgroundColor: 'white',
    padding: 30,
    margin: 30,
    borderRadius: 10,
    height: '70%'   
  },
  modalTitle: {
    fontWeight: 'bold',
    fontSize: 32,
  },
  modalBody: {
    fontSize: 17,
    marginTop: 15,
  },
  imageContainer: {
    alignItems: 'center',
  },
  image: {
    height: 150,
    width: 150,
  },
  button:{
    marginTop: 30,
    width: 200
  },
  buttonText: {
    color: "white",
  },
  modalCompletedOptions: {
    alignItems: 'center',
  },
  modalQuit: {
    opacity: 0.5,
    fontSize: 17, 
    fontWeight: 'bold',
    marginTop: 15,
  },
  buttonsView:{
    // flex: 0.5,
    backgroundColor: "transparent",
    paddingVertical: 5,
    marginBottom: 20,
    position: 'absolute',
    bottom: 0,
    width: '100%'
  },
  submitButton:{
    marginVertical: 10,
    width: "70%",
    alignSelf: "center",
    borderRadius: 50
  },
  submitButtonText:{
    color: "white",
    fontSize: 15
  },
  contactInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between', 
    alignItems: 'center',
  },
  contactItemContainer: {
    backgroundColor: "white",
    padding: 10,
    borderWidth: 2,
    borderColor: 'gray',
    width: "80%",
    elevation: 1,
    alignSelf: 'center',
    borderRadius: 5,
    marginBottom: '2%',
  },
  flatList: {
    backgroundColor: "transparent",
    width: "80%",
    alignSelf: 'center',
    flexGrow: 1,
    minHeight: '20%',
  },
  containerText: {
    fontSize: 16,
    color: "black",
  },
  searchBar: {
    alignSelf: 'center',
    marginTop: "10%",
    backgroundColor: "white",
    borderRadius: 20,
    borderColor: "gray",
    borderWidth: 2,
    height: 60,
    width: "80%",
    padding: 10,
    color: 'black',
  },
  otherPageButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: 10,
    width: "100%"
  },
  otherPageButton: {
    marginTop: '3%',
    flex: 1,
    marginHorizontal: 5,
    backgroundColor: "#6200ee",
    padding: 10,
    borderRadius: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 14
  },
  scrollContent: {
    paddingBottom: 20, 
  },
})