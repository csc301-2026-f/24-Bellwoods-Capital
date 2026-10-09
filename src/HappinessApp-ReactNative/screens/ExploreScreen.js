import "react-native-gesture-handler";
import React, { useMemo } from "react";
import {
  StyleSheet,
  Text,
  Dimensions,
  View,
  SafeAreaView,
  FlatList,
  Alert,
  ScrollView,
  TouchableOpacity,
} from "react-native";

import {
  MaterialIcons,
} from "@expo/vector-icons";

import Playground from "./Playground";
import Playlist from "./Playlist";
import SharedQuests from "./SharedQuests";
import QuestCard from "../components/QuestCard";
import { Title, Button, ActivityIndicator, Snackbar, Modal, Portal, Switch } from "react-native-paper";
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';

import { NetworkContext } from "../contexts/Networking";
import { LinearGradient } from 'expo-linear-gradient';
import {_Button} from 'react-native-paper';
import Icon from 'react-native-vector-icons/FontAwesome5'
import { useEffect, useContext, useState, useCallback } from "react";
import { useIsFocused } from "@react-navigation/native";

import UserQuests from './UserQuests'
// AsyncStorage for tutorials
import AsyncStorage from "@react-native-async-storage/async-storage";
// Youtube iframe player
import YoutubeIframe from "react-native-youtube-iframe";

const Tab = createMaterialTopTabNavigator();

const ExploreScreen = (props) => {
  const context = useContext(NetworkContext);
  const isFocused = useIsFocused();
  const [isLoading, setIsLoading] = useState(true);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarText, setSnackbarText] = React.useState("");

  // variables related to tutorial
  const [showTutorial, setShowTutorial] = useState(false);
  const [disableTutorial, setDisableTutorial] = useState(false);
  const [playing, setPlaying] = useState(false);

  const onStateChange = useCallback((state) => {
    if (state === "ended") {
      setPlaying(false);
      Alert.alert("video has finished playing!");
    }
  }, []);

  const togglePlaying = useCallback(() => {
    setPlaying((prev) => !prev);
  }, []);
  
  // Check tutorial status on component mount
  useEffect(() => {
    const checkTutorialStatus = async () => {
      try {
        const value = await AsyncStorage.getItem('@tutorial_seen_explore');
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
        await AsyncStorage.setItem('@tutorial_seen_explore', 'true');
      } catch (e) {
        console.error('Error saving setting:', e);
      }
    }
    setShowTutorial(false);
  };   

  useEffect(() => {
    async function initialize() {
      try {
        setIsLoading(true); // Start the loading state
  
        // Safely call getStreak
        await getStreak();
      } catch (error) {
        console.error("Error during initialization of Explore page:", error);
      } finally {
        setIsLoading(false); // End the loading state no matter what
      }
    }
  
    initialize();
  }, [isFocused]);
  
  async function getStreak() {
    if (context.streak === null) {
      await context.getStreak();
      return;
    }

    const streak = context.streak['streak'];
  }

  // Async get streak statistic when streak changes
  useEffect(() => {
    getStreak();
  }, [context.streak]);

  /*
    Checks if page is loading, displays a loading animation
  */
  if (isLoading) {
    return (
      <LinearGradient
      colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
      style={styles.linearGradient}
    >
    <SafeAreaView style={styles.container}>
      <View style={{ marginTop: 50 }}>
          <ActivityIndicator/>
      </View>
    </SafeAreaView>
    </LinearGradient>
    );
  }


  
  return (
    <View style={styles.container}>
      {/* Background Gradient - Preserve original structure */}
      <LinearGradient
        colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
        style={styles.background}
      />

      {/* Main Content - Unchanged */}
      {isLoading ? (
        <SafeAreaView style={styles.loadingContainer}>
          <ActivityIndicator/>
        </SafeAreaView>
      ) : (
        <View style={styles.content}>
          <Tab.Navigator 
            initialRouteName="Playlist"
            screenOptions={
            { 
              tabBarScrollEnabled: true,
              tabBarItemStyle: {
                width: 'auto',
                alignItems: 'flex-start',
              },
              tabBarIndicatorStyle: {
                backgroundColor: "#5f3596",
              },
              headerShown: false,
            }}
            
            initialLayout={{
              width: Dimensions.get('window').width
            }}
            >
            <Tab.Screen name="Playlist" children={(props) => <ExploreScreenIndividual isPlaylist={true} 
                snackbarVisible={snackbarVisible} 
                setSnackbarVisible={setSnackbarVisible} 
                snackbarText={snackbarText} 
                setSnackbarText={setSnackbarText} 
                {...props} />} />
              <Tab.Screen name="Your Quests" children={(props) => <ExploreScreenIndividual isYourQuests={true} 
                snackbarVisible={snackbarVisible} 
                setSnackbarVisible={setSnackbarVisible} 
                snackbarText={snackbarText} 
                setSnackbarText={setSnackbarText} 
                {...props} />} />
            <Tab.Screen name="Shared Quests" children={(props) => <ExploreScreenIndividual isSharedQuests={true}
                snackbarVisible={snackbarVisible}
                setSnackbarVisible={setSnackbarVisible}
                snackbarText={snackbarText}
                setSnackbarText={setSnackbarText}
                {...props} />} />

            <Tab.Screen name="Playground" children={(props) => <ExploreScreenIndividual isPlayground={true} 
                snackbarVisible={snackbarVisible} 
                setSnackbarVisible={setSnackbarVisible} 
                snackbarText={snackbarText} 
                setSnackbarText={setSnackbarText}
                {...props} />} />
          </Tab.Navigator>
        </View>
      )}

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
              Here's a video demonstrating how Explore works! 🗺️
            </Text>

            <View>
              <YoutubeIframe
                height={180}
                play={playing}
                videoId={"czRAm6I8WcQ"}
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

    </View>
  );
};

