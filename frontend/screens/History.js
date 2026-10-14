import React from "react";
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";
import {
    StyleSheet,
    SafeAreaView,
    FlatList,
    View,
    Text,
} from "react-native";
import { ActivityIndicator, List } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

export default class History extends React.Component {
    static contextType = NetworkContext;
    state = {
        questsList: [],
        isLoading: true,
    };

    getHistory = async () => {
        const history = await this.context.fetchQuestHistory();
        this.createHistoryEntries(history);
    };

    createHistoryEntries = async (historyObjs) => {
        const questGroups = {};
        if (Array.isArray(historyObjs)) {
            historyObjs.forEach((obj, index) => {
                const dateObj = new Date(Date.parse(obj.submit_time));
                if (!questGroups[obj.quest_name]) {
                    questGroups[obj.quest_name] = {
                        groupName: obj.quest_name,
                        quests: [],
                    };
                }
                questGroups[obj.quest_name].quests.push({
                    id: `${obj.quest_name}-${index}`,
                    journey: obj.journey,
                    timestamp: dateObj,
                    answer: obj.answer,
                    numeric_field: obj.numeric_field,
                    numeric_description: obj.quest_numeric_description,
                    numeric_unit: obj.quest_numeric_unit,
                });
            });
        }

        const questsList = Object.values(questGroups)
            .map((group) => ({
                ...group,
                latestTimestamp: group.quests.reduce(
                    (latest, quest) =>
                        quest.timestamp > latest ? quest.timestamp : latest,
                    new Date(0)
                ),
            }))
            .sort((a, b) => b.latestTimestamp - a.latestTimestamp);

        this.setState({ questsList, isLoading: false });
    };

    componentDidMount() {
        this.getHistory();
        this._unsubscribe = this.props.navigation.addListener("focus", () => {
            this.getHistory();
        });
    }

    render() {
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <View style={styles.container}>
                            {this.state.isLoading ? (
                                <SafeAreaView style={styles.container}>
                                    <View style={{ marginTop: 50 }}>
                                        <ActivityIndicator />
                                    </View>
                                </SafeAreaView>
                            ) : (
                                <SafeAreaView style={styles.container}>
                                    {this.state.questsList?.length !== 0 ? (
                                        <FlatList
                                            data={this.state.questsList}
                                            keyExtractor={(group) => group.groupName}
                                            renderItem={({ item }) => (
                                                <QuestGroup
                                                    groupName={item.groupName}
                                                    quests={item.quests}
                                                    currentTheme={currentTheme}
                                                />
                                            )}
                                        />
                                    ) : (
                                        <Text style={styles.emptyHistory}>
                                            Quests you complete will appear here,
                                            allowing you to review answers you’ve
                                            submitted.
                                        </Text>
                                    )}
                                </SafeAreaView>
                            )}
                        </View>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

class Quest extends React.Component {
    render() {
        const {
            journey,
            timestamp,
            numeric_field,
            answer,
            numeric_description,
            numeric_unit,
            currentTheme,
        } = this.props;
        const styles = createStyles(currentTheme);

        return (
            <View style={styles.questBlock}>
                <Text style={styles.questTitle}>Journey: {journey}</Text>
                <Text style={styles.questText}>
                    Submitted: {timestamp.toDateString()}
                </Text>
                {numeric_field != null && (
                    <Text style={styles.questText}>
                        {numeric_description}: {numeric_field} {numeric_unit}
                    </Text>
                )}
                <Text style={styles.questText}>
                    Answer: {answer === "" ? "No response given" : `"${answer}"`}
                </Text>
            </View>
        );
    }
}

class QuestGroup extends React.Component {
    state = { expanded: false };

    sumNumericFields(quests) {
        return quests.reduce(
            (sum, quest) => sum + (quest.numeric_field ? quest.numeric_field : 0),
            0
        );
    }

    averageNumericFields(quests) {
        const sum = this.sumNumericFields(quests);
        return quests.length > 0 ? sum / quests.length : 0;
    }

    render() {
        const { groupName, quests, currentTheme } = this.props;
        const { expanded } = this.state;
        const styles = createStyles(currentTheme);

        const completionsCount = quests.length;
        const numericFieldTotal = this.sumNumericFields(quests);
        const numericFieldAverage = this.averageNumericFields(quests).toFixed(2);
        const latestCompletion = quests.reduce(
            (latest, quest) => (latest > quest.timestamp ? latest : quest.timestamp),
            new Date(0)
        );
        const numericDescription = quests[0]?.numeric_description;
        const numericUnit = quests[0]?.numeric_unit;

        const AccordionTitle = () => (
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                <Icon
                    name="book-outline"
                    size={20}
                    color={currentTheme.text}
                    style={{ marginRight: 12 }}
                />
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{groupName}</Text>
                    <Text style={styles.groupSubTitle}>
                        Completed: {completionsCount} times | Latest:{" "}
                        {latestCompletion.toDateString()}
                    </Text>
                    {numericFieldTotal !== 0 && (
                        <Text style={styles.groupSubTitle}>
                            Total {numericDescription}: {numericFieldTotal}{" "}
                            {numericUnit}
                        </Text>
                    )}
                    {numericFieldAverage !== 0 && (
                        <Text style={styles.groupSubTitle}>
                            Average {numericDescription}: {numericFieldAverage}{" "}
                            {numericUnit}
                        </Text>
                    )}
                </View>
            </View>
        );

        return (
            <List.Accordion
                title={<AccordionTitle />}
                style={[
                    styles.quest,
                    expanded && {
                        borderColor: "transparent",
                        backgroundColor: currentTheme.progressCardBackground,
                    },
                ]}
                expanded={expanded}
                onPress={() => this.setState({ expanded: !expanded })}
            >
                {quests.map((quest, index) => (
                    <Quest
                        key={index}
                        {...quest}
                        currentTheme={currentTheme}
                    />
                ))}
            </List.Accordion>
        );
    }
}

const createStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.progressCardBackground,
        },
        title: {
            fontWeight: "bold",
            fontSize: 18,
            color: theme.headerTitle,
            paddingBottom: 4,
        },
        groupSubTitle: {
            fontSize: 14,
            color: theme.text,
            marginTop: 2,
        },
        questBlock: {
            backgroundColor: theme.cardBackground,
            padding: 15,
            marginVertical: 8,
            marginHorizontal: 12,
            borderRadius: 8,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.23,
            shadowRadius: 2.62,
            elevation: 4,
        },
        questText: {
            fontSize: 15,
            color: theme.text,
            marginBottom: 3,
            lineHeight: 24,
        },
        questTitle: {
            fontSize: 16,
            fontWeight: "bold",
            color: theme.headerTitle,
            marginBottom: 5,
        },
        quest: {
            backgroundColor: theme.background,
            borderBottomWidth: 0.5,
            borderColor: theme.tabBarBorder,
            paddingTop: 15,
            paddingBottom: 15,
        },
        emptyHistory: {
            color: theme.text,
            fontSize: 15,
            margin: 20,
            marginTop: 50,
            alignSelf: "center",
            textAlign: "center",
        },
    });
