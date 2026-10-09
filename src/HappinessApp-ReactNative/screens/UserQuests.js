import React from "react";
import { StyleSheet, View, FlatList, SafeAreaView, Text } from "react-native";
import { Title, Snackbar, Button } from "react-native-paper";
import { NetworkContext } from "../contexts/Networking";
import { LinearGradient } from "expo-linear-gradient";
import QuestCard from "../components/QuestCard";
import UserQuestCard from "../components/UserQuestCard";

export default class Playground extends React.Component {
  static contextType = NetworkContext;

  componentDidMount = async () => {
    this._unsubscirbe = this.props.navigation.addListener("focus", () => {});
  };

  renderItem = ({ item }) => {
    item["is_user_quest"] = true;
        return (
            <UserQuestCard
                item={item}
                index={1}
                handleJourneyTap={() => {this.props.navigation.navigate("Quest", {quest: item, journey: null ,
          });
        }}
        setSnackbarText={this.props.setSnackbarText}
        setSnackbarVisible={this.props.setSnackbarVisible}
        getUserQuests={this.props.getUserQuests}
      />
    );
  };

  render() {
    const { navigate } = this.props.navigation;

    return (
      <LinearGradient
        colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
        style={styles.linearGradient}
      >
        <SafeAreaView style={styles.container}>
          <Button
            autoCapitalize="none"
            style={styles.button2}
            title="continue"
            mode="contained"
            // dark='true'
            onPress={() => navigate("New Quest")}
          >
            <Text style={styles.buttonText2}> Create New Quest </Text>
          </Button>
          {this.props?.quests?.length == 0 ? (
            <View style={{ marginTop: 50 }}>
              <Title style={QuestListStyles.title}>Your Quests</Title>
              <Text style={QuestListStyles.title1}>
                This is your personal space to let your creativity run wild with
                custom-made quests.
              </Text>
              <Text style={QuestListStyles.title1}>
                To start crafting your unique adventures, head over to your
                Profile and click on "New Quest". Happy questing!
              </Text>
            </View>
          ) : (
            <View style={MIStyles.MIContainer}>
              <FlatList
                nestedScrollEnabled
                data={this.props.quests}
                // TODO: used to be item.name -> maybe make name unique in the future
                keyExtractor={(item) => item.id.toString()}
                renderItem={this.renderItem}
              />
            </View>
          )}
          <Snackbar
            visible={this.props.snackbarVisible}
            onDismiss={() => this.props.setSnackbarVisible(false)}
            action={{
              label: "Dismiss",
              onPress: () => this.props.setSnackbarVisible(false),
            }}
          >
            {this.props.snackbarText}
          </Snackbar>
        </SafeAreaView>
      </LinearGradient>
    );
  }
}

const styles = StyleSheet.create({
  buttonText2: {
    color: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  button2: {
    marginTop: 20,
    width: 200,
  },
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
  title: {
    marginRight: 20,
    marginTop: 5,
    fontSize: 18,
    color: "#561d70",
    fontWeight: "bold",
  },
  paragraph: {
    color: "black",
    fontSize: 12,
  },
  backButton: {
    marginTop: 50,
    marginBottom: 50,
    marginVertical: 10,
    width: "70%",
    alignSelf: "center",
    borderRadius: 50,
  },
  backButtonText: {
    color: "white",
    fontSize: 15,
  },
  play: {
    opacity: 0.8,
    position: "absolute",
    top: 35,
    left: 185,
    backgroundColor: "transparent",
    color: "white",
  },
  container: {
    flex: 1,
    alignItems: "center",
  },
  image: {
    width: 425,
    height: 150,
    resizeMode: "stretch",
  },
  journeyButton: {
    width: 200,
    marginRight: 40,
    marginLeft: 40,
    marginTop: 10,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: "transparent",
    borderRadius: 30,
    borderColor: "#fff",
    alignItems: "center",
  },
  backButton: {
    width: 200,
    marginRight: 40,
    marginLeft: 40,
    marginTop: 2,
    marginBottom: 2,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: "transparent",
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#fff",
    alignItems: "center",
  },
  centerView: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 9,
    flexDirection: "column",
    width: "100%",
  },
  scrollContents: {
    alignItems: "center",
  },
  heading: {
    fontSize: 32,
    color: "#6A8099",
    textAlign: "center",
    fontWeight: "bold",
    margin: 15,
  },

  heading2: {
    fontSize: 16,
    color: "#7E6847",
    textAlign: "center",
  },

  text: {
    fontSize: 16,
    color: "#27214D",
    textAlign: "center",
    margin: 2,
  },
});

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

const cardStyles = StyleSheet.create({
  cardContainer: {
    margin: 10,
    marginHorizontal: 10,
    padding: 10,
    shadowRadius: 15,
    backgroundColor: "#edf7f5",
    elevation: 4,
    minWidth: "90%",
  },
});

const QuestListStyles = StyleSheet.create({
  title: {
    color: "#561d70",
    fontSize: 21,
    marginTop: 10,
    margin: 5,
    alignSelf: "center",
    textAlign: "center",
  },
  title1: {
    color: "#561d70",
    fontSize: 12,
    margin: 5,
    marginHorizontal: 40,
    alignSelf: "center",
    textAlign: "center",
  },
  title2: {
    color: "#561d70",
    fontSize: 15,
    marginTop: 20,
    margin: 10,
    alignSelf: "center",
    textAlign: "center",
  },
});
