import React, { useState, useEffect, useContext } from 'react'
import DropDownPicker from 'react-native-dropdown-picker';
import { CheckBox } from 'react-native-elements';
import { NetworkContext } from "../contexts/Networking";
import url from "../contexts/networkingHelpers/BackendURL"
import {Modal, Portal, Button, ActivityIndicator} from "react-native-paper";
import ScreenWrapper from "../components/ScreenWrapper";
import ShiftAway from "../components/ShiftAway";
import Fade from "../components/Fade"
import { MaterialIcons } from "@expo/vector-icons";

import {
  StyleSheet,
  Text,
  View,
  Share,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Keyboard,
  SafeAreaView,
  Platform,
} from "react-native";

const ShareQuest = ({ navigation, route }) => {
  const netContext = useContext(NetworkContext);
  const [noShare, setNoShare] = useState(true);
  const [shareQuest, setShareQuest] = useState(false);
  const [shareResponse, setShareResponse] = useState(false);
  const [addToPlaylist, setAddToPlaylist] = useState(false);
  const [removeFromPlaylist, setRemoveFromPlaylist] = useState(false);
  const [questInPlaylist, setQuestInPlaylist] = useState(false);
  const [isLoading, setisLoading] = useState(true);
  const [checked, setChecked] = useState("first");
  const [chats, setChats] = useState([]);
  const [checkCompletionCalled, setcheckCompletionCalled] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [open, setOpen] = useState(false);
  const [isShift, setShift] = useState(false);
  

  const check_completion = async ()=>{
    if (route.params.journey == null) {
      return;
    }
    
    const datata = {
      method: "GET",
      headers: {
              Authorization: "Token " + netContext.token, // thriveapp user token
      }, 
    }
    try {
      let fetchresp = await fetch(url + "/api/progress/checkCompleteJourney/" + route.params.journey.id + "/", datata);
      const respJ = await fetchresp.json();
      if(respJ.response == "true"){
        setShowNotification(true);
      }
    } catch (error) {
      console.error("Error occurred:", error);
    }
    
      
  }
  const onSubmit = () => {
    if(checked !== "first") {
      sendMessages();
    }
    console.log("if params is null", route.params);
    console.log("is_user_quest: ", route.params.quest.is_user_quest);
    if(route.params.quest.is_user_quest)
    {
      
      if (addToPlaylist) {
        netContext.addUserSubmittedQuest(route.params.quest.id);   
      }
      else if (removeFromPlaylist){
        netContext.removeFromPlaylist(route.params.quest.id, true);
      }
    } else {
      
      if (addToPlaylist) {
        netContext.addToPlaylist(route.params.quest.id);   
      } else if (removeFromPlaylist){
        netContext.removeFromPlaylist(route.params.quest.id, false);
      }
    }
   
    navigation.popToTop();
  }

  const sendMessages = async () => {

    if(route.params.quest.user_name){
      console.log("selectedChats:", selectedChats);
      for (const chat of selectedChats) {
        
        if (checked === "second") {
          netContext.sendSubmittedQuestSuccessMessage(chat.chat_id, route.params.quest.id);
        } else if (checked === "third") {
          netContext.sendSubmittedQuestResponseMessage(chat.chat_id, route.params.quest.id, route.params.answer);
        }
      }
    }

    else{
      for (const chat of selectedChats) {
        if (checked === "second") {
          
          netContext.sendQuestSuccessMessage(chat.chat_id, route.params.quest.id);
          // netContext.sendSubmittedQuestSuccessMessage(chat.chat_id, route.params.quest.id);
        } else if (checked === "third") {
          netContext.sendQuestResponseMessage(chat.chat_id, route.params.quest.id, route.params.answer);
        }
      }
    }
    
  }
  
  const hideNotification = () => {
    setShowNotification(false);
  }

  const onShare = async () => {
    try {
      const result = await Share.share({
        title: 'Thrive Happiness App',
        message:
          'I just completed this journey! Check it out'
      });
    } catch (error) {
      alert(error.message);
    }
  };

  useEffect(() => {
    netContext.getUserMeta();

    navigation.setOptions({
      headerLeft: null,
      gestureEnabled: false,
    });

    const getChats = async () => {
      const fetchedChats = await netContext.getChats();
      const chatItems = [];
      for (const chat of fetchedChats) {
          if (chat.name === netContext.username) {
              continue;
          }
          let name = "";
          for (const member of chat.members) {
              if (member.username !== netContext.username) {
                  name += member.username + ", ";
              }
          }
          chat.name = name.substring(0, name.length - 2);

          chatItems.push({label: chat.name, value: chat});
      }
      setChats(chatItems);
    };
    getChats();

    // // Source: https://stackoverflow.com/questions/51606099/how-to-detect-when-keyboard-is-opened-or-closed-in-react-native
    // // This is a keyboard listener
    // const keyboardDidShowListener = Keyboard.addListener(
    //   'keyboardDidShow',
    //   () => {
    //     setShift(true); // or some other action
    //   }
    // );
    // const keyboardDidHideListener = Keyboard.addListener(
    //   'keyboardDidHide',
    //   () => {
    //     setShift(false); // or some other action
    //   }
    // );

    // return () => {
    //   keyboardDidHideListener.remove();
    //   keyboardDidShowListener.remove();
    // };
  }, []);

  useEffect(() => {
    const getPlaylist = async () => {
      const playlistQuests =  await netContext.getPlaylistQuests();
      for (let i = 0; i < playlistQuests?.length; i++) {
        console.log("Playlist: ", playlistQuests[i].name);
        if (route.params.quest.id === playlistQuests[i].id){
          setQuestInPlaylist(true);
          break;
        }
      }
      setisLoading(false);
    }
    getPlaylist();
  }, [])
  
  if (!checkCompletionCalled) {
    check_completion();
    setcheckCompletionCalled(true);
    
  }
 
  return (
    <ScreenWrapper>
      <ShiftAway visible={!isShift} duration={225} shift={-340}>
      {isLoading ? (
          <SafeAreaView style={styles.container}>
          <View style={{ marginTop: 50 }}>
              <ActivityIndicator/>
          </View>
          </SafeAreaView>
        ) :
        (
       !questInPlaylist &&
          <View style={{marginTop: 30, justifyContent: "center", marginHorizontal: 25}}>
          <Text style={[styles.title, {paddingBottom: 5}]}>Playlist</Text>
          
              <CheckBox 
                title="Add Quest To Playlist"
                checked={addToPlaylist}
                checkedIcon="bookmark"
                uncheckedIcon="bookmark"
                checkedColor='#5951f5'
                onPress={() => {
                  setAddToPlaylist(!addToPlaylist);
                }}
              />
              
          </View>
        )}

        {!isLoading && questInPlaylist && 
        (
          <View style={{marginTop: 30, justifyContent: "center", marginHorizontal: 25}}>
          <Text style={[styles.title, {paddingBottom: 5}]}>Playlist</Text>
          
          <CheckBox 
                title="Remove Quest From Playlist"
                checked={removeFromPlaylist}
                checkedIcon="trash"
                uncheckedIcon="trash"
                checkedColor='#5951f5'
                onPress={() => {
                  setRemoveFromPlaylist(!removeFromPlaylist);
                }}
              />
          </View>
        )}
        
        
        {!isLoading &&
        (
        <View style={{marginTop: 30, justifyContent: "center", marginHorizontal: 25}}>
          <Text style={[styles.title, {paddingBottom: 5}]}>Share Quest</Text>
          <CheckBox 
            title="Don't Share Quest"
            checked={noShare}
            checkedIcon="dot-circle-o"
            uncheckedIcon="circle-o"
            checkedColor='#5951f5'
            onPress={() => {
              setNoShare(true);
              setShareQuest(false);
              setShareResponse(false);
              setChecked("first");
            }}
          />

          <CheckBox 
            title="Share Quest Success"
            checked={shareQuest}
            checkedIcon="dot-circle-o"
            uncheckedIcon="circle-o"
            checkedColor='#5951f5'
            onPress={() => {
              setNoShare(false);
              setShareQuest(true);
              setShareResponse(false);
              setChecked("second");
            }}
          />

          <CheckBox 
            title="Share Quest Response"
            checked={shareResponse}
            checkedIcon="dot-circle-o"
            uncheckedIcon="circle-o"
            checkedColor='#5951f5'
            onPress={() => {
              setNoShare(false);
              setShareQuest(false);
              setShareResponse(true);
              setChecked("third");
            }}
          /> 
          </View>
        )}
        
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}  keyboardVerticalOffset={150}>
          <Fade visible={!(checked==="first")} duration={300} style={{marginHorizontal: 25, marginTop: 30, justifyContent: "flex-start", paddingHorizontal: 10}}>
            {/* You MUST include "position: relative" and "top: 0" in dropDownContainerStyling for scroll to work
                due to a bug in DropDownPicker */}
            <DropDownPicker
              listMode="SCROLLVIEW"
              schema={{
                label: "label",
                value: "value",
              }}
              open={open}
              value={selectedChats}
              items={chats}
              itemKey={"label"}
              searchable={true}
              setOpen={setOpen}
              setValue={setSelectedChats}
              setItems={setChats}

              onOpen={() => {
                setShift(true);
              }}

              onClose={() => {
                setShift(false);
              }}


              style={{borderColor: "grey"}}
              dropDownContainerStyle={{borderColor: "grey", height: isShift ? 210 : 60, maxHeight: 300, position: "relative", top: 0}}
              dropDownDirection="BOTTOM"
              listItemContainerStyle= {{ borderBottomWidth: 1, borderColor: "lightgrey"}}

              placeholder="Find Chats"
              placeholderStyle={{
                color: "#43484d",
                fontWeight: "bold"
              }}

              searchPlaceholderTextColor="grey"
              searchPlaceholder="Search Chats..."
              searchContainerStyle={{borderBottomColor: "grey"}}

              searchTextInputStyle={{borderColor:"grey"}}

              customItemLabelStyle={{
                color: "grey"
              }}

              multiple={true}
              mode="BADGE"
              badgeDotColors={["#5951f5"]}// ["#e76f51", "#00b4d8", "#e9c46a", "#e76f51", "#8ac926", "#00b4d8", "#e9c46a"]
            />
          </Fade>
        </KeyboardAvoidingView>
      </ShiftAway>
      

      <View style={styles.buttonsView}>
        <Button
        autoCapitalize="none"
        style={styles.submitButton}
        title='continue'
        mode="contained"
        // dark='true'
        onPress={onSubmit}>
        <Text style={styles.submitButtonText}>{noShare || selectedChats.length == 0 ? "Finish" : "Share"}</Text>
        </Button>
      </View>

      
      {showNotification &&
        <Portal>
            <Modal visible={showNotification} onDismiss={hideNotification} contentContainerStyle={styles.streakModalContainer}>
              <Text style={styles.modalTitle}>
                You did it!
              </Text>
              <Text style={styles.modalBody} >
              You've completed this journey! Check out our more of our exciting journeys!
              </Text>
              <View style={styles.imageContainer}>
                <Image style={styles.image} source={require("../assets/streakModalIcon.jpg")} />
              </View>
              <View style={styles.modalCompletedOptions}>
                <Button
                autoCapitalize="none"
                style={styles.button}
                title='share'
                mode="contained"
                onPress={onShare}>
                  <Text style={styles.buttonText}>Share</Text>
                </Button>
                <TouchableOpacity onPress={hideNotification}>
                  <Text style={styles.modalQuit}>
                    Not now
                  </Text>
                </TouchableOpacity>
              </View>
            </Modal>
          </Portal> }
    </ScreenWrapper>
  )
}

export default ShareQuest;
// Styles for views, cards, buttons, etc.
const styles = StyleSheet.create({
  title:{
    fontSize: 15,
    color: "#561d70",
    fontWeight: 'bold'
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
    position: "absolute",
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
})
