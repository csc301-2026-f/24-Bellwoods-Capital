import React from "react";
import { NetworkContext } from "../contexts/Networking";
import { StyleSheet, SafeAreaView, FlatList, View, Text } from "react-native";
import { ActivityIndicator, List, Title } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

import { LinearGradient } from "expo-linear-gradient";

export default class History extends React.Component {
  static contextType = NetworkContext;
  state = {
    questsList: [],
    isLoading: true,
  };

  getHistory = async () => {
    let history = await this.context.fetchQuestHistory();
    this.createHistoryEntries(history);
  };

  createHistoryEntries = async (historyObjs) => {
    let questGroups = {};
    if (Array.isArray(historyObjs)) {
      historyObjs.forEach((obj, index) => {
        let dateObj = new Date(Date.parse(obj.submit_time));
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

    // Convert to array and sort by the latest timestamp in each group
    let questsList = Object.values(questGroups)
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
    this._unsubscribe = this.props.navigation.addListener("focus", () => {
      this.getHistory();
    });
  }

  render() {
    return (
      <LinearGradient
        colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
        style={styles.container}
      >
        {this.state.isLoading ? (
          <SafeAreaView style={styles.container}>
            <View style={{ marginTop: 50 }}>
              <ActivityIndicator />
            </View>
          </SafeAreaView>
        ) : (
          <SafeAreaView style={styles.container}>
            {this.state.questsList?.length != 0 ? (
              <FlatList
                data={this.state.questsList}
                keyExtractor={(group) => group.groupName}
                renderItem={({ item }) => (
                  <QuestGroup groupName={item.groupName} quests={item.quests} />
                )}
              />
            ) : (
              <Text style={styles.emptyHistory}>
                Quests you complete will appear here allowing you to review
                answers you've submitted.
              </Text>
            )}
          </SafeAreaView>
        )}
      </LinearGradient>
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
    } = this.props;
    console.log("Quest Props:", this.props);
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
  // Method to sum up numeric_field values
  sumNumericFields(quests) {
    return quests.reduce((sum, quest) => {
      return sum + (quest.numeric_field ? quest.numeric_field : 0);
    }, 0);
  }

  // Method to calculate the average numeric_field value
  averageNumericFields(quests) {
    const sum = this.sumNumericFields(quests);
    return sum / quests.length;
  }

  render() {
    const { groupName, quests } = this.props;
    const completionsCount = quests.length;
    const numericFieldTotal = this.sumNumericFields(quests);
    const numericFieldAverage = this.averageNumericFields(quests).toFixed(2);
    const latestCompletion = quests.reduce(
      (latest, quest) => (latest > quest.timestamp ? latest : quest.timestamp),
      new Date(0)
    );
    const numericDescription = quests[0]?.numeric_description;
    const numericUnit = quests[0]?.numeric_unit;
    const AccordionTitle = ({
      groupName,
      completionsCount,
      latestCompletion,
      numericFieldTotal,
      numericFieldAverage,
      numericDescription,
      numericUnit,
    }) => (
      <View style={{ flexDirection: "row", alignItems: "center", flex: 1}}>
        <Icon name="book-outline" size={20} color="#000" style={{ marginRight: 12 }} />
        <View style={{ flex: 1}}>
          <Text style={styles.title}>
            {groupName}
          </Text>
          <Text style={styles.groupSubTitle}>
            Completed: {completionsCount} times | Latest: {latestCompletion.toDateString()}
          </Text>
          {numericFieldTotal != 0 && (
            <Text style={styles.groupSubTitle}>
              Total {numericDescription}: {numericFieldTotal} {numericUnit}
            </Text>
          )}
          {numericFieldAverage != 0 && (
            <Text style={styles.groupSubTitle}>
              Average {numericDescription}: {numericFieldAverage} {numericUnit}
            </Text>
          )}
        </View>
      </View>
    );
    

    return (
      <List.Accordion
        title={
          <AccordionTitle
            groupName={groupName}
            completionsCount={completionsCount}
            latestCompletion={latestCompletion}
            numericFieldTotal={numericFieldTotal}
            numericFieldAverage={numericFieldAverage}
            numericDescription={numericDescription}
            numericUnit={numericUnit}
          />
        }
        style={styles.quest}
      >
        {quests.map((quest, index) => (
          <Quest
            key={index}
            quest={quest.quest}
            journey={quest.journey}
            timestamp={quest.timestamp}
            numeric_field={quest.numeric_field}
            answer={quest.answer}
            numeric_description={quest.numeric_description}
            numeric_unit={quest.numeric_unit}
          />
        ))}
      </List.Accordion>
    );
  }
}

const styles = StyleSheet.create({
  title: {
    fontWeight: "bold",
    fontSize: 18,
    color: "#7B1FA2",
    paddingBottom: 4,
  },
  groupSubTitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  questBlock: {
    backgroundColor: "white",
    padding: 15,
    marginVertical: 8,
    marginHorizontal: 12,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.23,
    shadowRadius: 2.62,
    elevation: 4,
  },
  questText: {
    fontSize: 15,
    color: "#333",
    marginBottom: 3,
    lineHeight: 24,
  },
  questTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  quest: {
    backgroundColor: "#edf7f5",
    borderBottomWidth: 0.5,
    borderColor: "black",
    paddingTop: 15,
    paddingBottom: 15,
  },
  answer: {
    backgroundColor: "white",
    borderBottomWidth: 0.5,
    borderColor: "black",
  },

  container: {
    flex: 1,
  },

  paragraph: {
    fontStyle: "italic",
  },

  emptyHistory: {
    color: "#561d70",
    fontSize: 15,
    margin: 20,
    marginTop: 50,
    alignSelf: "center",
    textAlign: "center",
  },
});
