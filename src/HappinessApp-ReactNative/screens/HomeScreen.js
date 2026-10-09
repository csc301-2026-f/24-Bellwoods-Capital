import "react-native-gesture-handler";
import {
  StyleSheet,
  Text,
  Dimensions,
  View,
  SafeAreaView,
  FlatList,
  Alert,
  Switch,
  ScrollView,
} from "react-native";
import {
  Title,
  Button,
  ActivityIndicator,
  Snackbar,
  Modal,
  Portal,
  DefaultTheme,
} from "react-native-paper";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { LinearGradient } from "expo-linear-gradient";
import { _Button } from "react-native-paper";

// Icons
import { MaterialIcons } from "@expo/vector-icons";
import Icon from "react-native-vector-icons/FontAwesome5";

// Screens
import Playground from "./Playground";
import Playlist from "./Playlist";
import SharedQuests from "./SharedQuests";
import UserQuests from "./UserQuests";

// Components
import QuestCard from "../components/QuestCard";
import JourneyProgressCard from "../components/JourneyProgressCard";
import PlaylistCard from "../components/PlaylistCard";

// Networking
import { NetworkContext } from "../contexts/Networking";
import {
  BottomAreaContext,
  BottomAreaContextProvider,
} from "../contexts/HomeScreenContext";

// React Hooks
import React, { useMemo } from "react";
import { useEffect, useContext, useState, useCallback, useRef } from "react";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { SceneMap } from "react-native-tab-view";

// AsyncStorage for tutorials
import AsyncStorage from "@react-native-async-storage/async-storage";

// Touchable Opacity
import { TouchableOpacity } from 'react-native';

// Youtube iframe player
import YoutubeIframe from "react-native-youtube-iframe";

const Tab = createMaterialTopTabNavigator();

