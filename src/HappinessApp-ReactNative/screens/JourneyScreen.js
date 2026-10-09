import "react-native-gesture-handler";
import React from "react";
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  Alert,
  FlatList,
  TouchableOpacity, 
  Image, 
  Share,
  ImageBackground,
  Dimensions,
  Switch
} from "react-native";
import { useState, useEffect, useContext, useCallback } from "react";
import JourneyIconComponent from "./journey_components/JourneyIcon";
import JourneyPopupComponent from "./journey_components/JourneyPopup";
import JourneyTreeComponent from "./journey_components/JourneyTree";
import { NetworkContext } from "../contexts/Networking";
import { Card, Modal, Portal, Title, Paragraph, Button, ActivityIndicator } from "react-native-paper";
import { LinearGradient } from 'expo-linear-gradient';

// AsyncStorage for tutorials
import AsyncStorage from "@react-native-async-storage/async-storage";

// Youtube iframe player
import YoutubeIframe from "react-native-youtube-iframe";

// import style from "react-native-password-strength-meter/src/style";
// import { RevealFromBottomAndroid } from "@react-navigation/stack/lib/typescript/src/TransitionConfigs/TransitionPresets";
// import { Autocomplete } from "@react-google-maps/api";


export default function JourneyScreen(props) {
  const context = useContext(NetworkContext);
  const [allJourneys, setAllJourneys] = useState([]);
  const [activeJourneys, setActiveJourneys] = useState([]);
  const [showIcons, setShowIcons] = useState(true);
  const [selectedJourney, setSelectedJourney] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  const [streak, setStreak] = useState(null);
  const [showStreak, setShowStreak] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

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
        const value = await AsyncStorage.getItem('@tutorial_seen_journey');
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
        await AsyncStorage.setItem('@tutorial_seen_journey', 'true');
      } catch (e) {
        console.error('Error saving setting:', e);
      }
    }
    setShowTutorial(false);
  };   

  const getJourneys = useCallback(async () => {
    await context.getJourneys();
    setAllJourneys(context.journeys);
    setIsLoading(false);
    setIsLoaded(true);
  }, [context]);

  const getStreak = useCallback(async () => {
    await context.getStreak();
    setStreak(context.streak["streak"]);
  }, [context]);

  const hideStreak = useCallback(() => {
    setShowStreak(false);
  }, []);

  const openJourneyDetails = (item) => {
    props.navigation.navigate("JourneyTree", { journey: item });
  };

  const onShare = async () => {
    try {
      const result = await Share.share({
        title: 'Thrive Happiness App',
        message: 'I just hit a 1 day streak on the Happiness Thrive App! Check it out and add me as a buddy!'
      });
    } catch (error) {
      alert(error.message);
    }
  };

  const handleJourney = (journey) => {
    setSelectedJourney(journey);
    setShowPopup(true);
  };

  const handlePopup = () => {
    setShowPopup(false);
  };

  const handleBack = () => {
    setShowIcons(true);
    setShowPopup(false);
  };

  useEffect(() => {
    // Fetch immediately on mount and on focus
    const unsubscribe = props.navigation.addListener("focus", getJourneys);
    getJourneys(); // Initial fetch
    getStreak();
    return () => {
      unsubscribe?.();
    };
  }, [getJourneys, getStreak, props.navigation]);

  const renderItem = ({ item }) => (
    <Card style={JourneyStyles.cardContainer} onPress={() => openJourneyDetails(item)}>
      {item.media && (
        <ImageBackground source={{ uri: item.media }} style={styles.bgimage}>
        </ImageBackground>
      )}
      <Card.Content>
        <Text style={styles.title}>{item.name}</Text>
        <Paragraph style={styles.paragraph} numberOfLines={3}>{item.description}</Paragraph>
      </Card.Content>
      <Card.Actions style={{ margin: 0, padding: 0, justifyContent: "flex-end" }}>
        <TouchableOpacity style={styles.moreButton} onPress={() => openJourneyDetails(item)}>
          <Text style={styles.refreshText}>  </Text>
          <Text style={styles.moreButtonText}>TAP TO SEE MORE</Text>
        </TouchableOpacity>
      </Card.Actions>
    </Card>
  );

  if (showIcons) {
    return (
      <LinearGradient
        colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
        style={styles.linearGradient}
      >
        {isLoading ? (
          <SafeAreaView style={styles.container}>
            <View style={{ marginTop: 50 }}>
              <ActivityIndicator/>
            </View>
          </SafeAreaView>
        ) : (
          <SafeAreaView
            style={[
              styles.container,
              !showPopup
                ? { backgroundColor: "transparent" }
                : { backgroundColor: "#b4d6c5" },
            ]}
          >
            <FlatList
              nestedScrollEnabled
              data={context.journeys}
              keyExtractor={(item) => item.name}
              renderItem={renderItem}
              style={{paddingTop: 10}}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No journeys available</Text>
              }
            />
          </SafeAreaView>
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
                Here's a video demonstrating how Journeys works! 🗺️
              </Text>

              <View>
                <YoutubeIframe
                  height={180}
                  play={playing}
                  videoId={"8RG1T_jVQzA"}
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
  } else {
    return (
      <JourneyTreeComponent
        journey={selectedJourney}
        navigation={props.navigation}
        onBack={handleBack}
      />
    );
  }
}

// Journey styles
const JourneyStyles = StyleSheet.create({
  cardContainer: {
    minWidth: "85%",
    margin: 10,
    padding: 10,
    shadowRadius: 15,
    backgroundColor: "#edf7f5",
    elevation: 10,
    borderRadius: 10,
  },
});

// Journey Objects that will be used to get passed around
const journeyGratitude = {
  id: 0,
  name: "Graditude",
  quests: [
    {
      name: "Practice graditude",
      directions: "Write 5 things you are grateful for right now",
    },
    {
      name: "Meditate",
      directions: "Close your eyes for 2-5 mins",
    },
  ],
  image: require("../assets/journey_icons/gratitude_icon.png"),
  description: "Learn to appreciate the finer things in life.",
};

const journeyExercise = {
  id: 1,
  name: "Exercise",
  quests: [
    {
      name: "Cardio",
      directions: "Go for a walk around the block",
    },
    {
      name: "Stretch",
      directions: "Try touching your toes for a minute",
    },
  ],
  image: require("../assets/journey_icons/exercise_icon.png"),
  description: "Improve your health through physical exercise.",
};

const journeyKindness = {
  id: 2,
  name: "Kindness",
  quests: [
    {
      name: "Pay it forward",
      directions: "Do a kind deed for someone you care about",
    },
    {
      name: "Helping hand",
      directions: "Offer to help someone who might not expect it",
    },
  ],
  image: require("../assets/journey_icons/kindness_icon.png"),
  description: "Draw others closer to you through kindness.",
};

const journeyMindfulness = {
  id: 3,
  name: "Mindfulness",
  quests: [
    {
      name: "Deep breathing",
      directions: "Inhale for 10 seconds, exhale for 10 seconds, 5 times",
    },
    {
      name: "Surroundings",
      directions: "Take in and appreciate your surroundings for 30 seconds",
    },
  ],
  image: require("../assets/journey_icons/mindfulness_icon.png"),
  description: "Live in the present.",
};

const journeyOptimism = {
  id: 4,
  name: "Optimism",
  quests: [
    {
      name: "Learn from the best",
      directions: "Watch an episode of spongebob",
    },
    {
      name: "Brighter future",
      directions: "Visualize positive goals for the future",
    },
  ],
  image: require("../assets/journey_icons/optimism_icon.png"),
  description: "Achieve positive results through thinking positively.",
};

const journeyProductivity = {
  id: 5,
  name: "Productivity",
  quests: [
    {
      name: "Planning",
      directions: "Make a todo list",
    },
    {
      name: "Chip away",
      directions: "Start a project you may have been putting off for a while",
    },
  ],
  image: require("../assets/journey_icons/productivity_icon.png"),
  description: "Develop good work habits.",
};

const journeyRelationships = {
  id: 6,
  name: "Relationships",
  quests: [
    {
      name: "Get out there",
      directions: "Download tinder",
    },
    {
      name: "Go for it bro",
      directions: "Send that DM",
    },
  ],
  image: require("../assets/journey_icons/relationships_icon.png"),
  description: "Work on developing closer bonds with people.",
};

const journeySleep = {
  id: 7,
  name: "Sleep",
  quests: [
    {
      name: "Recharge",
      directions: "Take a 20 minute nap",
    },
    {
      name: "Schedule",
      directions: "Sleep 8 hours tonight",
    },
  ],
  image: require("../assets/journey_icons/sleep_icon.png"),
  description: "Go through the day feeling energized.",
};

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
    fontSize: 14, 
    color: "#561d70", 
    fontWeight: 'bold',
    marginBottom: 5,
    marginRight: 5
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
  bgimage: {
    height: Dimensions.get('window').width / 2.5,
    flex: 1,
    margin: -10,
    marginBottom: 10,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    overflow: 'hidden'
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
})

