import "react-native-gesture-handler";
import React, { useState, useEffect, useContext } from "react";
import {
    StyleSheet,
    View,
    SafeAreaView,
} from "react-native";
import { Text, Button, ActivityIndicator, ProgressBar } from "react-native-paper";
import * as Progress from 'react-native-progress';
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";
import QuestCompletionCelebration from "../components/QuestCompletionCelebration";

export default XpScreen = ({ route, navigation }) => {
    const netContext = useContext(NetworkContext);
    const { oldLevel, oldXp, oldXpRequirement, quest, journey, answer } = route.params;

    const [newLevel, setNewLevel] = useState(null);
    const [newXp, setNewXp] = useState(null);
    const [newXpRequirement, setNewXpRequirement] = useState(null);

    const [loading, setLoading] = useState(true);

    const [progress, setProgress] = useState(0);
    const [xpProgress, setXpProgress] = useState(0);
    const [levelProgress, setLevelProgress] = useState(0);

    useEffect(() => {
        const retrieveXpMetadata = async () => {
            const xpData = await netContext.getUserMeta();

            const levelTarget = xpData.level;
            const xpTarget = xpData.xp_carryover;
            const xpRequirement = xpData.level_xp_requirement;

            setNewLevel(levelTarget);
            setNewXp(xpTarget);
            setNewXpRequirement(xpRequirement);

            setLoading(false);
        }
        navigation.setOptions({
            headerLeft: null,
            gestureEnabled: false,
        });

        retrieveXpMetadata();

        setProgress(oldXp / oldXpRequirement);
        setLevelProgress(oldLevel);
        setXpProgress(oldXp);
    }, []);

    useEffect(() => {
        if (newLevel == null || newXp == null || newXpRequirement == null) {
            return;
        }
        const interval = setInterval(() => {
            if (levelProgress >= newLevel && xpProgress >= newXp) {
                clearInterval(interval);
            }

            let level = levelProgress;
            let xp = xpProgress;

            const tickValue = 1;
            if (level !== newLevel) {
                xp += tickValue;
            } else {
                xp = Math.min(xp + tickValue, newXp);
            }
            while (xp >= newXpRequirement) {
                xp -= newXpRequirement;
                level += 1;
            }
            setXpProgress(xp);
            setLevelProgress(level);
            setProgress(xp/newXpRequirement);
        }, 50);

        return () => {
            clearInterval(interval);
        };
    }, [newLevel, newXp, newXpRequirement, xpProgress, levelProgress]);

    const onPressContinueButton = () => {

        if (quest.is_unlocked) {
            console.log("XpScreen is_unlocked");
            navigation.navigate("Shop");
        }
        else if (quest.is_user_quest !== undefined && quest.is_user_quest){
            console.log("XpScreen here");
            navigation.navigate("Share Quest", {quest: quest, journey: journey, answer: answer});
        }
        else {
            navigation.navigate("Share Quest", {quest: quest, journey: journey, answer: answer});
        }
    }

    const getXpGain = () => {
        if (newXp > oldXp) {
            return newXp - oldXp;
        } else {
            return (oldXpRequirement - oldXp) + newXp;
        }
    }

    if (loading) {
        return (
            <SafeAreaView>
                <View style={{ marginTop: 50 }}>
                    <ActivityIndicator accessibilityLabel="Loading quest XP"/>
                </View>
            </SafeAreaView>
        );
    } else {
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <SafeAreaView style={styles.container}>
                            <View>
                                <Text accessibilityRole="header" style={styles.heading}>You've gained {getXpGain()} XP!</Text>
                            </View>
                            <View style={styles.descriptionContainer}>
                                <View style={styles.descriptionHeadingContainer}>
                                    <Text style={styles.descriptionHeading}>Great job on completing a quest!</Text>
                                </View>
                                <Text style={{color: currentTheme.text, textAlign: 'center'}}>Each quest you do awards you with XP. You get more XP for completing more difficult quests.</Text>
                            </View>
                            <View>
                                <Text style={styles.lvlTextContainer}>
                                    {levelProgress === oldLevel ?
                                        <Text style={styles.lvlText}>LVL {levelProgress}</Text>
                                        :
                                        <Text>
                                            <Text style={styles.lvlText}>LVL UP! {oldLevel} → </Text>
                                            <Text style={styles.lvlUpgradeText}>{levelProgress}</Text>
                                        </Text>
                                    }
                                </Text>
                                {/* <ProgressBar style={styles.progressBar} progress={progress}/> */}
                                <Progress.Bar
                                    accessible
                                    accessibilityRole="progressbar"
                                    accessibilityLabel={`Level ${levelProgress} XP progress`}
                                    accessibilityValue={{min: 0, max: newXpRequirement, now: xpProgress, text: `${xpProgress} of ${newXpRequirement} XP`}}
                                    style={styles.progressBar}
                                    progress={progress}
                                    color={currentTheme.headerTitle}
                                    width={null}
                                    height={25}
                                />
                            </View>
                            <View>
                                <Text style={styles.xpText}>XP: {xpProgress}/{newXpRequirement}</Text>
                            </View>
                            <View style={styles.buttonContainer}>
                                <Button style={styles.submitButton}
                                        autoCapitalize="none"
                                        title='continue'
                                        accessibilityHint={quest.is_unlocked ? 'Returns to the shop' : 'Opens quest sharing options'}
                                        mode="contained"
                                        onPress={() => onPressContinueButton()}>
                                    <Text style={styles.submitButtonText}> Continue </Text>
                                </Button>
                            </View>
                            <QuestCompletionCelebration />
                        </SafeAreaView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
        padding: 20
    },
    heading: {
        fontSize: 25,
        fontWeight: "bold",
        color: theme.headerTitle,
        marginLeft: 20,
        marginRight: 20,
        marginTop: 20,
        marginBottom: 30,
        textAlign: "center"
    },
    descriptionHeading: {
        fontSize: 18,
        color: theme.text,
        marginBottom: 20,
    },
    progressBar: {
        height: 25,
        borderRadius: 10,
    },
    buttonContainer: {
        margin: 20,
    },
    descriptionContainer: {
        marginBottom: 30,
    },
    descriptionHeadingContainer: {
        alignItems: "center",
    },
    xpText: {
        fontSize: 18,
        fontWeight: 350,
        color: theme.text,
        marginTop: 5,
    },
    lvlTextContainer: {
        marginBottom: 10,
    },
    lvlText: {
        fontSize: 22,
        fontWeight: "bold",
        color: theme.headerTitle,
    },
    lvlUpgradeText: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#561d70",
    },
    submitButton:{
        marginVertical: 10,
        width: "100%",
        alignSelf: "center",
        borderRadius: 50,
        backgroundColor: theme.headerTitle,
    },
    submitButtonText:{
        color: theme.background,
        fontSize: 15
    },
});
