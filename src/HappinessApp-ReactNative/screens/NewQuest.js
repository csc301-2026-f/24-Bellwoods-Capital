import React, { useContext, useState } from "react";
import { NetworkContext } from "../contexts/Networking";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  Alert,
  // Text
} from "react-native";
import { Button, Text } from "react-native-paper";
import Slider from "@react-native-community/slider";
import { CheckBox } from "react-native-elements";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";

export default function NewQuest() {
  const [questName, setQuestName] = useState("");
  // const [journey, setJourney] = useState('');
  const [estimatedTime, setEstimatedTime] = useState("");
  const [surveryQuestion, setSurveryQuestion] = useState("");
  const [instructions, setInstructions] = useState("");
  const [explanation, setExplanation] = useState("");
  const [difficulty, setDifficulty] = useState(0);
  const [submitForMain, setSubmitForMain] = useState("");
  const networkContext = useContext(NetworkContext);
  const navigator = useNavigation();
  const [image, setImage] = useState(null);
  const [numericDescription, setNumericDescription] = useState("");
  const [numericUnit, setNumericUnit] = useState("");

  async function handleSubmission() {
    const validationMessages = [];
    if (!questName || questName.trim().length === 0) {
      validationMessages.push("Please fill in the Quest Title field.");
    }
    if (!instructions || instructions.trim().length === 0) {
      validationMessages.push("Please fill in the Instructions field.");
    }
    if (!explanation || explanation.trim().length === 0) {
      validationMessages.push("Please fill in the Explanation field.");
    }

    if (estimatedTime && isNaN(parseInt(estimatedTime, 10))) {
      validationMessages.push("Estimated Time must be a number.");
    }
    if (validationMessages.length > 0) {
      raiseValidationAlert(validationMessages);
      return;
    }
    const email = await networkContext.getUserEmail();
    const newQuestResponse = await networkContext.newQuest(
      questName,
      "description",
      networkContext.username,
      email,
      surveryQuestion,
      estimatedTime,
      difficulty,
      image,
      submitForMain,
      numericDescription,
      numericUnit,
      instructions,
      explanation
    );
    if (newQuestResponse.length === 0) {
      return;
    }
    navigator.goBack();
  }

  const raiseValidationAlert = (messages) => {
    let message = "";
    messages.forEach(m => message += m + "\n");
    Alert.alert("Validation Error", message);
  }

  const pickImage = async () => {
    // No permissions request is necessary for launching the image library
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    // console.log(result);

    if (!result.canceled) {
      setImage(result.assets[0]);
    }
  };

  return (
    <ScrollView>
      <LinearGradient
        colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.viewContainer}>
          <View>
            <Text style={styles.inputLabel}>Quest Title</Text>
            <TextInput
              style={styles.input}
              textAlign="left"
              placeholder="Quest Title"
              autoCapitalize="none"
              autoCorrect={false}
              value={questName}
              onChangeText={(val) => setQuestName(val)}
              testID="nameInput"
            />

            {
              //TODO: Change to select dropdown
              // https://www.npmjs.com/package/react-native-select-dropdown
            }
            {/* <Text style={styles.inputLabel}>Quest Theme</Text>
          <TextInput
              style={styles.input}
              textAlign="left"
              placeholder="e.g. Kindness "
              autoCapitalize="none"
              autoCorrect={false}
              value={journey}
              onChangeText={(val) => setJourney(val)}
            /> */}

            <Text style={styles.inputLabel}>Survey Question (Optional)</Text>
            <TextInput
              style={styles.input}
              textAlign="left"
              placeholder="Question for quest feedback"
              autoCapitalize="none"
              autoCorrect={false}
              value={surveryQuestion}
              onChangeText={(val) => setSurveryQuestion(val)}
            />

            <Text style={styles.inputLabel}>Instructions</Text>
            <TextInput
              style={styles.inputBig}
              multiline
              numberOfLines={5}
              textAlign="left"
              placeholder="Short summary of how the quest should be completed"
              autoCapitalize="none"
              autoCorrect={false}
              value={instructions}
              onChangeText={(val) => setInstructions(val)}
            />

            <Text style={styles.inputLabel}>Why do this quest?</Text>
            <TextInput
              style={styles.inputBig}
              multiline
              numberOfLines={5}
              textAlign="left"
              placeholder="Purpose of this quest and why it is beneficial"
              autoCapitalize="none"
              autoCorrect={false}
              value={explanation}
              onChangeText={(val) => setExplanation(val)}
            />

            <Text style={styles.inputLabel}>Estimated Time</Text>
            <TextInput
              style={styles.input}
              textAlign="left"
              placeholder="Estimated time in minutes"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="numeric"
              value={estimatedTime}
              onChangeText={(val) => setEstimatedTime(val)}
            />

            <Text style={styles.inputLabel}>Numerical Field (Optional)</Text>

            <TextInput
              style={styles.input}
              placeholder="Unit (e.g., round, minutes)"
              value={numericUnit}
              onChangeText={setNumericUnit}
            />

            <Text style={styles.example}>
              E.g I have completed : 7 
              <Text style={{ fontWeight: "bold" }}> Push Ups</Text>
            </Text>

            <View style={styles.sliderContainer}>
              <Text style={styles.sliderText}>
                Quest Difficulty: {difficulty}
              </Text>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={10}
                step={1}
                value={difficulty}
                onValueChange={(val) => {
                  setDifficulty(val);
                }}
                minimumTrackTintColor="#C9DBC5"
                maximumTrackTintColor="#FFFFFF"
              />
            </View>

            {/* <Text style={[styles.title, {paddingBottom: 5, marginTop: 10}]}>Submit</Text> */}

            <CheckBox
              title="Submit Quest For Public Use"
              checked={submitForMain}
              iconType="material-community"
              checkedIcon="checkbox-marked"
              uncheckedIcon="checkbox-blank-outline"
              checkedColor="#5951f5"
              onPress={() => {
                setSubmitForMain(!submitForMain);
              }}
              containerStyle={styles.checkbox}
              wrapperStyle={{ backgroundColor: "transparent" }} // Adjust wrapper style
            />
          </View>

          <View style={styles.buttonContainer}>
            <Button
              autoCapitalize="none"
              style={styles.button2}
              title="continue"
              mode="contained"
              // dark='true'
              onPress={pickImage}
            >
              <Text style={styles.buttonText2}>Pick Image</Text>
            </Button>
            <Button
              autoCapitalize="none"
              style={styles.button2}
              title="continue"
              mode="contained"
              // dark='true'
              onPress={handleSubmission}
            >
              <Text style={styles.buttonText2}>Submit Quest</Text>
            </Button>
          </View>
        </ScrollView>
      </LinearGradient>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  example: {
    width: 300,
    height: 40,
    marginTop: 8,
    fontSize: 16,
  },
  input: {
    width: 300,
    height: 40,
    backgroundColor: "#FFF",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 10,
    marginTop: 8,
    fontSize: 16,
    // marginTop: 40,
  },

  inputBig: {
    width: 300,
    height: 100,
    backgroundColor: "#FFF",
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 10,
    marginTop: 8,
    fontSize: 16,
  },

  inputLabel: {
    color: "#000",
    fontWeight: 700,
    fontSize: 16,
    marginTop: 15,
    // marginBottom: 20,
  },

  button2: {
    marginTop: 30,
    width: 185,
  },

  buttonContainer: {
    flexDirection: "column",
    justifyContent: "flex-end",
    marginTop: -30,
  },

  buttonText2: {
    color: "white",
    alignItems: "center",
    justifyContent: "center",
  },

  // answer: {
  //     backgroundColor: "white",
  //     borderBottomWidth: 0.5,
  //     borderColor: "black",
  // },

  viewContainer: {
    flexDirection: "rpw",
    justifyContent: "center",
    alignItems: "center",
  },

  sliderContainer: {
    marginTop: 35,
    marginLeft: 20,
    marginRight: 20,
    alignItems: "center",
  },
  sliderText: {
    fontSize: 16,
    textAlign: "center",
    fontWeight: "bold",
  },
  slider: {
    width: "90%",
    height: 40,
  },
  checkbox: {
    marginTop: 20,
    backgroundColor: "rgba(0,0,0,0)",
    borderColor: "rgba(0,0,0,0)",
    // opacity: 0,
  },

  container: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },

  title: {
    fontWeight: "bold",
  },

  paragraph: {
    fontStyle: "italic",
  },
});
