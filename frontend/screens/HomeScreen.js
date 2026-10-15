import "react-native-gesture-handler";
import React, {useEffect, useContext, useState} from "react";
import {
    StyleSheet,
    Dimensions,
    SafeAreaView,
    View
} from "react-native";
import {ActivityIndicator} from "react-native-paper";
import {
    createMaterialTopTabNavigator
} from "@react-navigation/material-top-tabs";
import {useIsFocused} from "@react-navigation/native";

import FeaturedQuests from "./FeaturedQuests";
import FeaturedJourneys from "./FeaturedJourneys";
import DailyQuests from "./DailyQuests";
import HiddenQuests from "./HiddenQuests";
import {ActiveJourneys} from "./ActiveJourneys";
import {Text} from "react-native";
import {NetworkContext} from "../contexts/Networking";
import {BottomAreaContextProvider} from "../contexts/LibraryScreenContext";
import { ThemeContext } from "../contexts/ThemeContext";

const Tab = createMaterialTopTabNavigator();

const HomeScreen = () => {
    const context = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const isFocused = useIsFocused();

    const [activeJourneys, setActiveJourneys] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [snackbarVisible, setSnackbarVisible] = useState(false);
    const [snackbarText, setSnackbarText] = useState("");
    const [allQuests, setAllQuests] = useState([]);

    const getAllQuests = async () => {
        if (!allQuests.length) {
            const quests = await context.getFeaturedQuests();
            setAllQuests(quests);
        }
    };

    const handleRemoval = (id) => {
        setActiveJourneys((prev) => prev.filter((journey) => journey.id !== id));
    };

    const getJourneys = async () => {
        const active = await context.getActiveJourneys();
        if (active) {
            for (let journey of active) {
                const result = await context.checkCompleteJourney(journey.id);
                if (result?.response === "true") {
                    await context.finishJourney(journey.id);
                }
            }
            const incomplete = await context.getActiveJourneys();
            setActiveJourneys(incomplete);
        }
    };

    const getStreak = async () => {
        if (context.streak === null) {
            await context.getStreak();
        }
    };

    useEffect(() => {
        async function initialize() {
            if (
                (context.journeys && context.journeys.length > 0) &&
                (context.streak != null) &&
                (context.allQuests && context.allQuests.length > 0)
            ) {
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            try {
                await getStreak();
                await getJourneys();
                await getAllQuests();
            } catch (error) {
                console.error("Error initializing Home screen:", error);
            } finally {
                setIsLoading(false);
            }
        }
        initialize();
    }, []);

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            alignItems: "center",
            backgroundColor: currentTheme.background,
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
    });

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={{marginTop: 50}}>
                    <ActivityIndicator color={currentTheme.headerTitle}/>
                </View>
            </SafeAreaView>
        );
    }
    const hasActiveJourneys = activeJourneys && activeJourneys.length > 0;

    return (
        <BottomAreaContextProvider>
            <Tab.Navigator
                initialRouteName={hasActiveJourneys ? "Active" : "Quests"}
                screenOptions={({route}) => ({
                    tabBarScrollEnabled: true,
                    tabBarItemStyle: {
                        width: "auto",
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
                                fontWeight: "600",
                                color: focused ? currentTheme.headerTitle : currentTheme.text,
                                textTransform: "uppercase",
                            }}
                        >
                            {route.name}
                        </Text>
                    ),
                })}
                initialLayout={{width: Dimensions.get("window").width}}
            >
                {hasActiveJourneys && (
                    <Tab.Screen
                        name="Active"
                        children={(props) => (
                            <ActiveJourneys
                                navigation={props.navigation}
                                journeys={activeJourneys}
                                handleRemoval={handleRemoval}
                                snackbarVisible={snackbarVisible}
                                setSnackbarVisible={setSnackbarVisible}
                                snackbarText={snackbarText}
                                setSnackbarText={setSnackbarText}
                            />
                        )}
                    />
                )}
                <Tab.Screen
                    name="Quests"
                    children={(props) => (
                        <FeaturedQuests
                            navigation={props.navigation}
                            allQuests={allQuests}
                            allJourneys={context.journeys || []}
                            snackbarText={snackbarText}
                            setSnackbarText={setSnackbarText}
                            snackbarVisible={snackbarVisible}
                            setSnackbarVisible={setSnackbarVisible}
                        />
                    )}
                />
                <Tab.Screen
                    name="Journeys"
                    children={(props) => <FeaturedJourneys {...props} />}
                />
                <Tab.Screen
                    name="Ai Quests"
                    children={(props) => <DailyQuests {...props} />}
                />

                {!hasActiveJourneys && (
                    <Tab.Screen
                        name="Active"
                        children={(props) => (
                            <ActiveJourneys
                                navigation={props.navigation}
                                journeys={activeJourneys}
                                handleRemoval={handleRemoval}
                                snackbarVisible={snackbarVisible}
                                setSnackbarVisible={setSnackbarVisible}
                                snackbarText={snackbarText}
                                setSnackbarText={setSnackbarText}
                            />
                        )}
                    />
                )}
                <Tab.Screen
                    name="Hidden Quests"
                    children={(props) => <HiddenQuests {...props} />}
                />
            </Tab.Navigator>
        </BottomAreaContextProvider>
    );
};

export default HomeScreen;
