import "react-native-gesture-handler";
import React, { useState, useRef} from 'react';
import {
  StyleSheet,
  _Text,
  _Button,
  SafeAreaView,
  Image,
  ScrollView,
  View,
  TouchableOpacity,
  Alert,
  Keyboard,
} from "react-native";
import * as Progress from 'react-native-progress';
import { NetworkContext } from "../contexts/Networking";
import { Ionicons } from "@expo/vector-icons";
import {
  Modal,
  Title,
  Paragraph,
  ActivityIndicator,
  Switch,
  Avatar,
  TextInput,
  Text,
  Button,
  ProgressBar,
  Provider as PaperProvider,
} from "react-native-paper";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useContext, useEffect } from "react";
// AsyncStorage for tutorials
import AsyncStorage from "@react-native-async-storage/async-storage";
// Youtube iframe player
import YoutubeIframe from "react-native-youtube-iframe";

export default function Profile({ navigation }) {
  // Context initialization
  const context = useContext(NetworkContext);
  
  // State management conversion
  const [inputNumber, setInputNumber] = useState('');
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const [interests, setInterests] = useState('');

  // variables related to tutorial
  const [showTutorial, setShowTutorial] = useState(false);
  const [disableTutorial, setDisableTutorial] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Youtube iframe
  const onStateChange = useCallback((state) => {
    if (state === "ended") {
      setPlaying(false);
      Alert.alert("video has finished playing!");
    }
  }, []);

  // Youtube iframe
  const togglePlaying = useCallback(() => {
    setPlaying((prev) => !prev);
  }, []);
  
  // Check tutorial status on component mount
  useEffect(() => {
    const checkTutorialStatus = async () => {
      try {
        const value = await AsyncStorage.getItem('@tutorial_seen_profile');
        if (value !== 'true') {
          setShowTutorial(true);
        }
      } catch (e) {
        console.error('Error reading storage:', e);
      }
    };
   
    checkTutorialStatus();
  }, []);
     
  const handleTutorialClose = async () => {
    if (disableTutorial) {
      try {
        await AsyncStorage.setItem('@tutorial_seen_profile', 'true');
      } catch (e) {
        console.error('Error saving setting:', e);
      }
    }
    setShowTutorial(false);
  };   

  // Derived values from context
  const { userInfo, username, isAdmin } = context;
  const phone_number = userInfo.phoneNumber;
  const xp_progress = userInfo.levelXpRequirement === 0 
    ? 0 
    : userInfo.xpCarryover / userInfo.levelXpRequirement;
  
  // Data fetching methods
  const getUserInterests = useCallback(async () => {
    try {
      const resp = await context.getUserInterests();
      if (resp.length === 0) {
        setInterests("");
        return;
      }
      setInterests("You are interested in " + resp.join(', '));
    } catch (error) {
      console.error("Error fetching interests:", error);
    }
  }, [context]);

  // Phone number handling
  const addPhoneNumber = useCallback(async () => {
    console.log('Phone number submitted:', inputNumber);
    try {
      await context.setUserNumber(inputNumber);
      await context.getUserMeta();
      console.log('Number saved successfully');
      setInputNumber(''); // Clear input after successful submission
    } catch (error) {
      console.error('Error saving phone number:', error);
      Alert.alert('Error', 'Failed to save phone number');
    }
  }, [context, inputNumber]);

  // Keyboard handling
  const handleKeyboardDismiss = useCallback(() => {
    console.log('Keyboard dismissed');
    if (inputNumber) {
      addPhoneNumber();
    }
  }, [inputNumber, addPhoneNumber]);

  // Lifecycle management with useEffect
  useEffect(() => {
    // Initial data fetch
    context.getUserMeta();
    getUserInterests();

    // Keyboard listeners
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      handleKeyboardDismiss
    );

    return () => {
      keyboardDidHideListener.remove();
    };
  }, [context, getUserInterests, handleKeyboardDismiss]);

  return (
    <LinearGradient
      colors={["#cef5ef", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
      style={styles.linearGradient}
    >
      <SafeAreaView style={styles.container}>
        <ScrollView>
          <View style={styles.header}>
            <Avatar.Text
              size={60}
              style={styles.avatar}
              label={`${userInfo.firstname?.charAt(0)}${userInfo.lastname?.charAt(0)}`}
            />
          </View>
          
          <View style={styles.body}>
            <View style={styles.bodyContent}>
              <Text style={styles.name}>
                {userInfo.firstname} {userInfo.lastname}
              </Text>

              <View style={styles.xpContainer}>
                <Text style={styles.lvlText}>LVL {userInfo.level}</Text>
                {/* <ProgressBar
                  style={styles.xpProgressBar}
                  progress={xp_progress}
                ></ProgressBar> */}
                <Progress.Bar 
                        style={styles.xpProgressBar}
                        progress={xp_progress} 
                        color={"rgba(86, 29, 112, 1)"} 
                        width={280}
                        height={25}
                />

                <Text style={styles.xpText}>
                  XP: {userInfo.xpCarryover}/{userInfo.levelXpRequirement}
                </Text>
              </View>

              <Text style={styles.description1}>
                Welcome to your personal space.
              </Text>
              <Text style={styles.description2}>How has your day been?</Text>

              {(!userInfo.phoneNumber || userInfo.phoneNumber === -1) && (
                <TextInput
                  style={styles.button1}
                  value={inputNumber}
                  onChangeText={setInputNumber}
                  keyboardType="numeric"
                  placeholder={showPlaceholder ? "ENTER PHONE NUMBER" : ""}
                  placeholderTextColor="#FFFFFF"
                  onFocus={() => setShowPlaceholder(false)}
                  onBlur={() => !inputNumber && setShowPlaceholder(true)}
                  onSubmitEditing={addPhoneNumber}
                  maxLength={10}
                  returnKeyType="done"
                  enablesReturnKeyAutomatically={true}
                />
              )}

              {/* Navigation buttons */}
              {isAdmin && (
                  <TouchableOpacity
                    style={styles.buttonContainer}
                    onPress={() => navigate("Manage Journeys")}
                  >
                    <Text>Manage Journeys</Text>
                  </TouchableOpacity>
              )}

              <Button
                style={styles.button1}
                mode="contained"
                onPress={() => navigation.navigate("Edit Profile")}
              >
                <Text style={styles.buttonText1}>Edit Profile</Text>
              </Button>

              <Button
                autoCapitalize="none"
                style={styles.button1}
                title="continue"
                mode="contained"
                // dark='true'
                onPress={() => navigation.navigate("History")}
              >
                <Text style={styles.buttonText1}> Quest History </Text>
              </Button>

              <Button
                autoCapitalize="none"
                style={styles.button2}
                title="continue"
                mode="contained"
                // dark='true'
                onPress={() => navigation.navigate("Video Tutorials")}
              >
                <Text style={styles.buttonText1}> Video Tutorials </Text>
              </Button>

              <Button
                autoCapitalize="none"
                style={styles.button2}
                title="continue"
                mode="contained"
                // dark='true'
                onPress={() => navigation.navigate("Interest Survey")}
              >
                <Text style={styles.buttonText1}> Define Interests </Text>
              </Button>

              <Button
                autoCapitalize="none"
                style={styles.button2}
                title="continue"
                mode="contained"
                // dark='true'
                // TODO: change navigation
                onPress={() => navigation.navigate("See Lifetime Stats")}
              >
                <Text style={styles.buttonText2}> See Lifetime Stats </Text>
              </Button>

              <Button
                autoCapitalize="none"
                style={styles.button2}
                title="achievements"
                mode="contained"
                // dark='true'
                // TODO: change navigation
                onPress={() => navigation.navigate("Achievements")}
              >
                <Text style={styles.buttonText2}> Achievements </Text>
              </Button>


              <Button
                style={styles.button2}
                mode="contained"
                onPress={context.signOut}
              >
                <Text style={styles.buttonText2}>Sign Out</Text>
              </Button>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={showTutorial}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.tutorialContainer}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={handleTutorialClose}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>            

            <Text style={styles.tutorialTitle}>
              Here's a video demonstrating how Profile works! 🗺️
            </Text>

            <View>
              <YoutubeIframe
                height={180}
                play={playing}
                videoId={"iyBXCwARW7k"}
                onChangeState={onStateChange}
              />
            </View>

            <View style={styles.switchContainer}>
              <Switch
                value={disableTutorial}
                onValueChange={setDisableTutorial}
              />
              <Text style={styles.switchText}>Don't show this again</Text>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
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
  linearGradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    marginVertical: 10,
  },
  header: {
    flex: 0.5,
    marginBottom: "10%",
  },
  avatar: {
    flex: 1,
    width: 70,
    height: 95,
    backgroundColor: "#e0fff0",
    borderRadius: 60,
    borderWidth: 4,
    borderColor: "#3c1e63",
    alignSelf: "center",
    resizeMode: "cover",
    marginTop: "10%",
  },
  body: {
    flex: 2,
  },
  bodyContent: {
    alignItems: "center",
  },
  name: {
    fontSize: 28,
    color: "#3c1e63",
    fontWeight: "bold",
  },
  info: {
    fontSize: 16,
    color: "#22AAAA",
  },
  phoneInput: {
    marginTop: 20,
    width: 200,
    paddingHorizontal: 5,
    fontSize: 16, 
    borderRadius: 5, 
    marginTop: 20, 
    color: '#FFFFFF', 
    textAlign: "center",
    backgroundColor: '#6200ee'
  },
  description1: {
    fontSize: 16,
    color: "#696969",
    textAlign: "center",
  },
  description2: {
    fontSize: 16,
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
    marginTop: 10,
    marginBottom: 10,
    marginLeft: "15%",
    marginRight: "15%",
  },
  xpProgressBar: {
    height: 25,
    borderRadius: 10,
  },
  lvlText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#3c1e63",
  },
  xpText: {
    color: "#3c1e63",
  },
  tutorialContainer: {
    marginLeft: 8,
    marginRight: 8,
    backgroundColor: 'white',
    padding: 25,
    borderRadius: 15,
    width: '95%',
    // Shadow for iOS
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    // Elevation for Android
    elevation: 5,
    position: 'relative',
  },
  tutorialTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    marginTop: 15, 
    color: '#5f3596',
    textAlign: 'center',
  },
  tutorialText: {
    fontSize: 16,
    color: '#333333', // Explicit text color
    lineHeight: 24,
    marginBottom: 24,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 8,
  },
  switchText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#5f3596', // Purple to match theme
    fontWeight: '500',
  },
  closeButton: {
    position: 'absolute',
    top: 8,
    right: 10,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    padding: 8,
    zIndex: 1,
  },
  closeButtonText: {
    fontSize: 36,
    color: '#666',
    lineHeight: 24,
    lineHeight: 34,
    fontWeight: '300',
  },
});