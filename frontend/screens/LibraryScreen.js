import "react-native-gesture-handler";
import {
    StyleSheet,
    Text,
    Dimensions,
    View,
    SafeAreaView,
    FlatList,
    Alert,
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
import {
    createMaterialTopTabNavigator
} from "@react-navigation/material-top-tabs";
import {LinearGradient} from "expo-linear-gradient";
import {_Button} from "react-native-paper";

// Icons
import {MaterialIcons} from "@expo/vector-icons";
import Icon from "react-native-vector-icons/FontAwesome5";

// Screens
import FeaturedQuests from "./FeaturedQuests";
import FavouriteQuests from "./FavouriteQuests";
import SharedQuests from "./SharedQuests";
import UserQuests from "./UserQuests";

// Components
import QuestCard from "../components/QuestCard";
import JourneyProgressCard from "../components/JourneyProgressCard";
import PlaylistCard from "../components/PlaylistCard";
import UserJourneys from "./UserJourneys";
import DailyQuests from "./DailyQuests";
import History from "./History";

// Networking
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {
    BottomAreaContext,
    BottomAreaContextProvider,
} from "../contexts/LibraryScreenContext";

// React Hooks
import React, {useMemo} from "react";
import {useEffect, useContext, useState} from "react";
import {useFocusEffect, useIsFocused} from "@react-navigation/native";
import {SceneMap} from "react-native-tab-view";
import FavouriteJourneys from "./FavouriteJourneys";
import JourneyTreeComponent from "./journey_components/JourneyDetails";

const Tab = createMaterialTopTabNavigator();
const InnerTab = createMaterialTopTabNavigator();


const LibraryScreen = (props) => {
    const context = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const [activeJourneys, setActiveJourneys] = useState([]);
    const isFocused = useIsFocused();
    const [isLoading, setIsLoading] = useState(true);
    const [snackbarVisible, setSnackbarVisible] = useState(false);
    const [snackbarText, setSnackbarText] = React.useState("");

    const handleRemoval = (id) => {
        const newJourneys = activeJourneys.filter((journey) => journey.id !== id);
        setActiveJourneys(newJourneys);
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
                        style={[styles.streak, {color: currentTheme.accent || "orange"}]}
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

    /*
      Checks if page is loading, displays a loading animation
    */
    if (isLoading) {
        return (
            <SafeAreaView
                style={[styles.container, {backgroundColor: currentTheme.background}]}>
                <View style={{marginTop: 50}}>
                    <ActivityIndicator color={currentTheme.headerTitle}/>
                </View>
            </SafeAreaView>
        );
    }

    const innerTabScreenOptions = (currentTheme) => ({
        screenOptions: ({route}) => ({
            tabBarScrollEnabled: true,
            tabBarContentContainerStyle: {
                paddingLeft: 10,
            },
            tabBarItemStyle: {
                width: "auto",
                justifyContent: "center",
                alignItems: "center",
                marginHorizontal: 4,
                padding: 0,
            },
            tabBarLabel: ({focused}) => (
                <View
                    style={{
                        backgroundColor: focused ? currentTheme.headerTitle : currentTheme.background,
                        paddingHorizontal: 12,
                        paddingVertical: 4,
                        borderRadius: 6,
                        alignItems: "center",
                    }}
                >
                    <Text
                        style={{
                            color: focused ? currentTheme.background : currentTheme.text,
                            fontWeight: "600",
                            fontSize: 13,
                            lineHeight: 16,
                        }}
                    >
                        {route.name}
                    </Text>
                </View>
            ),
            tabBarIndicatorStyle: {
                height: 0,
            },
            tabBarStyle: {
                backgroundColor: currentTheme.background,
                height: 40,
                elevation: 0,
                shadowOpacity: 0,
            },
            headerShown: false,
        }),
    });
    return (
        <BottomAreaContextProvider
            style={{backgroundColor: currentTheme.background}}>
            <Tab.Navigator
                screenOptions={({route}) => ({
                    swipeEnabled: false,
                    tabBarItemStyle: {
                        width: "auto",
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
                    headerShown: false,
                    tabBarLabel: ({focused}) => (
                        <Text
                            style={{
                                fontWeight: "600",
                                color: focused ? currentTheme.headerTitle : currentTheme.text,
                                textTransform: "uppercase",
                            }}
                        >
                            {route.name}
                        </Text>
                    ),
                })}
                optimizationLevel={0}
            >
                <Tab.Screen
                    name="Created"
                    children={(props) => (
                        <InnerTab.Navigator {...innerTabScreenOptions(currentTheme)}>
                            <InnerTab.Screen
                                name="Quests"
                                children={(innerProps) => (
                                    <LibraryScreenIndividual
                                        isCreatedQuests={true}
                                        snackbarVisible={snackbarVisible}
                                        setSnackbarVisible={setSnackbarVisible}
                                        snackbarText={snackbarText}
                                        setSnackbarText={setSnackbarText}
                                        {...props}
                                        {...innerProps}
                                    />
                                )}
                            />
                            <InnerTab.Screen
                                name="Journeys"
                                children={(innerProps) => (
                                    <LibraryScreenIndividual
                                        isCreatedJourneys={true}
                                        snackbarVisible={snackbarVisible}
                                        setSnackbarVisible={setSnackbarVisible}
                                        snackbarText={snackbarText}
                                        setSnackbarText={setSnackbarText}
                                        {...props}
                                        {...innerProps}
                                    />
                                )}
                            />
                        </InnerTab.Navigator>
                    )}
                />
                <Tab.Screen
                    name="Shared"
                    children={(props) => (
                        <InnerTab.Navigator {...innerTabScreenOptions(currentTheme)}>
                            <InnerTab.Screen
                                name="Quests"
                                children={(innerProps) => (
                                    <LibraryScreenIndividual
                                        isSharedQuests={true}
                                        snackbarVisible={snackbarVisible}
                                        setSnackbarVisible={setSnackbarVisible}
                                        snackbarText={snackbarText}
                                        setSnackbarText={setSnackbarText}
                                        {...props}
                                        {...innerProps}
                                    />
                                )}
                            />
                            <InnerTab.Screen
                                name="Journeys"
                                children={() => (
                                    <SafeAreaView style={{
                                        flex: 1,
                                        justifyContent: "center",
                                        alignItems: "center",
                                        backgroundColor: currentTheme.background
                                    }}>
                                        <Text style={{
                                            color: currentTheme.text,
                                            fontSize: 25
                                        }}>Coming Soon!</Text>
                                    </SafeAreaView>
                                )}
                            />
                        </InnerTab.Navigator>
                    )}
                />
                <Tab.Screen
                    name="Favourites"
                    children={(props) => (
                        <InnerTab.Navigator {...innerTabScreenOptions(currentTheme)}>
                            <InnerTab.Screen
                                name="Quests"
                                children={(innerProps) => (
                                    <LibraryScreenIndividual
                                        isFavouriteQuests={true}
                                        snackbarVisible={snackbarVisible}
                                        setSnackbarVisible={setSnackbarVisible}
                                        snackbarText={snackbarText}
                                        setSnackbarText={setSnackbarText}
                                        {...props}
                                        {...innerProps}
                                    />
                                )}
                            />
                            <InnerTab.Screen
                                name="Journeys"
                                children={(innerProps) => (
                                    <LibraryScreenIndividual
                                        isFavouriteJourneys={true}
                                        snackbarVisible={snackbarVisible}
                                        setSnackbarVisible={setSnackbarVisible}
                                        snackbarText={snackbarText}
                                        setSnackbarText={setSnackbarText}
                                        {...props}
                                        {...innerProps}
                                    />
                                )}
                            />
                        </InnerTab.Navigator>
                    )}
                />
                <Tab.Screen
                    name="History"
                    children={(props) => (
                        <History {...props} />
                    )}
                />
            </Tab.Navigator>
        </BottomAreaContextProvider>
    );
};

export default LibraryScreen;

const LibraryScreenIndividual = (props) => {
    const context = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const {updateSharedData} = useContext(BottomAreaContext);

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

    const [favouriteJourneys, setFavouriteJourneys] = useState([]);
    const [createdJourneys, setCreatedJourneys] = useState([]);


    const isFocused = useIsFocused();

    const snackbarVisible = props.snackbarVisible;
    const setSnackbarVisible = props.setSnackbarVisible;
    const snackbarText = props.snackbarText;
    const setSnackbarText = props.setSnackbarText;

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

    const getFeaturedQuests = async () => {
        const response = await context.getFeaturedQuests();
        setAllQuests(response);
    };

    const getUserQuests = async () => {
        if (!props.isCreatedQuests) {
            return;
        }
        // TODO: this should only get user quests not all, temp plaxeholder
        const response = await context.getUserQuests();
        setUserQuests(response);
    };

    const getCreatedJourneys = async () => {
        if (!props.isCreatedJourneys) {
            return;
        }
        // TODO: this should only get user quests not all, temp plaxeholder
        const response = await context.getCreatedJourneys();
        setCreatedJourneys(response);
    };

    const getPlaylistQuests = async () => {
        if (!props.isFavouriteQuests) {
            return;
        }
        const response = await context.getPlaylistQuests();
        setPlaylistQuests(response);
    };

    const getFavouriteJourneys = async () => {
        if (!props.isFavouriteJourneys) {
            return;
        }
        const response = await context.getFavouriteJourneys();
        setFavouriteJourneys(response);
    };

    const getSharedQuests = async () => {
        if (!props.isSharedQuests) {
            return;
        }
        const response = await context.getSharedQuests();
        setSharedQuests(response);
    };

    const dropJourney = async () => {
        const resp = await context.dropJourney(props.journey.id);
        props.handleRemoval(props.journey.id);
    };

    useFocusEffect(
        React.useCallback(() => {
            updateSharedData(props.journey);
            getJourneys();
            getFeaturedQuests();
            getPlaylistQuests();
            getFavouriteJourneys();
            getUserQuests();
            getCreatedJourneys();
            getSharedQuests();
        }, [props.journey])
    );

    const {isPlayground, isPlaylist, isYourQuests, isSharedQuests} = props;

    const {
        isMyJourneys,
        isCreatedJourneys,
        isFavouriteJourneys,
        isMyQuests,
        isCreatedQuests,
        isFavouriteQuests
    } = props;

    const [expandedJourneyId, setExpandedJourneyId] = useState(null);

    // Create dynamic styles inside the component
    const QuestListStyles = StyleSheet.create({
        title: {
            color: currentTheme.headerTitle,
            fontSize: 21,
            marginTop: 10,
            margin: 5,
            alignSelf: "center",
            textAlign: "center",
        },
        title1: {
            color: currentTheme.headerTitle,
            fontSize: 12,
            margin: 5,
            alignSelf: "center",
            textAlign: "center",
        },
    });

    if (
        incompleteQuests.length === 0 &&
        allQuests &&
        allQuests.length === 0 &&
        !isPlaylist &&
        !isYourQuests &&
        !isSharedQuests &&
        !isMyJourneys && !isCreatedJourneys && !isFavouriteJourneys && !isMyQuests && !isCreatedQuests && !isFavouriteQuests
    ) {
        return (
            <SafeAreaView
                style={[styles.container, {backgroundColor: currentTheme.background}]}>
                <View style={styles.noJourneysContainer}>
                    {noJourneys ? (
                        <>
                            <Title style={QuestListStyles.title}>No Active
                                Journeys</Title>
                            <Text style={QuestListStyles.title1}>
                                You can sign-up for a journey in the Home tab.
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
                        <ActivityIndicator/>
                    )}
                </View>
            </SafeAreaView>
        );
    }

    if (!isMyJourneys && !isCreatedJourneys && !isFavouriteJourneys && !isMyQuests && !isCreatedQuests && !isSharedQuests && !isFavouriteQuests) {
        const renderItem = ({item, index}) => {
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
        const Playlist = () => {
            return (<View>
                <PlaylistCard
                    style={styles.container}
                    numUserQuests={playlistQuests?.length}
                    handleButtonPress={() => {
                        props.navigation.navigate("Explore", {
                            screen: 'Explore', params: {
                                screen: 'FavouriteQuests'
                            }
                        })
                    }}
                />
            </View>);

        };
        return (
            <SafeAreaView
                style={[styles.container, {backgroundColor: currentTheme.background}]}>
                <JourneyProgressCard
                    style={styles.container}
                    incompleteJourney={incompleteJourney}
                    completeQuestsNum={completedQuests.length}
                    totalTimeSpent={totalTimeSpent}
                    totalTime={totalTime}
                    dropJourney={dropJourney}
                    startNextQuest={showQuests}
                    expanded={expandedJourneyId === props.journey.id}
                    renderItem={renderItem}
                    incompleteQuests={incompleteQuests}
                    ListFooterComponent={Playlist}
                    // expanded={expanded}
                    onToggleExpand={() =>
                        setExpandedJourneyId(prev => (prev === props.journey.id ? null : props.journey.id))
                    }
                />
            </SafeAreaView>
        );

    } else if (isMyJourneys) {

    } else if (isCreatedJourneys) {
        return (
            <UserJourneys
                navigation={props.navigation}
                journeys={createdJourneys}
                snackbarText={snackbarText}
                setSnackbarText={setSnackbarText}
                snackbarVisible={snackbarVisible}
                setSnackbarVisible={setSnackbarVisible}
                getCreatedJourneys={getCreatedJourneys}
            />
        );
    } else if (isCreatedQuests) {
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
    } else if (isSharedQuests) {
        return (
            <SharedQuests
                navigation={props.navigation}
                sharedQuests={sharedQuests}
                getSharedQuests={getSharedQuests}
                snackbarText={snackbarText}
                setSnackbarText={setSnackbarText}
                snackbarVisible={snackbarVisible}
                setSnackbarVisible={setSnackbarVisible}
            />
        );
    } else if (isFavouriteQuests) {
        return (
            <FavouriteQuests
                navigation={props.navigation}
                playlistQuests={playlistQuests}
                getPlaylistQuests={getPlaylistQuests}
                snackbarText={snackbarText}
                setSnackbarText={setSnackbarText}
                snackbarVisible={snackbarVisible}
                setSnackbarVisible={setSnackbarVisible}
            />
        );
    } else if (isFavouriteJourneys) {
        return (
            <FavouriteJourneys
                navigation={props.navigation}
                journeys={favouriteJourneys}
                getFavouriteJourneys={getFavouriteJourneys}
                snackbarText={snackbarText}
                setSnackbarText={setSnackbarText}
                snackbarVisible={snackbarVisible}
                setSnackbarVisible={setSnackbarVisible}
            />
        );
    }


};

LibraryScreenIndividual.defaultProps = {
    // isPlayground: false,
    isFavouriteQuests: false,
    isFavouriteJourneys: false,
};

const LibraryStillComponent = (props) => {
    const context = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);

    const {journey} = useContext(BottomAreaContext);

    const [isCreatedJourneys, setCreatedJourneys] = useState([]);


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

    const [favouriteJourneys, setFavouriteJourneys] = useState([]);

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

    const getFeaturedQuests = async () => {
        const response = await context.getFeaturedQuests();
        setAllQuests(response);
    };

    const getUserQuests = async () => {
        if (!props.isCreatedQuests) {
            return;
        }
        // TODO: this should only get user quests not all, temp plaxeholder
        const response = await context.getUserQuests();
        setUserQuests(response);
    };

    const getCreatedJourneys = async () => {
        if (!props.isCreatedJourneys) {
            return;
        }
        // TODO: this should only get user quests not all, temp plaxeholder
        const response = await context.getCreatedJourneys();
        setCreatedJourneys(response);
    };

    const getPlaylistQuests = async () => {

        // TODO properly look at props becausse currently props.isPlaylist is never mentioned
        const response = await context.getPlaylistQuests();
        setPlaylistQuests(response);
    };

    const getFavouriteJourneys = async () => {

        // TODO properly look at props becausse currently props.isPlaylist is never mentioned
        const response = await context.getFavouriteJourneys();
        setFavouriteJourneys(response);
    };

    useEffect(() => {
        getJourneys();
        getFeaturedQuests();
        getPlaylistQuests();
        getFavouriteJourneys();
        getUserQuests();
        getCreatedJourneys();
        // getSharedQuests();
    }, [journey]);

    const renderItem = ({item, index}) => {
        return (
            <JourneyTreeComponent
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
                handleJourneyTap={() => {
                    props.navigation.navigate("Quest", {
                        quest: item,
                        journey: null
                    })
                }}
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
                handleButtonPress={() => {
                    props.navigation.navigate("Explore", {
                        screen: 'Explore', params: {
                            screen: 'FavouriteQuests'
                        }
                    })
                }}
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
        </View>);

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
    },
    linearGradient: {
        flex: 1,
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
});