export default ExploreScreen;

const ExploreScreenIndividual = (props) => {
  const context = useContext(NetworkContext);

  const [allQuests, setAllQuests] = useState([]);
  const [userQuests, setUserQuests] = useState([]);
  const [playlistQuests, setPlaylistQuests] = useState([]);
  const [sharedQuests, setSharedQuests] = useState([]);
  const [completedQuests, setCompletedQuests] = useState([]);
  const [incompleteQuests, setIncompleteQuests] = useState([]);
  const [completeNum, setCompleteNum] = useState(-1);
  const [showModal, setShowModal] = useState(false);

  const snackbarVisible = props.snackbarVisible;
  const setSnackbarVisible = props.setSnackbarVisible;
  const snackbarText = props.snackbarText;
  const setSnackbarText = props.setSnackbarText;

  const isFocused = useIsFocused();

  const totalTimeSpent = useMemo(() => {
    if (completedQuests) {
      return completedQuests.reduce((accumulator, currentValue) => {
        return accumulator + currentValue.estimated_time
      }, 0)
    }
    return 0
  }, [completedQuests])

 
  const getAllQuests = async() =>{
    if (!props.isPlayground) {
      return;
    }
    const response = await context.getAllQuests();
    setAllQuests(response);
  }

  const getUserQuests = async() =>{
    if (!props.isYourQuests) {
      return;
    }
    // TODO: this should only get user quests not all, temp plaxeholder
    const response = await context.getUserQuests();
    // const response = await context.getAllQuests();
    console.log(response)
    setUserQuests(response);
  }
  

  const getPlaylistQuests = async () => {
    if (!props.isPlaylist) {
      return;
    }
    const response = await context.getPlaylistQuests();
    setPlaylistQuests(response);
  }

  const getSharedQuests = async () => {
    if (!props.isSharedQuests) {
      return;
    }
    const response = await context.getSharedQuests();
    setSharedQuests(response);
  }


  useEffect(() => {
    getAllQuests();
    getPlaylistQuests();
    getUserQuests();
    getSharedQuests();
  }, [isFocused]);

  const renderItem = ({item , index}) => {
    return (
        <QuestCard
            item={item}
            index={index}
            setSnackbarText={setSnackbarText}
            setSnackbarVisible={setSnackbarVisible}
        />
    )
  };
  
    //const { name } = this.props.route.params; // Get name from params which comes from the navigate function from LogIn.js
    const { isPlayground, isPlaylist, isYourQuests, isSharedQuests } = props;
    

    if (incompleteQuests.length == 0 && allQuests && allQuests.length == 0 && !isPlaylist && !isYourQuests && !isSharedQuests) {
        return (
          <LinearGradient
            colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
            style={styles.linearGradient}
          >
          <SafeAreaView style={styles.container}>
            <Snackbar
                visible={snackbarVisible}
                onDismiss={() => setSnackbarVisible(false)}
                action={{
                    label: 'Dismiss',
                    onPress: () => setSnackbarVisible(false),
                }}
            >
                {snackbarText}
            </Snackbar>
          </SafeAreaView>
          </LinearGradient>
        );
    };

    if(!isPlayground && !isPlaylist && !isYourQuests && !isSharedQuests){
      return (
        <LinearGradient
            colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
            style={styles.linearGradient}
        >
        <SafeAreaView style={styles.container}>
            <View style={MIStyles.MIContainer}>
              <FlatList
                nestedScrollEnabled
                data={incompleteQuests}
                renderItem={renderItem}
                keyExtractor={(item, index) => index.toString()}
              />
            </View>
            <Snackbar
                visible={snackbarVisible}
                onDismiss={() => setSnackbarVisible(false)}
                action={{
                    label: 'Dismiss',
                    onPress: () => setSnackbarVisible(false),
                }}
            >
                {snackbarText}
            </Snackbar>
        </SafeAreaView>
        </LinearGradient>
      );
    }else if(isPlaylist){
      return (
        <Playlist
            navigation={props.navigation}
            playlistQuests={playlistQuests}
            getPlaylistQuests={getPlaylistQuests}
            snackbarText={snackbarText}
            setSnackbarText={setSnackbarText}
            snackbarVisible={snackbarVisible}
            setSnackbarVisible={setSnackbarVisible}
        />
    );
    }
    else if(isPlayground){
      return (
        <Playground
            navigation={props.navigation}
            allQuests={allQuests}
            snackbarText={snackbarText}
            setSnackbarText={setSnackbarText}
            snackbarVisible={snackbarVisible}
            setSnackbarVisible={setSnackbarVisible}
        />
    );
  }
  else if (isYourQuests) {
    return (
      <UserQuests
          navigation={props.navigation}
          quests={userQuests}
          snackbarText={snackbarText}
          setSnackbarText={setSnackbarText}
          snackbarVisible={snackbarVisible}
          setSnackbarVisible={setSnackbarVisible}
          getUserQuests={getUserQuests}
      />
  );
  }
  else if (isSharedQuests) {
    return (
      <SharedQuests
          navigation={props.navigation}
          sharedQuests={sharedQuests}
          snackbarText={snackbarText}
          setSnackbarText={setSnackbarText}
          snackbarVisible={snackbarVisible}
          setSnackbarVisible={setSnackbarVisible}
      />
  );
  }
}

