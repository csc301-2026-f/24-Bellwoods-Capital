import React, { useContext, useState, useEffect, useCallback } from "react";
import { NetworkContext } from "../contexts/Networking";
import { 
    StyleSheet, 
    Text, 
    View,
    ScrollView,
    SafeAreaView,
    ImageBackground,
    TouchableOpacity,
    Image
} from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from "@react-navigation/native";

import StatisticsCard from "../components/StatisticsCard";


/* 
    The Page in the Profile Stack which displays the User's Statistics

    For instance: The most frequently completed quest.
*/
export default function UserStatistics() {
    const isFocused = useIsFocused();
    const [isLoading, setIsLoading] = useState(true);

    const networkContext = useContext(NetworkContext);

    // All time quests
    const [questsNames, setQuestNames] = useState([]);

    // Recent quests
    const [recentQuestsNames, setRecentQuestNames] = useState([]);

    // Average rating
    const [avgRating, setAvgRating] = useState(0);
    const [totalCountQuests, setTotalCountQuests] = useState(0);

    // Longest Streak
    const [longestStreak, setLongestStreak] = useState(0);

    async function getAllQuests() {
        const data = await networkContext.getMostCompletedQuests(5);
        const recentData = await networkContext.getMostCompletedQuests(5, 7);
                
        if (data.length > 0) {
            setQuestNames(data)
        }
        
        if (recentData.length > 0) {
            setRecentQuestNames(recentData)
        }
        
    }

    async function getRatings() {
        const data = await networkContext.getAvgRating();
        if (data) {
            setAvgRating(Math.round(data.avg * 100) / 100)
            setTotalCountQuests(data.cnt)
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

        setIsLoading(false)
    }


    // Refresh the screen
    useEffect(() => {
        getStatistics();

    }, [isFocused]);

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
        <LinearGradient
                colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
                style={styles.container}>
            <View style={styles.viewContainer}>
                {/* TODO add more statistics */}
                <ScrollView>
                    {/* TODO use a flatlist or an alternative */}
                    <View style={{marginTop:20}}>
                        <StatisticsCard
                            attribute={"Most Completed Quest"}
                            action={"completed"}
                            tail={" time(s)!🎯"}
                            description={"You have completed these quests the most during your time on the app!"}
                            list={questsNames}
                            category={"quest"}
                        />
                    </View>
                    
                    <View style={{marginTop:20}}>
                        <StatisticsCard
                            attribute={"Longest Streak"}
                            action={"stuck with it"}
                            tail={" day(s) in a row!🚀"}
                            description={"Your longest streak is this many days!"}
                            list={[{ name: "", count: longestStreak}]}
                            category={"rating"}
                        />
                    </View>

                    <View style={{marginTop:20}}>
                        <StatisticsCard
                            attribute={"Most Completed Quest Recently"}
                            action={"completed"}
                            tail={" time(s) within the last week!📍"}
                            description={"You have completed these quests the most within the last week!"}
                            list={recentQuestsNames}
                            category={"quest"}
                        />
                    </View>

                    <View style={{marginTop:20}}>
                        <StatisticsCard
                            attribute={"Average Lifetime Quest Rating"}
                            // Total amount of quests completed
                            action={"given an average rating of"}
                            tail={" quests completed!🌟"}
                            description={"This is how helpful on average our quests have been!"}
                            list={[{ name: avgRating, count: totalCountQuests}]}
                            category={"rating"}
                        />
                    </View>
                </ScrollView>
            </View>
        </LinearGradient>
    )
}


const styles = StyleSheet.create({
    // Statistitcs Page styles
    viewContainer: {
        flexDirection: 'rpw',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999
    },
    container: {
        // alignItems: 'center',
        flex: 1
    },
    
})