const HomeScreen = (props) => {
  const context = useContext(NetworkContext);
  const [activeJourneys, setActiveJourneys] = useState([]);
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
        const value = await AsyncStorage.getItem('@tutorial_seen');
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
        await AsyncStorage.setItem('@tutorial_seen', 'true');
      } catch (e) {
        console.error('Error saving setting:', e);
      }
    }
    setShowTutorial(false);
  };     

  const handleRemoval = (id) => {
    const newJourneys = activeJourneys.filter((journey) => journey.id !== id);
    setActiveJourneys(newJourneys);

    // if (props.route.name === id && newJourneys.length > 0) {
    //   props.navigation.navigate(newJourneys[0].name); 
    // } else if (newJourneys.length === 0) {
    //   props.navigation.navigate("Journeys"); 
    // }

  };

  // when user focuses on ExploreScreen, get the current active journeys
  useEffect(() => {
    if (
      props.route.params !== undefined &&
      props.route.params.newJourney !== undefined
    ) {
      const newJourney = props.route.params.newJourney;
      setIsLoading(true);
      props.route.params.newJourney = undefined;
    }

    async function getJourneys() {
      const active = await context.getActiveJourneys();
      if (active !== null) {
        for (var i = 0; i < active.length; i++) {
          const result = await context.checkCompleteJourney(active[i].id);
          if (result !== null && result.response == "true") {
            context.finishJourney(active[i].id);
          }
        }
        var incomplete = await context.getActiveJourneys();
        setActiveJourneys(incomplete);
        setIsLoading(false);
      }
    }

    getJourneys();
    getStreak();
  }, [isFocused]);

  async function getStreak() {
    if (context.streak === null) {
      await context.getStreak();
      return;
    }

    const streak = context.streak["streak"];

    /*
      This is for streak display and management.
    */
    props.navigation.setOptions({
      headerLeft: () =>
        streak >= 0 ? (
          <Text
            style={styles.streak}
            onPress={() => {
              setSnackbarText(
                "This is how many consecutive days you've done quests. Keep it up!"
              );
              setSnackbarVisible(true);
              setTimeout(() => setSnackbarVisible(false), 10000);
            }}
          >
            🔥 {streak}
          </Text>
        ) : null,
    });
  }

  useEffect(() => {
    getStreak();
  }, [context.streak]);

  /*
    Checks if page is loading, displays a loading animation
  */
  if (isLoading) {
    return (
      <LinearGradient
        colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
        style={styles.linearGradient}
      >
        <SafeAreaView style={styles.container}>
          <View style={{ marginTop: 50 }}>
            <ActivityIndicator />
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <BottomAreaContextProvider>      
      <LinearGradient
        colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
        style={styles.linearGradient}
      >
        <SafeAreaView style={{flex: 1}}>
          <Text style={styles.myJourneysText}>My Journeys </Text>
          <View 
            style={{height: 270, width:Dimensions.get("window").width}} // progress card height + tab height + padding
          >
            <Tab.Navigator
               //forces re render everytime length changes

              screenOptions={{
                tabBarScrollEnabled: true,

                tabBarItemStyle: {
                  width: "auto",
                  alignItems: "flex-start",
                },

                tabBarIndicatorStyle: {
                  backgroundColor: "#5f3596",
                },

                tabBarStyle: {
                  backgroundColor: "transparent",  
                  elevation: 0, 
                  shadowOpacity: 0,     
                  maxHeight: 40   
                },

                headerShown: false,
              }}

              initialLayout={{
                width: Dimensions.get("window").width,
              }}

              // important to maintain transparent background of Tab Screens
              sceneContainerStyle={{ backgroundColor: "transparent", flex: 1 }}
              optimizationLevel={0}
            >
              {activeJourneys?.length === 0 && (
                <Tab.Screen
                  name="Journeys"
                  children={(props) => (
                    <HomeScreenIndividual
                      snackbarVisible={snackbarVisible}
                      setSnackbarVisible={setSnackbarVisible}
                      snackbarText={snackbarText}
                      setSnackbarText={setSnackbarText}
                      {...props}
                    />
                  )}
                />
              )}
              {activeJourneys.map((journey, index) => (
                <Tab.Screen
                  key={index}
                  name={journey.name}
                  children={(props) => (
                    <HomeScreenIndividual
                      journey={journey}
                      handleRemoval={handleRemoval}
                      snackbarVisible={snackbarVisible}
                      setSnackbarVisible={setSnackbarVisible}
                      snackbarText={snackbarText}
                      setSnackbarText={setSnackbarText}
                      style={{ backgroundColor: "transparent" }}
                      {...props}
                    />
                  )}
                />
              )
              
              )}
            </Tab.Navigator>
          </View>
          <HomeStillComponent
            handleRemoval={handleRemoval}
            snackbarVisible={snackbarVisible}
            setSnackbarVisible={setSnackbarVisible}
            snackbarText={snackbarText}
            setSnackbarText={setSnackbarText}
            {...props}
          />
        </SafeAreaView>
      </LinearGradient>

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
              Here's a video demonstrating how Home Screen works! 🗺️
            </Text>

            <View>
              <YoutubeIframe
                height={180}
                play={playing}
                videoId={"p0U0PtTb8QI"}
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

    </BottomAreaContextProvider>
  );
};

export default HomeScreen;

