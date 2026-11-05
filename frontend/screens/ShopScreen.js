import "react-native-gesture-handler";
import {
    StyleSheet,
    Text,
    Dimensions,
    View,
    SafeAreaView
} from "react-native";
import {
    ActivityIndicator
} from "react-native-paper";
import {
    createMaterialTopTabNavigator
} from "@react-navigation/material-top-tabs";
import {LinearGradient} from "expo-linear-gradient";
import {_Button} from "react-native-paper";

// Components
import ShopItemCard from "../components/ShopItemCard";

// Networking
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {
    BottomAreaContext,
    BottomAreaContextProvider,
} from "../contexts/LibraryScreenContext";

// React Hooks
import React from "react";
import {useEffect, useContext, useState} from "react";
import {useIsFocused} from "@react-navigation/native";

const Tab = createMaterialTopTabNavigator();
const InnerTab = createMaterialTopTabNavigator();

const ShopScreen = (props) => {
    const context = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    // const [activeJourneys, setActiveJourneys] = useState([]);
    const isFocused = useIsFocused();
    const [isLoading, setIsLoading] = useState(true);
    const [snackbarVisible, setSnackbarVisible] = useState(false);
    const [snackbarText, setSnackbarText] = React.useState("");

    const tempQuest = [{
        "description": "Go for a walk as long or as short as you like. If you can preferably in a park or more nature filled setting. Notice as many pleasant things around you as possible. –The smell of the grass, the sound of dogs barking, the reflection off the snow, the warmth of the sun. Try to really soak and savor these pleasures. If you notice your mind wandering from your present surroundings gently bring your attention back to the present. If it's impractical to get into nature walking around your block will do. It's surprising how many lovely things there are in our every day settings once we turn our mind to them. Set an alarm on your phone for however long you'd like to engage in this exercise and don't touch your phone until the alarm goes off. The idea is to be present with your surroundings. This quest checks a lot of boxes. It serves to get us moving and spending time outdoors. It is a gratitude as well as mindfulness exercise. The objective is train ourselves to aim our attention where we choose and to take in all the wonderful things around us rather than taking them for granted or failing to notice them at all. Afterwards write down a couple things you noticed or thought about while on the walk.\"",
        "difficulty": 4,
        "estimated_time": 12,
        "explanation": "This quest checks a lot of boxes. It serves to get us moving and spending time outdoors. It is a gratitude as well as mindfulness exercise. The objective is train ourselves to aim our attention where we choose and to take in all the wonderful things around us rather than taking them for granted or failing to notice them at all. Lastly turning our attention to positive things around us a great way to calm ourselves and reduce stress.",
        "id": 20,
        "instructions": "Go for a walk as long or as short as you like. If you can preferably in a park or more nature filled setting. Set an alarm on your phone for however long you'd like to engage in this exercise and don't touch your phone until the alarm goes off. The idea is to be present with your surroundings. Notice as many pleasant things around you as possible. –The smell of the grass, the sound of dogs barking, the reflection off the snow, the warmth of the sun. Try to really soak and savor these pleasures. If you notice your mind wandering from your present surroundings gently bring your attention back to the present. If it's impractical to get into nature walking around your block will do. It's surprising how many lovely things there are in our every day settings once we turn our mind to them. Afterwards write down a couple things you noticed or thought about while on the walk.",
        "media": "https://res.cloudinary.com/dtyallqlp/image/upload/v1/media/assets/Savouring_Walk_zxz2ip",
        "name": "Savoring Walk",
        "numeric_description": null,
        "numeric_unit": null,
        "score": 24.543602392038213,
        "survey_question": "",
        "tags": ["gratitude", "mindfulness", "health", "outdoors", "movement", "savor"],
        "video": ""
    }];

    const [lockedQuests, setLockedQuests] = useState([]);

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

        async function getLockedQuests() {
            const locked = await context.getLockedQuests();
            setLockedQuests(locked);
            setIsLoading(false);
        }

        getLockedQuests();
        context.getCoins();
    }, [isFocused]);

    useEffect(() => {
        const coins = context.coins;

        /*
          This is for coins display and management.
        */
        props.navigation.setOptions({
            headerLeft: () =>
                coins >= 0 ? (
                    <Text
                        style={[styles.streak, {color: currentTheme.accent || "gold"}]}
                        onPress={() => {
                            setSnackbarText(
                                "This is how many coins you have. You can use them to unlock quests! Complete quests to earn coins!"
                            );
                            setSnackbarVisible(true);
                            setTimeout(() => setSnackbarVisible(false), 10000);
                        }}
                    >
                        🪙 {coins}
                    </Text>
                ) : null,
        });
    }, [context.coins, currentTheme, props.navigation]);

    const handleQuestPurchased = (questId) => {
        setLockedQuests((quests) => quests.filter((quest) => quest.id !== questId));
    };

    /*
      Checks if page is loading, displays a loading animation
    */
    if (isLoading) {
        return (
            <SafeAreaView style={[styles.container, {backgroundColor: currentTheme.background}]}>
                <View style={{marginTop: 50}}>
                    <ActivityIndicator color={currentTheme.headerTitle}/>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <BottomAreaContextProvider>
            <Tab.Navigator
                initialRouteName="Quests"
                screenOptions={({route}) => ({
                    tabBarScrollEnabled: true,
                    tabBarItemStyle: {
                        width: 'auto',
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
                    headerShown: false,
                    tabBarLabel: ({focused}) => (
                        <Text
                            style={{
                                fontWeight: '600',
                                color: focused ? currentTheme.headerTitle : currentTheme.text,
                                textTransform: 'uppercase',
                            }}
                        >
                            {route.name}
                        </Text>
                    ),
                })}
                initialLayout={{width: Dimensions.get('window').width}}
            >
                <Tab.Screen
                    name="Quests"
                    children={(props) => (
                        <>
                            <ShopItemCard
                                navigation={props.navigation}
                                quests={lockedQuests}
                                onQuestPurchased={handleQuestPurchased}
                                snackbarVisible={snackbarVisible}
                                setSnackbarVisible={setSnackbarVisible}
                                snackbarText={snackbarText}
                                setSnackbarText={setSnackbarText}
                                isCreatedQuests={true}
                                handleButtonPress={() => console.log("Quest submitted!")}
                            />
                        </>
                    )}
                />
            </Tab.Navigator>
        </BottomAreaContextProvider>
    );
};

export default ShopScreen;

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
        textShadowColor: 'rgba(0,0,0,0.3)',
        textShadowRadius: 1,
    },
    history: {
        marginRight: 10,
    },
});

// Note: These StyleSheets are not currently used in the component
// If they're needed, they should be moved inside the component and use currentTheme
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