ExploreScreenIndividual.defaultProps = {
  isPlayground: false,
  isPlaylist : false,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },

  greenline: {
    backgroundColor: "transparent",
    height: 10,
    width: "100%",
    position: "absolute",
  },

  heading: {
    fontSize: 30,
    color: "#918573",
    textAlign: "center",
    margin: 20,
    // fontFamily: "Comfortaa",
  },
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
  buttonContainer: {
    flexDirection: "row"
  },
  button1:{
    marginTop: 20,
    marginBottom: 20,
    width: 150,
  },
  button2:{
    marginTop: 20,
    marginLeft: 15,
    marginBottom: 20,
    width: 150
  },
  button3:{
    marginVertical: 10,
    width: "70%",
    alignSelf: "center",
    position: "absolute",
    bottom: 10
  },
  button4:{
    marginVertical: 10,
    width: "70%",
    alignSelf: "flex-end",
    position: "absolute",
  },
  buttonText1:{
    color: "white",
    fontSize: 8
  },
  buttonText2:{
    color: "white",
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 8
  },
  buttonText3:{
    color: "white",
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 15
  },
  streak: {
    marginLeft: 10,
    fontWeight: "bold",
  },
  history: {
    marginRight: 10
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

const QuestListStyles = StyleSheet.create({
  title: {
    color: "#561d70",
    fontSize: 21,
    marginTop: 10,
    margin: 5,
    alignSelf: "center",
    textAlign: "center",
  },
  title1: {
    color: "#561d70",
    fontSize: 12,
    margin: 5,
    alignSelf: "center",
    textAlign: "center",
  },
});


const cardStyles = StyleSheet.create({
  cardContainer: {
    margin: 10,
    padding: 5,
    shadowRadius: 10,
    backgroundColor: "transparent",
    elevation: 4,
    minWidth: "90%",
  },
});

const MIStyles = StyleSheet.create({
  MIContainer: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "transparent",
  },
  MITextContainer: {
    marginHorizontal: 10,
    marginTop: 10,
  },
  MIDescriptionText: {
    fontSize: 20,
    textAlign: "center",
  },
  MIPicture: {
    width: "100%",
    height: 200,
  },
  MIPictureContainer: {
    flexDirection: "row",
    justifyContent: "center",
    margin: 10,
  },
  MIButtonContainer: {
    // justifyContent: "center",
    marginBottom: 15,
    flex: 1,
    justifyContent: "flex-end",
  },
  MIButton: {
    borderWidth: 1,
    borderRadius: 10,
    borderColor: "#561d70",
  },

});