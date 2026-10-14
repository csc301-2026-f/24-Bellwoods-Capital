import React, { useContext, useState, useEffect } from "react";
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    SafeAreaView,
} from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "@react-navigation/native";

import StatisticsCard from "../components/StatisticsCard";

export default function UserStatistics() {
    const isFocused = useIsFocused();
    const networkContext = useContext(NetworkContext);

    const [isLoading, setIsLoading] = useState(true);
    const [questsNames, setQuestNames] = useState([]);
    const [recentQuestsNames, setRecentQuestNames] = useState([]);
    const [avgRating, setAvgRating] = useState(0);
    const [totalCountQuests, setTotalCountQuests] = useState(0);
    const [longestStreak, setLongestStreak] = useState(0);

    async function getAllQuests() {
        const data = await networkContext.getMostCompletedQuests(5);
        const recentData = await networkContext.getMostCompletedQuests(5, 7);

        if (data.length > 0) setQuestNames(data);
        if (recentData.length > 0) setRecentQuestNames(recentData);
    }

    async function getRatings() {
        const data = await networkContext.getAvgRating();
        if (data) {
            setAvgRating(Math.round(data.avg * 100) / 100);
            setTotalCountQuests(data.cnt);
        }
    }

    async function getStreak() {
        const data = await networkContext.getStreak(true);
        setLongestStreak(data.longest_streak);
    }

    async function getStatistics() {
        await getAllQuests();
        await getRatings();
        await getStreak();
        setIsLoading(false);
    }

    useEffect(() => {
        getStatistics();
    }, [isFocused]);

    return (
        <ThemeContext.Consumer>
            {({ currentTheme }) => {
                const styles = createStyles(currentTheme);

                if (isLoading) {
                    return (
                        <LinearGradient
                            colors={[currentTheme.filledProgressBar1, currentTheme.filledProgressBar2]}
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
                    <View style={styles.viewContainer}>
                        <ScrollView>
                            <View style={{ marginTop: 20 }}>
                                <StatisticsCard
                                    attribute={"Most Completed Quest"}
                                    action={"completed"}
                                    tail={" time(s)!🎯"}
                                    description={"You have completed these quests the most during your time on the app!"}
                                    list={questsNames}
                                    category={"quest"}
                                />
                            </View>

                            <View style={{ marginTop: 20 }}>
                                <StatisticsCard
                                    attribute={"Longest Streak"}
                                    action={"stuck with it"}
                                    tail={" day(s) in a row!🚀"}
                                    description={"Your longest streak is this many days!"}
                                    list={[{ name: "", count: longestStreak }]}
                                    category={"rating"}
                                />
                            </View>

                            <View style={{ marginTop: 20 }}>
                                <StatisticsCard
                                    attribute={"Most Completed Quest Recently"}
                                    action={"completed"}
                                    tail={" time(s) within the last week!📍"}
                                    description={"You have completed these quests the most within the last week!"}
                                    list={recentQuestsNames}
                                    category={"quest"}
                                />
                            </View>

                            <View style={{ marginTop: 20 }}>
                                <StatisticsCard
                                    attribute={"Average Lifetime Quest Rating"}
                                    action={"given an average rating of"}
                                    tail={" quests completed!🌟"}
                                    description={"This is how helpful on average our quests have been!"}
                                    list={[{ name: avgRating, count: totalCountQuests }]}
                                    category={"rating"}
                                />
                            </View>
                        </ScrollView>
                    </View>
                );
            }}
        </ThemeContext.Consumer>
    );
}

const createStyles = (theme) =>
    StyleSheet.create({
        viewContainer: {
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            zIndex: 999,
        },
        container: {
            flex: 1,
        },
        linearGradient: {
            flex: 1,
        },
    });
