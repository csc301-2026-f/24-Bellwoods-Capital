import React, { useState, useCallback, useContext } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
    StyleSheet,
    Text,
    SafeAreaView,
    ScrollView,
    View,
} from "react-native";
import { ThemeContext } from "../contexts/ThemeContext";
import { NetworkContext } from "../contexts/Networking";
import { Card } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";

export default function Achievements() {
    const networkContext = useContext(NetworkContext);
    const [achievementObjects, setAchievementObjects] = useState([]);

    useFocusEffect(
        useCallback(() => {
            const getAllAchievements = async () => {
                const allAchievements = await networkContext.getAllAchievements();
                setAchievementObjects(allAchievements);
            };
            getAllAchievements();
        }, [])
    );

    return (
        <ThemeContext.Consumer>
            {({ currentTheme }) => {
                const styles = createStyles(currentTheme);

                const FinishedAchievementIcon = () => (
                    <View>
                        <Ionicons
                            name="trophy"
                            size={36}
                            style={styles.finishedAchievementIcon}
                            color={"gold"}
                        />
                    </View>
                );

                const UnfinishedAchievementIcon = () => (
                    <Ionicons name="trophy-outline" size={36} color={currentTheme.text} />
                );

                const AchievementProgress = ({ progressValue, total }) => (
                    <View style={styles.achievementProgressText}>
                        <Text style={{ color: currentTheme.headerTitle }}>
                            {progressValue}/{total}
                        </Text>
                    </View>
                );

                const Achievement = ({
                                         achievementTitle,
                                         achievementSubtitle,
                                         achievementIsDone,
                                         achievementProgress,
                                         achievementProgressTotal,
                                     }) => (
                    <Card
                        style={
                            achievementIsDone
                                ? styles.finishedAchievementCard
                                : styles.unfinishedAchievementCard
                        }
                        mode={"elevated"}
                    >
                        <Card.Title
                            title={achievementTitle}
                            titleStyle={styles.achievementTitle}
                            subtitleStyle={{
                                fontSize: 14,
                                flexWrap: "wrap",
                                color: currentTheme.text,
                            }}
                            subtitleNumberOfLines={2}
                            subtitle={achievementSubtitle}
                            left={() =>
                                achievementIsDone ? (
                                    <FinishedAchievementIcon />
                                ) : (
                                    <UnfinishedAchievementIcon />
                                )
                            }
                            right={() => (
                                <AchievementProgress
                                    progressValue={achievementProgress}
                                    total={achievementProgressTotal}
                                />
                            )}
                        />
                    </Card>
                );

                return (
                    <SafeAreaView>
                        <ScrollView>
                            {achievementObjects.map((achievement) => (
                                <Achievement
                                    key={achievement.title}
                                    achievementTitle={achievement.title}
                                    achievementSubtitle={achievement.description}
                                    achievementIsDone={
                                        achievement.progress >= achievement.threshold
                                    }
                                    achievementProgress={achievement.progress}
                                    achievementProgressTotal={achievement.threshold}
                                />
                            ))}
                        </ScrollView>
                    </SafeAreaView>
                );
            }}
        </ThemeContext.Consumer>
    );
}

const createStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 2,
        },
        finishedAchievementIcon: {
            color: "#EEBC1D",
        },
        achievementProgressText: {
            textDecorationColor: theme.text,
            marginRight: 20,
        },
        finishedAchievementCard: {
            paddingTop: 10,
            paddingBottom: 10,
            borderColor: theme.tabBarBorder,
            backgroundColor: theme.cardBackground,
            borderRadius: 0,
        },
        unfinishedAchievementCard: {
            paddingTop: 10,
            paddingBottom: 10,
            borderColor: theme.tabBarBorder,
            backgroundColor: theme.background,
            borderRadius: 0,
        },
        achievementTitle: {
            color: theme.headerTitle,
            fontWeight: "bold",
            fontStyle: "italic",
            fontSize: 16,
        },
    });
