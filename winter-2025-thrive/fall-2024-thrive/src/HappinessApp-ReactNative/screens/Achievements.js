import React from "react";
import { useState, useEffect, useContext, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
    StyleSheet,
    Text,
    SafeAreaView,
    ScrollView,
    View,
    TouchableOpacity,
    _Button,
    FlatList,
    Alert,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { NetworkContext } from "../contexts/Networking";
import { Card } from "react-native-paper";
import {
    Entypo,
    MaterialCommunityIcons,
    FontAwesome5,
    MaterialIcons,
    Ionicons,
  } from "@expo/vector-icons";

export default function Achievements() {
    const networkContext = useContext(NetworkContext);

    // Object that looks like:
    // {"description": "Complete 1 quests", "progress": 0, "threshold": 1, "title": "Greenhorn"}
    let [achievementObjects, setAchievementObjects] = useState([]); 

    useFocusEffect(useCallback(() => {
        // This code below runs every time we visit this page
        let getAllAchievements = async() => {
            let allAchievements = await networkContext.getAllAchievements();
            console.log(allAchievements);
            setAchievementObjects(allAchievements);
        }

        getAllAchievements();
     }, []));
    
    return (
        <LinearGradient
                colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                locations={[0, 0.6, 0.75, 0.9]}
                style={styles.linearGradient}
                >
            <SafeAreaView>
                <ScrollView>
                        {achievementObjects.map((achievement) => 
                        <Achievement 
                            key={achievement.title}
                            achievementTitle={achievement.title}
                            achievementSubtitle={achievement.description}
                            achievementIsDone={achievement.progress >= achievement.threshold}
                            achievementProgress={achievement.progress}
                            achievementProgressTotal={achievement.threshold}/>
                        )}
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const FinishedAchievementIcon = () => {
    return (
        <View>
            {/*<FontAwesome5 name="trophy" size={30} iconStyle={styles.finishedAchievementIcon} />*/}
            <Ionicons name="trophy" size={36} iconStyle={styles.finishedAchievementIcon} color={"gold"} />
            {/*<Ionicons name="trophy-outline" size={36} iconStyle={styles.finishedAchievementIcon} color="gold" />*/}
        </View>
    );
}

const UnfinishedAchievementIcon = () => {
    return <Ionicons name="trophy-outline" size={36} color="black" />;
}

const AchievementProgress = ({progressValue, total}) => {
    return (
        <View style={styles.achievementProgressText}>
            <Text>{progressValue.toString() + "/" + total.toString()}</Text>
        </View>
    ); 
}

const Achievement = ({achievementTitle, achievementSubtitle, achievementIsDone, achievementProgress, achievementProgressTotal}) => {
    return (
        <Card style={achievementIsDone ? styles.finishedAchievementCard : styles.unfinishedAchievementCard} mode={ "elevated" }>
            <Card.Title
                title={achievementTitle}
                titleStyle={styles.achievementTitle}
                subtitleStyle={{fontSize: 14, flexWrap: "wrap" }}
                subtitleNumberOfLines={2}
                subtitle={achievementSubtitle}
                left={() => {
                    return achievementIsDone ? <FinishedAchievementIcon /> : <UnfinishedAchievementIcon />;
                }} 
                right={() => {
                    return <AchievementProgress progressValue={achievementProgress} total={achievementProgressTotal} />
                }}>
            </Card.Title>
        </Card>
    );
}

/**
 * A helper function that sends an Alert to the user that they've acquired each Achievement in newAchievements.
 * @param newAchievements: a list of Achievements. Each will be mentioned in the Alert's message. 
 */
function alertOfAchievements(newAchievements) {
    let title;
    let msg;
    if (newAchievements.length === 1) {
        title = "You've completed an achievement!";
        msg = "You've completed the achievement " + newAchievements[0].title + "!"
    } else {
        // This case: newAchievements.length > 1
        let newAchievementsTitles = "";
        for (let i = 0; i < newAchievements.length; i++) {
            let achievement = newAchievements[i];
            if (i === newAchievements.length - 1) {
                newAchievementsTitles = newAchievementsTitles + "and ";
                newAchievementsTitles = newAchievementsTitles + achievement.title;
            } else {
                newAchievementsTitles = newAchievementsTitles + achievement.title + ", ";
            }
        }
        title = "You've completed " + newAchievements.length.toString() + " achievements!";
        msg = "You've completed the achievements " + newAchievementsTitles + "!"
    }

    Alert.alert(
        title,
        msg,
        [
            { text: "Awesome!" },
        ]
    );
}

/**
 * Does a diff between oldAchievements and newAchievements and finds any achievements that were incomplete in
 * oldAchievements but are now complete in currAchievements.
 * It then notifies the user of these newly completed achievements.
 * Returns nothing.
 * @param {*} oldAchievements 
 * @param {*} currAchievements 
 */
export function notifyOfNewlyCompletedAchievements(oldAchievements, currAchievements) {
    let newAchievements = [];

    for (let i = 0; i < currAchievements.length; i++) {
        let newAchievement = currAchievements[i];
        let oldAchievement = oldAchievements[i];
        let newVersionofAchievementIsCompleted = newAchievement.progress >= newAchievement.threshold;
        let oldVersionOfAchievementWasCompleted = oldAchievement.progress >= oldAchievement.threshold;

        if (!oldVersionOfAchievementWasCompleted && newVersionofAchievementIsCompleted) {
            // This achievement wasn't completed before we incremented, but now it's completed after we incremented.
            // Therefore, this achievement must be new.
            newAchievements.push(newAchievement);
        }
    }

    if (newAchievements.length == 0) {
        return;
    }

    alertOfAchievements(newAchievements);
}

/**
 * An alternative approach to notifyOfNewlyCompletedAchievements.
 * This function should be called after some kind of Achievement-specific action is taken by the user (e.g. completing a quest).
 * The caller will pass in one or more incrementor functions for the statistic that changed, this function will 
 * call each of the passed in functions, and 
 * then this function will check for any new achievements that occurred because of this statistic changing.
 * If a new Achievement is gained, this function will then notify the user.
 * @argument networkContext: A NetworkContext, needed for calls to the backend.
 * @argument listOfAsyncIncrementorFunctions: A list of async functions that increment a statistic in response to an action the user just took.
 */
export async function incrementStatisticsAndNotifyOfNewAchievements(networkContext, listOfAsyncIncrementorFunctions) {
    // Idea: First, fetch all achievements before incrementing any UserStatistics
    let oldVersionOfAllAchievements = await networkContext.getAllAchievements();

    // Now, we increment the statistics that the caller wanted.
    for (let incrementorFunction of listOfAsyncIncrementorFunctions) {
        await incrementorFunction();
    }

    // The UserStatistics object in the backend has now changed due to the incrementorFunction() calls. 
    // We can now compare our list of achievements and extract the ones that didn't exist before.
    let newVersionOfAllAchievements = await networkContext.getAllAchievements();

    let newAchievements = [];

    // Precondition: Assume that networkContext.getAllAchievements() always returns items in the same order.
    for (let i = 0; i < newVersionOfAllAchievements.length; i++) {
        let newAchievement = newVersionOfAllAchievements[i];
        let oldAchievement = oldVersionOfAllAchievements[i];
        let newVersionofAchievementIsCompleted = newAchievement.progress >= newAchievement.threshold;
        let oldVersionOfAchievementWasCompleted = oldAchievement.progress >= oldAchievement.threshold;

        if (!oldVersionOfAchievementWasCompleted && newVersionofAchievementIsCompleted) {
            // This achievement wasn't completed before we incremented, but now it's completed after we incremented.
            // Therefore, this achievement must be new.
            newAchievements.push(newAchievement);
        }
    }

    if (newAchievements.length == 0) {
        return;
    }

    alertOfAchievements(newAchievements);
}

const styles = StyleSheet.create({
    linearGradient: {
        flex: 1,
    },
    container: {
        flex: 2,
    },
    finishedAchievementIcon: {
        color: "#EEBC1D",
        marginLeft: 10,
    },
    achievementProgressText: {
        marginRight: 20,
    },
    finishedAchievementCard: {
        paddingTop: 10,
        paddingBottom: 10,
        borderTopWidth: 1,
        borderColor: "gray",
        backgroundColor: "rgba(152, 251, 152, 0.5)",
    },
    unfinishedAchievementCard: {
        paddingTop: 10,
        paddingBottom: 10,
        borderTopWidth: 1,
        borderColor: "gray",
        backgroundColor: "white",
    },
    achievementTitle: {
        color: "#561d70"
    }
});