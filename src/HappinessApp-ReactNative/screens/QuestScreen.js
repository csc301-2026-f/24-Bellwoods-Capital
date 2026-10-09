import "react-native-gesture-handler";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  Image,
  Dimensions,
} from "react-native";
import YoutubeIframe from "react-native-youtube-iframe";
import ScreenWrapper from "../components/ScreenWrapper";
import * as Linking from "expo-linking";
import { Button } from "react-native-paper";
import QuestExplanation from "../components/QuestExplanation";

export default class QuestScreen extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      answer: "",
      numericField: undefined,
      textBoxFlexValue: 1.25,
    };
  }

  onChangeText = (key, value) => {
    this.setState({ [key]: value });
  };

  render() {
    const { quest } = this.props.route.params;
    const { journey } = this.props.route.params;

    return (
      <KeyboardAwareScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1 }}
      enableOnAndroid={true}
      extraScrollHeight={80}
      keyboardShouldPersistTaps="handled"
      enableAutomaticScroll={true}
      enableResetScrollToCoords={false}
      >
        <Text style={styles.heading2}>{quest.name}</Text>

        <View style={styles.view1}>
          {quest.media && (
            <Image style={styles.image} source={{ uri: quest.media }} />
          )}
          {/* {quest.media == null && (journey == null || journey.media == null) &&(
            <Image
            style={styles.image}
            source={require('../assets/placeholder_journey_image.png')}
            />
          )} */}
          {quest.media == null && journey && journey.media && (
            <Image style={styles.image} source={{ uri: journey.media }} />
          )}
          {/* {quest.video != "" && quest.video !== undefined && (
            // <Ionicons
            //   style={styles.play}
            //   name="play-circle"
            //   size={50}
            //   onPress={() => {
            //     Linking.openURL(quest.video);

            //     // Linking.canOpenURL(quest.video).then(
            //     // supported => {if (supported) {
            //     //   Linking.openURL(quest.video);
            //     // }else{

            //     //   Alert.alert("Error", "Couldn't load this URL. Device might not be supported", [
            //     //     {
            //     //       text: "Close",
            //     //       style: "cancel",
            //     //     },
            //     //   ]);

            //     //   console.log("Couldn't load this URL")
            //     // }})
            //   }}
            // />
          )} */}
        </View>

        {quest.video != "" && quest.video !== undefined && (
          <View style={styles.video}>
              <YoutubeIframe
                height={300}
                play={this.state.Video1Playing}
                videoId={quest.video.substring(32)}
                // onChangeState={onStateChange}
              />
              {/* <Button title={playing? "pause" : "play"} onPress={togglePlaying} /> */}
          </View>
        )}


        <View style={styles.line} />
        <Text style={styles.heading3Bold}>Instructions</Text>
        <View style={styles.line2} />
        <Text style={styles.heading3}>{quest.instructions}</Text> 
        <QuestExplanation quest={quest} />

        <View
          style={[styles.responseView, { flex: this.state.textBoxFlexValue }]}
        >
          <TextInput
            style={styles.input}
            multiline
            placeholder="Enter your response here."
            placeholderTextColor={"grey"}
            autoCapitalize="none"
            onChangeText={(val) => this.onChangeText("answer", val)}
            onFocus={() => {
              this.setState({ ...this.state, textBoxFlexValue: 2 });
            }}
            onBlur={() => {
              this.setState({ ...this.state, textBoxFlexValue: 1.25 });
            }}
          />
        </View>

        {quest.numeric_unit && (
          <View style={styles.numericInputContainer}>
            <Text style={styles.numericDescription}>I have completed: </Text>
            <TextInput
              style={styles.numericInput}
              placeholder="0"
              placeholderTextColor={"grey"}
              keyboardType="numeric"
              maxLength={10}
              accessibilityLabel="Numeric input"
              onChangeText={(val) => {
                // Only allow numbers and restrict max length
                let sanitizedVal = val.replace(/[^0-9]/g, ""); // Remove non-numeric characters
                if (sanitizedVal.length > 10) {
                  sanitizedVal = sanitizedVal.substring(0, 10); // Restrict to 10 digits
                }
                this.setState({ numericField: sanitizedVal });
              }}
              value={this.state.numericField}
            />
            <Text style={[styles.numericDescription, { fontWeight: "bold" }]}>
              {" "}{quest.numeric_unit}
            </Text>
          </View>
        )}

        <View style={styles.buttonsView}>
          <Button
            autoCapitalize="none"
            style={styles.submitButton}
            title="continue"
            mode="contained"
            // dark='true'
            onPress={() => {
              this.props.navigation.navigate("Feedback", {
                answer: this.state.answer,
                quest: quest,
                journey: journey,
                numericField: this.state.numericField,
              });
            }}
          >
            <Text style={styles.submitButtonText}> Next </Text>
          </Button>
        </View>
      </KeyboardAwareScrollView>
    );
  }
}

