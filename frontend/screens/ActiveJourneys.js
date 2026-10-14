import React, {useState, useContext, useEffect} from "react";
import {SafeAreaView, ScrollView, Alert, View, Text} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {BottomAreaContext} from "../contexts/LibraryScreenContext";
import JourneyProgressCard from "../components/JourneyProgressCard";
import QuestCard from "../components/QuestCard";

export const ActiveJourneys = (props) => {
    const context = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const {expanded, showQuests} = useContext(BottomAreaContext);
    const [journeyProgressMap, setJourneyProgressMap] = useState({});
    const [expandedJourneyId, setExpandedJourneyId] = useState(null);
    const [journeys, setJourneys] = useState(props.journeys || []);
    const {setSnackbarVisible, setSnackbarText} = props;

    useFocusEffect(
        React.useCallback(() => {
            const fetchJourneys = async () => {
                try {
                    const activeJourneys = await context.getIncompleteJourney();
                    setJourneys(activeJourneys);
                } catch (error) {
                    console.error("Error fetching journeys:", error);
                }
            };

            fetchJourneys();
        }, [])
    );

    useEffect(() => {
        if (props.journeys) {
            setJourneys(props.journeys);
        }
    }, [props.journeys]);

    useFocusEffect(
        React.useCallback(() => {
            async function fetchAllJourneysProgress() {
                const progressMap = {};
                for (let i = 0; i < journeys.length; i++) {
                    const journey = journeys[i];
                    try {
                        const progress = await context.getJourneyProgress(journey.id);
                        const completedQuests = progress.filter(q => q.completed);
                        const incompleteQuests = progress.filter(q => !q.completed);

                        progressMap[journey.id] = {
                            completedQuests,
                            incompleteQuests
                        };
                    } catch (error) {
                        console.error("Error fetching journey progress:", error);
                        progressMap[journey.id] = {
                            completedQuests: [],
                            incompleteQuests: journey.quests || []
                        };
                    }
                }
                setJourneyProgressMap(progressMap);
            }

            if (journeys && journeys.length > 0) {
                fetchAllJourneysProgress();
            }
        }, [journeys])
    );

    const handleJourneyTap = (quest, cant_be_done, incompleteQuests, incompleteJourney) => {
        const len1 = [];
        if (cant_be_done) {
            Alert.alert(
                "Please complete quest one or two!",
                "We hope you enjoy these insightful quests! ",
                [{text: "Close", style: "cancel"}]
            );
        } else {
            for (let i = 0; i < incompleteQuests.length; i++) {
                len1.push(incompleteQuests[i].id);
            }
            if (len1.includes(quest.id)) {
                props.navigation.navigate("Quest Details", {
                    quest: quest,
                    journey: incompleteJourney,
                });
            }
        }
    };

    const dropJourney = async (id) => {
        await context.dropJourney(id);
        const updatedJourneys = await context.getIncompleteJourney();
        setJourneys(updatedJourneys);
        if (props.handleRemoval) {
            props.handleRemoval(id);
        }
    };

    const renderQuestItem = (item, index, incompleteQuests, incompleteJourney) => {
        return (
            <QuestCard
                item={item}
                index={index}
                handleJourneyTap={(quest, cant_be_done) =>
                    handleJourneyTap(quest, cant_be_done, incompleteQuests, incompleteJourney)
                }
                setSnackbarText={setSnackbarText}
                setSnackbarVisible={setSnackbarVisible}
                isPlaylist={item.is_playlist}
            />
        );
    };

    const styles = createStyles(currentTheme);

    return (
        <SafeAreaView style={{flex: 1, backgroundColor: currentTheme.background}}>
            <ScrollView
                style={{flex: 1}}
                contentContainerStyle={{
                    flexGrow: 1,
                    paddingTop: 10,
                    paddingBottom: 20,
                }}
                showsVerticalScrollIndicator={false}
            >
                {journeys.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyTitle}>Your Active Journeys</Text>
                        <Text style={styles.emptyText}>
                            This is where you'll track your progress on all the journeys you've started.
                        </Text>
                        <Text style={styles.emptyText}>
                            To start a new journey, explore the featured journeys and start any journey you wish to embark on!
                        </Text>
                    </View>
                ) : (
                    journeys.map((journey) => {
                        const progress = journeyProgressMap[journey.id] || {
                            completedQuests: [],
                            incompleteQuests: journey.quests || [],
                        };

                        const completeNum = progress.completedQuests.length;
                        let totalTimeSpent = 0;
                        let totalTime = 0;

                        for (let i = 0; i < progress.completedQuests.length; i++) {
                            totalTimeSpent += progress.completedQuests[i].estimated_time;
                        }

                        const allQuests = progress.incompleteQuests.concat(progress.completedQuests);
                        for (let j = 0; j < allQuests.length; j++) {
                            totalTime += allQuests[j].estimated_time;
                        }

                        return (
                            <JourneyProgressCard
                                key={journey.id}
                                incompleteJourney={journey}
                                incompleteQuests={progress.incompleteQuests}
                                completeQuestsNum={completeNum}
                                totalTimeSpent={totalTimeSpent}
                                totalTime={totalTime}
                                dropJourney={() => dropJourney(journey.id)}
                                startNextQuest={() => showQuests(journey.id)}
                                expanded={expandedJourneyId === journey.id}
                                onToggleExpand={() =>
                                    setExpandedJourneyId((prev) =>
                                        prev === journey.id ? null : journey.id
                                    )
                                }
                                renderItem={({item, index}) =>
                                    renderQuestItem(item, index, progress.incompleteQuests, journey)
                                }
                            />
                        );
                    })
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

const createStyles = (theme) => ({
    emptyState: {
        flex: 1,
        alignItems: "center",
    },
    emptyTitle: {
        color: theme.headerTitle,
        fontSize: 25,
        fontWeight: "500",
        marginTop: 40,
        margin: 5,
        alignSelf: "center",
        textAlign: "center",
    },
    emptyText: {
        color: theme.text,
        fontSize: 16,
        margin: 5,
        marginHorizontal: 40,
        alignSelf: "center",
        textAlign: "center",
    },
});