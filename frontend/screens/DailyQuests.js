// screens/DailyQuests.js
import React, { useEffect, useState, useContext, useRef } from "react";
import { ScrollView, SafeAreaView, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native"; 
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";
import QuestCard from "../components/QuestCard";

const DailyQuests = ({ navigation }) => {
    const context = useContext(NetworkContext);
    const { currentTheme } = useContext(ThemeContext);
    const [quests, setQuests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false); 
    const [snackbarText, setSnackbarText] = useState("");
    const [snackbarVisible, setSnackbarVisible] = useState(false);
    const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours in ms
    const [cooldownActive, setCooldownActive] = useState(false);
    const timerRef = useRef(null); 
    const [timeLeft, setTimeLeft] = useState(null);

    

    useEffect(() => {
        let mounted = true;
    
        const init = async () => {
            setLoading(true);
            try {
                const lastTs = await AsyncStorage.getItem("lastQuestGenerationTimestamp");
                if (lastTs) {
                    const elapsed = Date.now() - parseInt(lastTs, 10);
    
                    // ---------- PASTE STEP 3 HERE (replacing the old block) ----------
                    if (elapsed < COOLDOWN_MS) {
                        if (!mounted) return;
    
                        setCooldownActive(true);
    
                        const remaining = COOLDOWN_MS - elapsed;
                        setTimeLeft(remaining);
    
                        timerRef.current = setTimeout(() => {
                            setCooldownActive(false);
                            setTimeLeft(null);
                            timerRef.current = null;
                        }, remaining);
    
                        const intervalId = setInterval(() => {
                            setTimeLeft((prev) => {
                                if (prev <= 1000) {
                                    clearInterval(intervalId);
                                    return 0;
                                }
                                return prev - 1000;
                            });
                        }, 1000);
    
                        return () => {
                            clearInterval(intervalId);
                            if (timerRef.current) {
                                clearTimeout(timerRef.current);
                                timerRef.current = null;
                            }
                        };
                    }
                    // ---------------------------------------------------------------
                }
    
                const data = await context.getAIGeneratedQuests();
                if (data && mounted) setQuests(data);
    
            } catch (e) {
                console.error(e);
            } finally {
                if (mounted) setLoading(false);
            }
        };
    
        init();
    
        return () => {
            mounted = false;
        };
    }, []);
    
    

    const handleGenerateNew = async () => {
        if (cooldownActive || generating) {
            setSnackbarText("You can only generate quests once every 24 hours.");
            setSnackbarVisible(true);
            return;
        }
    
        setGenerating(true);
        try {
            const data = await context.generateNewAIQuests();
            console.log("Generated new AI quests:", data);
            if (data) setQuests(data);
    
            const now = Date.now().toString();
            await AsyncStorage.setItem("lastQuestGenerationTimestamp", now);
            setCooldownActive(true);
    
            if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
            }
            timerRef.current = setTimeout(() => {
                setCooldownActive(false);
                timerRef.current = null;
            }, COOLDOWN_MS);
        } catch (e) {
            console.error("Failed to generate new AI quests:", e);
            setSnackbarText("Failed to generate quests. Try again later.");
            setSnackbarVisible(true);
        } finally {
            setGenerating(false);
        }
    };
    

    const handleJourneyTap = (quest) => {
        navigation.navigate("Quest Details", { quest, journey: null });
    };

    if (loading) {
        return (
            <View style={{ marginTop: 50, alignItems: "center" }}>
                <ActivityIndicator accessibilityLabel="Loading daily quests" color={currentTheme.headerTitle} />
            </View>
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: currentTheme.background }}>
            <ScrollView contentContainerStyle={{ paddingVertical: 10 }}>
                {quests.length === 0 ? (
                    <Text style={{ textAlign: "center", color: currentTheme.text }}>
                        No AI-generated quests today.
                    </Text>
                ) : (
                    quests.map((quest, idx) => (
                        <QuestCard
                            key={idx}
                            item={quest}
                            index={idx}
                            handleJourneyTap={handleJourneyTap}
                            setSnackbarText={setSnackbarText}
                            setSnackbarVisible={setSnackbarVisible}
                            isDailyQuest={true}
                        />
                    ))
                )}
            </ScrollView>
            <TouchableOpacity
                style={[
                    styles.generateButton,
                    { backgroundColor: (cooldownActive || generating) ? "gray" : currentTheme.headerTitle }
                ]}
                onPress={handleGenerateNew}
                disabled={cooldownActive || generating}
                accessibilityRole="button"
                accessibilityState={{disabled: cooldownActive || generating, busy: generating}}
            >
                <Text style={[styles.generateButtonText, { color: currentTheme.background }]}>
                    {generating
                        ? "Generating..."
                        : cooldownActive && timeLeft !== null
                            ? `New Quests In: ${formatTime(timeLeft)}`
                            : "Generate New Quests"}
                </Text>

            </TouchableOpacity>

        </SafeAreaView>
    );
};

//format time to display the timer remaining
const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${hours}h ${minutes}m ${seconds}s`;
};


// styles for the generate button (change later this looks terrible, just here for functionality for now)
const styles = StyleSheet.create({
    generateButton: {
        position: "absolute",
        bottom: 30,
        right: 30,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 25,
        elevation: 5,
        shadowColor: "#000",
        shadowOpacity: 0.3,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
    },
    generateButtonText: {
        fontSize: 16,
        fontWeight: "bold",
    },
});

export default DailyQuests;