const styles = StyleSheet.create({
  numericInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 25,
  },
  numericDescription: {
    fontSize: 14,
    color: "#27214D",
  },
  numericInput: {
    borderBottomWidth: 1,
    borderBottomColor: 'grey',
    marginHorizontal: 10,
    fontSize: 14,
    width: 30,
    textAlign: 'center',
  },
  buttonsView: {
    // flex: 0.5,
    backgroundColor: "transparent",
    paddingTop: 15,
    paddingBottom: 15,
  },
  submitButton: {
    // marginTop: 50,
    // marginVertical: 10,
    width: "70%",
    alignSelf: "center",
    // bottom: 10,
    borderRadius: 50,
  },
  submitButtonText: {
    color: "white",
    fontSize: 15,
  },
  play: {
    opacity: 0.8,
    position: "absolute",
    backgroundColor: "transparent",
    color: "#b4d6c5",
  },
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  view1: {
    flex: 1.3,
    flexDirection: "row",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#222",
    shadowOffset: {
      width: 5,
      height: 3,
    },
    shadowRadius: 5,
    shadowOpacity: 1.0,
    useNativeDriver: false,
  },
  image: {
    width: 0.65 * Dimensions.get("window").width,
    height: 0.75 * (0.65 * Dimensions.get("window").width),
    flex: 1,
    resizeMode: "contain",
    marginTop: 20,
    marginBottom: 10,
  },
  video: {
    flex: 1,
    width: 0.9 * Dimensions.get("window").width,
    height: 0.9 * (0.65 * Dimensions.get("window").width),
    resizeMode: "contain",
    marginBottom: 10,
    marginTop: 10,
    marginHorizontal: 20,
  },
  view2: {
    flex: 5,
    backgroundColor: "#edf7f5",
    display: "flex",
    flexDirection: "column",
  },
  responseView: {
    flex: 5,
    paddingTop: 2,
    marginHorizontal: 20,
  },

  text: {
    fontSize: 20,
    color: "white",
    textAlign: "center",
  },

  heading: {
    fontSize: 24,
    color: "#918573",
    textAlign: "center",
    //fontFamily: "Comfortaa-Regular"
  },
  heading2: {
    fontSize: 20,
    color: "#561d70",
    //fontFamily: "Comfortaa-Regular"
    marginHorizontal: 25,
    marginTop: 20,
    padding: 5,
    textAlign: "center",
  },

  heading3: {
    fontSize: 14,
    color: "#27214D",
    //fontFamily: "Comfortaa-Regular"
    marginHorizontal: 25,
    marginVertical: 16,
  },

  heading3Bold: {
    fontSize: 14,
    color: "#27214D",
    //fontFamily: "Comfortaa-Regular"
    marginHorizontal: 25,
    marginTop: 16,
    fontWeight: "bold",
  },

  question_body: {
    fontSize: 14,
    color: "#27214D",
    marginHorizontal: 25,
    marginTop: 16,
  },
  input: {
    backgroundColor: "transparent",
    marginVertical: 10,
    marginHorizontal: 5,
    padding: 8,
    color: "#6262bf",
    fontSize: 14,
    textAlignVertical: "top",
    backgroundColor: "rgb(255, 255, 255)",
    borderWidth: 0.75,
    borderRadius: 10,
    minHeight: 66,
  },

  line: {
    backgroundColor: "#F3F3F3",
    height: 1,
    marginTop: 20,
    borderColor: "lightgrey",
    borderBottomWidth: 1,
  },

  line2: {
    backgroundColor: "transparent",
    height: 1,
    width: 100,
    marginLeft: 26,
    marginTop: 8,
  },
});
