import React, { useEffect, useState, useContext } from "react";
import { View, SafeAreaView, FlatList } from "react-native";
import { ActivityIndicator } from "react-native-paper";
import { NetworkContext } from "../contexts/Networking";
import { LinearGradient } from "expo-linear-gradient";
import QuestCard from "../components/QuestCard";
import { StyleSheet } from "react-native";

const LIMIT = 5; // Number of recommended quests to fetch

const RecommendedQuests = ({ navigation, setSnackbarText, setSnackbarVisible }) => {
    const context = useContext(NetworkContext);
    const [recommendedQuests, setRecommendedQuests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadRecommendations = async () => {
        if (!refreshing) setLoading(true);
        const quests = await context.getRecommendedQuests(LIMIT);
        if (quests) {
            setRecommendedQuests(quests);
        }
        setLoading(false);
        setRefreshing(false);
    };

    useEffect(() => {
        loadRecommendations();
    }, []);

    if (loading) {
        return (
            <LinearGradient
                colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
                style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            >
                <ActivityIndicator />
            </LinearGradient>
        );
    }

    const renderItem = ({ item }) => (
        <QuestCard
            item={item}
            index={1}
            handleJourneyTap={() => {
                navigation.navigate("Quest", {
                    quest: item,
                    journey: null,
                });
            }}
            setSnackbarText={setSnackbarText}
            setSnackbarVisible={setSnackbarVisible}
        />
    );

    return (
        <LinearGradient
            colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
            style={{ flex: 1 }}
        >
            <SafeAreaView style={{ flex: 1 }}>
                <FlatList
                    contentContainerStyle={{ paddingVertical: 10 }}
                    data={recommendedQuests}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderItem}
                    refreshing={refreshing}
                    onRefresh={() => {
                        setRefreshing(true);
                        loadRecommendations();
                    }}
                />
            </SafeAreaView>

        </LinearGradient>
    );
};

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
        borderColor: "blue",
    },
});

export default RecommendedQuests;
