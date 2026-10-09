import "react-native-gesture-handler";
import React, { useState, useContext } from "react";
import {
  StyleSheet,
  _Text,
  _TextInput,
  View,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { TextInput, Text, Button, Provider as PaperProvider } from 'react-native-paper';
import Slider from "@react-native-community/slider";
import ScreenWrapper from "../components/ScreenWrapper";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { NetworkContext } from "../contexts/Networking";
import { notifyOfNewlyCompletedAchievements } from "./Achievements";

export default QuestFeedbackScreen = ({ route, navigation }) => {
  const netContext = useContext(NetworkContext);
  const { quest, journey, answer, numericField } = route.params;

  const [feelingRating, setFeelingRating] = useState(5);
  const [questRating, setQuestRating] = useState(5);
  const [surveyAnswer, setSurveyAnswer] = useState("");
  const [submitButtonTapped, setSubmitButtonTapped] = useState(false);

  const onSubmit = async () => {
    if (submitButtonTapped) {
      return;
    }
    setSubmitButtonTapped(true);

    const oldXpData = await netContext.getUserMeta();
    const oldLevel = oldXpData.level;
    const oldXp = oldXpData.xp_carryover;
    const oldXpRequirement = oldXpData.level_xp_requirement;

    const oldAchievemenents = await netContext.getAllAchievements();

    if (journey != null) {
      await netContext.completeQuest(
        journey.id,
        quest.id,
        answer,
        feelingRating,
        questRating,
        surveyAnswer,
        numericField
      );
    } else if (quest.email !== undefined || (quest.is_user_quest !== undefined && quest.is_user_quest)) {
      await netContext.completeSubmittedQuest(
        quest.id,
        answer,
        feelingRating,
        questRating,
        surveyAnswer,
        numericField
      );
    } else {
      await netContext.completeQuest(
        "Playground",
        quest.id,
        answer,
        feelingRating,
        questRating,
        surveyAnswer,
        numericField
      );
    }
    navigation.navigate("XP",
        {quest: quest,
          journey: journey,
          answer: answer,
          oldXp: oldXp,
          oldLevel: oldLevel,
          oldXpRequirement: oldXpRequirement}
    );
    setSubmitButtonTapped(false);
    netContext.getStreak();

    const newAchievements = await netContext.getAllAchievements();

    notifyOfNewlyCompletedAchievements(oldAchievemenents, newAchievements);
  };

  return (
      <KeyboardAwareScrollView persistentScrollbar={true} extraHeight={350} extraScrollHeight={-50}>
        <Text style={styles.heading2}>Good job!</Text>
        <Text style={styles.heading3}>How did you like this quest?</Text>
        <Text style={styles.blobText}>
            This app is dynamic and gives different users different Quests
            and different Journey recommendations. The program becomes
            tailored to meet your individual needs and circumstances. We
            gather the information below after each quest to help us
            customize the program to you. Thank you for taking the time to
            submit it.
        </Text>
        <View style={styles.sliderContainer}>
            <Text style={styles.sliderText}>
                Rate your feeling after completing the quest: {feelingRating}
            </Text>
            <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={feelingRating}
                onValueChange={(val) => {
                  setFeelingRating(val);
                }}
                minimumTrackTintColor="#C9DBC5"
                maximumTrackTintColor="#FFFFFF"
            />
        </View>
        <View style={styles.sliderContainer}>
            <Text style={styles.sliderText}>
                Rate the quest: {questRating}
            </Text>
            <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={questRating}
                onValueChange={(val) => {
                  setQuestRating(val);
                }}
                minimumTrackTintColor="#C9DBC5"
                maximumTrackTintColor="#FFFFFF"
            />
        </View>
        {quest.survey_question !== "" && (
        <View style={[styles.sliderContainer, {marginBottom: 25}]}>
            <Text style={styles.heading4}>{quest.survey_question}</Text>
            <TextInput
                style={styles.input}
                placeholder="type here"
                multiline
                scrollEnabled
                autoCapitalize="none"
                onChangeText={(val) => setSurveyAnswer(val)}
            />
        </View>
        )}
        <View style={styles.buttonsView}>
          <Button
            autoCapitalize="none"
            style={styles.submitButton}
            title='continue'
            mode="contained"
            // dark='true'
            onPress={onSubmit}>
            <Text style={styles.submitButtonText}> Submit </Text>
          </Button>
        </View>
      </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  heading2: {
    fontSize: 24,
    color: "#561d70",
    marginLeft: 20,
    marginRight: 20,
    marginTop: 20,
    textAlign: "center"
  },
  heading3: {
    fontSize: 20,
    color: "black",
    marginLeft: 20,
    marginRight: 20,
    marginTop: 20,
    textAlign: "center"
  },
  heading4: {
    fontSize: 15,
    color: "#561d70",
    marginLeft: 20,
    marginRight: 20,
    textAlign: "center"
  },
  blobText: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 20,
    marginLeft: 20,
    marginRight: 20,
  },
  sliderContainer: {
    marginTop: 35,
    marginLeft: 20,
    marginRight: 20,
    alignItems: "center",
  },
  sliderText: {
    fontSize: 14,
    textAlign: "center",
  },
  slider: {
    width: "90%",
    height: 40,
  },
  buttonText:{
    color: "white",
  },
  journeyButton: {
    margin: 20,
    paddingTop: 15,
    paddingBottom: 15,
    backgroundColor: "#561d70",
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#efefef",
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    height: 30,
    width: "85%",
    marginLeft: 20,
    marginRight: 20,
    marginTop: 20,
    backgroundColor: "transparent",
    textAlign: "center",
  },

  buttonsView:{
    backgroundColor: "transparent",
    paddingTop: 15,
    paddingBottom: 15
  },
  submitButton:{
    marginVertical: 10,
    width: "70%",
    alignSelf: "center",
    borderRadius: 50
  },
  submitButtonText:{
    color: "white",
    fontSize: 15
  },
});