const HomeScreenIndividual = (props) => {
  const context = useContext(NetworkContext);
  const { updateSharedData } = useContext(BottomAreaContext);

  const [allQuests, setAllQuests] = useState([]);
  const [userQuests, setUserQuests] = useState([]);
  const [playlistQuests, setPlaylistQuests] = useState([]);
  const [sharedQuests, setSharedQuests] = useState([]);
  const [completedQuests, setCompletedQuests] = useState([]);
  const [incompleteQuests, setIncompleteQuests] = useState([]);
  const [incompleteJourney, setIncompleteJourney] = useState([]); // This is a list of journeys in progress
  const [noJourneys, setNoJourneys] = useState(false);
  const [completeNum, setCompleteNum] = useState(-1);
  const [showModal, setShowModal] = useState(false);

  const isFocused = useIsFocused();

  const totalTimeSpent = useMemo(() => {
    if (completedQuests) {
      return completedQuests.reduce((accumulator, currentValue) => {
        return accumulator + currentValue.estimated_time;
      }, 0);
    }
    return 0;
  }, [completedQuests]);

  const totalTime = useMemo(() => {
    if (incompleteJourney?.quests) {
      return incompleteJourney.quests.reduce((accumulator, currentValue) => {
        return accumulator + currentValue.estimated_time;
      }, 0);
    }
    return 0;
  }, [completedQuests]);

  const getJourneys = async () => {
    if (props.isPlayground || props.isPlaylist) {
      return;
    }
    const active = await context.getActiveJourneys();
    if (active !== null) {
      for (var i = 0; i < active.length; i++) {
        const result = await context.checkCompleteJourney(active[i].id);
        if (result.response == "true") {
          context.finishJourney(active[i].id);
        }
      }
    }
    const journey = props.journey;
    if (journey === undefined) {
      setNoJourneys(true);
      return;
    }
    // ['data']
    const journeyProgress = await context.getJourneyProgress(journey.id);

    setIncompleteJourney(journey);

    let incompleteQuests = [];
    let completedQuests = [];

    journeyProgress.forEach((quest) => {
      if (quest.completed) {
        completedQuests.push(quest);
      } else {
        incompleteQuests.push(quest);
      }
    });

    setCompletedQuests(completedQuests);
    setCompleteNum(completedQuests.length);
    setIncompleteQuests(incompleteQuests);
  };

  const {expanded, showQuests} = useContext(BottomAreaContext);

  const handleJourneyTap = (quest, cant_be_done) => {
    var len1 = [];
    if (cant_be_done) {
      Alert.alert(
        "Please complete quest one or two!",
        "We hope you enjoy these insightful quests! ",
        [
          {
            text: "Close",
            style: "cancel",
          },
        ]
      );
    } else {
      for (var i = 0; i < incompleteQuests.length; i++) {
        len1.push(incompleteQuests[i].id);
      }
      if (len1.includes(quest.id)) {
        props.navigation.navigate("Quest", {
          quest: quest,
          journey: incompleteJourney,
        });
      }
    }
  };

  const getAllQuests = async () => {
    if (!props.isPlayground) {
      return;
    }
    const response = await context.getAllQuests();
    setAllQuests(response);
  };

  const getUserQuests = async () => {
    if (!props.isYourQuests) {
      return;
    }
    // TODO: this should only get user quests not all, temp plaxeholder
    const response = await context.getUserQuests();
    // const response = await context.getAllQuests();

    // temporarily comment out console.log
    // console.log(response)
    setUserQuests(response);
  };

  const getPlaylistQuests = async () => {
    if (!props.isPlaylist) {
      return;
    }
    const response = await context.getPlaylistQuests();
    setPlaylistQuests(response);
  };

  const getSharedQuests = async () => {
    if (!props.isSharedQuests) {
      return;
    }
    const response = await context.getSharedQuests();
    setSharedQuests(response);
  };

  const dropJourney = async () => {
    Alert.alert(
      "Journey Removed",
      `You have successfully dropped ${props.journey.name}.`,
      [{ text: "OK" }]
    );

    
    const resp = await context.dropJourney(props.journey.id);
    props.handleRemoval(props.journey.id);
  };

  // useEffect(() => {
  //   const updateData = async () => {
  //     try {
  //       await updateSharedData(props.journey);
  //       console.log("Data updated successfully!");
  //     } catch (error) {
  //       console.error("Error updating data:", error);
  //     }
  //   };

  //   updateData();

  //   getJourneys();
  //   getAllQuests();
  //   getPlaylistQuests();
  //   getUserQuests();
  //   getSharedQuests();

  //   // console.log(props.journey.id);

  // }, [isFocused]);

  // useEffect(() => {
  //     updateSharedData(props.journey);
  //     getJourneys();
  //     getAllQuests();
  //     getPlaylistQuests();
  //     getUserQuests();
  //     getSharedQuests();
  // }, [props.navigation.isFocused()]);

  useFocusEffect(
    React.useCallback(() => {
      updateSharedData(props.journey);
      getJourneys();
      getAllQuests();
      // getPlaylistQuests();
      // getUserQuests();
      // getSharedQuests();
    }, [props.journey])
  );

  // const renderItem = ({item , index}) => {
  //   return (
  //       <QuestCard
  //           item={item}
  //           index={index}
  //           handleJourneyTap={handleJourneyTap}
  //           setSnackbarText={setSnackbarText}
  //           setSnackbarVisible={setSnackbarVisible}
  //       />
  //   )
  // };

  //const { name } = this.props.route.params; // Get name from params which comes from the navigate function from LogIn.js
  const { isPlayground, isPlaylist, isYourQuests, isSharedQuests } = props;
  console.log(isPlayground)
  if (
    incompleteQuests.length == 0 &&
    allQuests &&
    allQuests.length == 0 &&
    !isPlaylist &&
    !isYourQuests &&
    !isSharedQuests
  ) {
    return (
      <SafeAreaView style={styles.container}>       
        <View style={styles.noJourneysContainer}>
          {noJourneys ? (
            <>
              <Title style={QuestListStyles.title}>No Active Journeys</Title>
              <Text style={QuestListStyles.title1}>
                You can sign-up for a journey in the Journeys tab.
              </Text>
              <Button
                autoCapitalize="none"
                style={styles.viewJourneysButton}
                mode="contained"
                onPress={() => props.navigation.navigate("Journey")}
              >
                View Journeys
              </Button>
            </>
          ) : (
            <ActivityIndicator />
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (!isPlayground && !isPlaylist && !isYourQuests && !isSharedQuests) {
    return (
      <SafeAreaView style={styles.container}>
        <JourneyProgressCard
          style={styles.container}
          incompleteJourney={incompleteJourney}
          completeQuestsNum={completedQuests.length}
          totalTimeSpent={totalTimeSpent}
          totalTime={totalTime}
          dropJourney={dropJourney}
          startNextQuest={showQuests}
          expanded={expanded}
        />
      </SafeAreaView>
    );
  }
  
};

// ExploreScreenIndividual.defaultProps = {
//   isPlayground: false,
//   isPlaylist: false,
// };

const HomeStillComponent = (props) => {
  const context = useContext(NetworkContext);

  const { journey } = useContext(BottomAreaContext);

  const [allQuests, setAllQuests] = useState([]);
  const [userQuests, setUserQuests] = useState([]);
  const [playlistQuests, setPlaylistQuests] = useState([]);
  const [sharedQuests, setSharedQuests] = useState([]);
  const [completedQuests, setCompletedQuests] = useState([]);
  const [incompleteQuests, setIncompleteQuests] = useState([]);
  const [incompleteJourney, setIncompleteJourney] = useState([]); // This is a list of journeys in progress
  const [noJourneys, setNoJourneys] = useState(false);
  const [completeNum, setCompleteNum] = useState(-1);
  const [showModal, setShowModal] = useState(false);

  const snackbarVisible = props.snackbarVisible;
  const setSnackbarVisible = props.setSnackbarVisible;
  const snackbarText = props.snackbarText;
  const setSnackbarText = props.setSnackbarText;

  const isFocused = useIsFocused();

  const getJourneys = async () => {
    try {
      if (props.isPlayground || props.isPlaylist) {
        return;
      }
      const active = await context.getActiveJourneys();
      if (active !== null) {
        for (var i = 0; i < active.length; i++) {
          const result = await context.checkCompleteJourney(active[i].id);
          if (result.response == "true") {
            context.finishJourney(active[i].id);
          }
        }
      }
  
      if (journey === undefined) {
        setNoJourneys(true);
        return;
      }
      // ['data']
      const journeyProgress = await context.getJourneyProgress(journey.id);
  
      setIncompleteJourney(journey);
  
      let incompleteQuests = [];
      let completedQuests = [];
  
      //for each
      journeyProgress.forEach((quest) => {
        if (quest.completed) {
          completedQuests.push(quest);
        } else {
          incompleteQuests.push(quest);
        }
      });
  
      setCompletedQuests(completedQuests);
      setCompleteNum(completedQuests.length);
      setIncompleteQuests(incompleteQuests);
    } catch (error) {
      console.error("Error fetching journeys:", error);
    }
  };

  const handleJourneyTap = (quest, cant_be_done) => {
    var len1 = [];
    if (cant_be_done) {
      Alert.alert(
        "Please complete quest one or two!",
        "We hope you enjoy these insightful quests! ",
        [
          {
            text: "Close",
            style: "cancel",
          },
        ]
      );
    } else {
      for (var i = 0; i < incompleteQuests.length; i++) {
        len1.push(incompleteQuests[i].id);
      }
      if (len1.includes(quest.id)) {
        props.navigation.navigate("Quest", {
          quest: quest,
          journey: incompleteJourney,
        });
      }
    }
  };

  const getAllQuests = async () => {
    if (!props.isPlayground) {
      return;
    }
    const response = await context.getAllQuests();
    setAllQuests(response);
  };

  const getUserQuests = async () => {
    if (!props.isYourQuests) {
      return;
    }
    // TODO: this should only get user quests not all, temp plaxeholder
    const response = await context.getUserQuests();
    // const response = await context.getAllQuests();

    // temporarily comment out console.log
    // console.log(response)
    setUserQuests(response);
  };

  const getPlaylistQuests = async () => {
    
    // TODO properly look at props becausse currently props.isPlaylist is never mentioned
    // if (!props.isPlaylist) {
    //   console.log("Ded");
    //   return;
    // }
    const response = await context.getPlaylistQuests();
    setPlaylistQuests(response);
  };

  const getSharedQuests = async () => {
    if (!props.isSharedQuests) {
      return;
    }
    const response = await context.getSharedQuests();
    setSharedQuests(response);
  };

  useEffect(() => {
    getJourneys();
    getAllQuests();
    getPlaylistQuests();
    getUserQuests();
    // getSharedQuests();
  }, [journey]);

  const renderItem = ({ item, index }) => {
    return (
      <QuestCard
        item={item}
        index={index}
        handleJourneyTap={handleJourneyTap}
        setSnackbarText={setSnackbarText}
        setSnackbarVisible={setSnackbarVisible}
      />
    );
  };

  const renderPlaylist = ({item}) => {
    return (
      <QuestCard
        item={item}
        index={1}
        handleJourneyTap={() => {props.navigation.navigate("Quest", {quest: item, journey: null })}}
        setSnackbarText={setSnackbarText}
        setSnackbarVisible={setSnackbarVisible}
        isPlaylist={true}
      />
    );
  }

  const Playlist = () => {
    return (<View>
      <PlaylistCard
        style={styles.container}
        numUserQuests={playlistQuests?.length}
        handleButtonPress={() => {props.navigation.navigate("Explore", {screen: 'Explore', params: {
          screen: 'Playlist' 
        }} )}}
      />

      {/* TODO Uncommenting this line  will allow us to display the quests but leads to other bugs in: */}
      {/* Swapping to other Journeys, Explore Page tabs not loading, Journey not loading, Visual glitch with one quest */}
      {/* Replacing it with a Regular View does not fix the issue */}

      {/* <FlatList
        // nestedScrollEnabled
        data={playlistQuests.slice(0, 3)}
        keyExtractor = {(item) => item.name}
        renderItem={renderPlaylist}
      /> */}
    </View> );
  
  };

  const {expanded} = useContext(BottomAreaContext);
  return (
    <View style={{flex: 1}}>
      <FlatList
        overScrollMode="never"
        bounces={false}
        // nestedScrollEnabled //disable this
        data={expanded && incompleteQuests}
        renderItem={renderItem}
        ListFooterComponent={Playlist}
        keyExtractor={(item, index) => index.toString()}
      />
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        action={{
          label: "Dismiss",
          onPress: () => setSnackbarVisible(false),
        }}
      >
        {snackbarText}
      </Snackbar>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },

  myJourneysText: {
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 10,
    marginLeft: 15,
    // marginBottom: 10,
    textAlign: "left",
  },

  journeyButton: {
    width: 200,
    marginRight: 40,
    marginLeft: 40,
    marginTop: 10,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: "transparent",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
  },
  noJourneysContainer: {
    marginTop: 50,
    flex: 1,
    alignItems: "center",
    backgroundColor: "transparent",
  },
  viewJourneysButton: {
    marginTop: 20,
    borderRadius: 50,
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
    // alignItems: "center",
  },
  buttonContainer: {
    flexDirection: "row",
  },
  button1: {
    marginTop: 20,
    marginBottom: 20,
    width: 150,
  },
  button2: {
    marginTop: 20,
    marginLeft: 15,
    marginBottom: 20,
    width: 150,
  },
  button3: {
    marginVertical: 10,
    width: "70%",
    alignSelf: "center",
    position: "absolute",
    bottom: 10,
  },
  button4: {
    marginVertical: 10,
    width: "70%",
    alignSelf: "flex-end",
    position: "absolute",
  },
  buttonText1: {
    color: "white",
    fontSize: 8,
  },
  buttonText2: {
    color: "white",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 8,
  },
  buttonText3: {
    color: "white",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 15,
  },
  streak: {
    marginLeft: 10,
    fontWeight: "bold",
  },
  history: {
    marginRight: 10,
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
    color: '#5f3596',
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
