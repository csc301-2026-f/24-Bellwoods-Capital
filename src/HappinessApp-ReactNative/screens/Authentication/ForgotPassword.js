import React from "react";
import {
  Text,
  View,
  StyleSheet,
  _TextInput,
  _Button,
  Alert,
  SafeAreaView,
} from "react-native";
import {
  TextInput,
  Button,
  Provider as PaperProvider,
} from "react-native-paper";
import { NetworkContext } from "../../contexts/Networking";
import { LinearGradient } from "expo-linear-gradient";
import ScreenWrapper from "../../components/ScreenWrapper";

export default class ForgotPassword extends React.Component {
  static contextType = NetworkContext;

  // state to keep track of email
  state = {
    email: "",
    emailSubmitted: false,
  };

  onChangeText = (key, value) => {
    this.setState({ [key]: value });
  };

  // Check the input before sending data to the server
  checkInput = () => {
    const { email } = this.state;
    if (email === "") {
      this.displayEmptyFieldsAlert();
      return;
    }

    this.context.forgotPassword(email);
    this.setState({
      emailSubmitted: true,
    });
  };

  displayEmptyFieldsAlert = () => {
    Alert.alert(
      "Empty input",
      "Please make sure to fill all required fields.",
      [
        {
          text: "Close",
          style: "cancel",
        },
      ]
    );
  };

  render() {
    if (this.state.emailSubmitted)
      return (
        <LinearGradient
          colors={["#cef5ef", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
          style={styles.linearGradient}
        >
          <SafeAreaView style={styles.container}>
            <View style={styles.submissionContainer}>
              <Text style={styles.text}>
                Please check your email for instructions on how to reset your
                password.
              </Text>
            </View>
          </SafeAreaView>
        </LinearGradient>
      );
    return (
      <LinearGradient
        colors={["#cef5ef", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
        style={styles.linearGradient}
      >
        <ScreenWrapper>
          <View style={styles.instructions}>
            <Text style={styles.text}>
              Please enter your email below. 
            </Text>
            <Text style={styles.text}>
              You should recieve an email shortly
              with instructions on how to reset your password.
            </Text>
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="email"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={(val) => this.onChangeText("email", val)}
            />
          </View>
          <View style={styles.buttonContainer}>
            <Button
              autoCapitalize="none"
              style={styles.button}
              title="Submit"
              onPress={this.checkInput}
              mode="contained"
            >
              <Text style={styles.buttonText}>Submit</Text>
            </Button>
          </View>
          {/*<Text
              style={{ color: "blue" }}
              onPress={() =>
                Linking.openURL(
                  "http://192.168.0.128:8050/api/auth/reset_password/"
                )
              }
            >
              Click Here to Reset Password
            </Text>*/}
        </ScreenWrapper>
      </LinearGradient>
    );
  }
}

const styles = StyleSheet.create({
  text: {
    fontSize: 16,
    fontWeight: "500",
    textAlign: "center",
  },
  input: {
    width: 250,
    height: 60,
    backgroundColor: "transparent",
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderColor: "transparent",
    borderWidth: 1,
    borderRadius: 10,
    fontSize: 16,
  },

  container: {
    flex: 1,
    alignItems: "center",
  },
  inputContainer: {
    marginTop: 30,
    width: "100%",
    alignItems: "center",
  },
  buttonContainer: {
    alignItems: "center",
    width: "100%",
    marginTop: 30,
  },
  submissionContainer: {
    margin: 20,
    marginTop: 75,
  },

  button: {
    marginTop: 10,
    width: 200,
  },

  instructions: {
    width: "80%",
    marginTop: 75,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 35,
    display: "flex",
    gap: 10,
  },

  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
});
