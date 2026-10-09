// SignUp2.js
import React, {useState} from "react";
import {
  View,
  _Button,
  _Text,
  _TextInput,
  StyleSheet,
  Alert,
  ScrollView,
  TouchableWithoutFeedback,
  Keyboard
} from "react-native";
import DropDownPicker from 'react-native-dropdown-picker';
DropDownPicker.setListMode("SCROLLVIEW")


import { NetworkContext } from "../../contexts/Networking";
import PasswordStrengthMeterBar from "react-native-password-strength-meter-bar";
import {
  TextInput,
  Text,
  Button,
  Provider as PaperProvider,
} from "react-native-paper";
import { LinearGradient } from "expo-linear-gradient";
import ScreenWrapper from "../../components/ScreenWrapper";

export default class SignUp2 extends React.Component {
  static contextType = NetworkContext;
  
  constructor(props) {
    super(props);

    const { email, firstName, lastName, phoneNumber } = this.props.route.params;
    this.state = {
      email: email,
      firstName: firstName,
      lastName: lastName,
      phoneNumber: phoneNumber,
      username: "",
      password: "",
      age: -1,
      sex: "",
      displaySexInputWarning: false, // display text above input if
      // wrong character was entered
      displayAgeInputWarning: false, // display text above input if
      // age entered is invalid (less then 0...)
      displayShortAlert: false,
      registerSuccess: "",
      items: [
                  {label: 'Male', value: 'M'},
                  {label: 'Female', value: 'F'},
                  {label: 'Other', value: 'O'},
                  {label: 'Prefer not to say', value: 'P'},
                ],
      open: false,
      value: null,
      SignUpIsDisabled: false // Check for disabling button after pressed once
    };
  }
  onSetSex = (val) => {
    if (val !== "M" && val !== "F" && val !== "O" && val !== "P") {
      this.setState({
        displaySexInputWarning: true,
        sex: val,
      });
    } else {
      this.setState({
        displaySexInputWarning: false,
        sex: val,
      });
    }
  };

  onSetAge = (val) => {
    
    const intAge = parseInt(val, 10);
    
    if (intAge < 0 || (isNaN(intAge) && val !== "")) {
      this.setState({
        displayAgeInputWarning: true,
        age: intAge,
      });
    } else {
      this.setState({
        displayAgeInputWarning: false,
        age: intAge,
      });
    }
  };

  onChangeText = (key, val) => {
    if (key === "sex") {
      console.log(val, key);

      this.onSetSex(val);
    } else if (key === "age") {
      this.onSetAge(val);
    } else if (key === "password") {
      this.setState({ password: val });
    } else {
      this.setState({ [key]: val });
    }
  };

  onChange = (password) => this.setState({ password });

  // Check if email is correct format
  // check if phone number is correct format
  // etc
  checkNewUserData = async () => {

    const { username, firstName, lastName, password, email, age, sex, phoneNumber } =
      this.state;
      
    // Temporarily disable the Continue Button until this code is finished running
    this.setState({SignUpIsDisabled: true})

    if (username === "" || password === "" || age === "" || sex === "") {
      this.displayEmptyFieldsAlert();
      this.setState({SignUpIsDisabled: false})

      return;
    }
    const nameRegex = new RegExp(/^(?=.*\d)(?=.*[a-z]).{8,}$/);

    if (!nameRegex.test(password)) {
      this.displayShortAlert();
      this.setState({SignUpIsDisabled: false})

      return;
    }

    await this.context.signUp(
      // this is Networking.signUp
      username,
      password,
      email,
      firstName,
      lastName,
      age,
      sex,
      phoneNumber,
    );

    this.setState({
      registerSuccess: this.context.registerSuccess,
    });
    
    if (this.state.registerSuccess === "t") {
      this.props.navigation.navigate("LogIn", {username: username, password: password});
    }

    // Now that the method is completed, re-enable the button
    this.setState({SignUpIsDisabled: false})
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

  displayShortAlert = () => {
    Alert.alert(
      "Password strength is too weak",
      "Password must contain: \n -At least 8 characters\n -At least 1 number\n -At least 1 lowercase character",
      [
        {
          text: "Close",
          style: "cancel",
        },
      ]
    );
  };

  setValue = (callback) => {
    this.setState(state => ({
      value: callback(state.value)
    }));
  }

  setOpen = (open) => {
    this.setState({
      open
    });
  }

  setItems = (callback) => {
    this.setState(state => ({
      items: callback(state.items)
    }));
  }

  render() {
    const { password } = this.state;
    return (
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <LinearGradient
          colors={["#cef5ef", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          locations={[0, 0.6, 0.75, 0.9]}
          style={styles.linearGradient}
        >
          <ScreenWrapper>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  label="username"
                  onChangeText={(val) => this.onChangeText("username", val)}
                />
                <TextInput
                  style={styles.input}
                  label="password"
                  secureTextEntry={true}
                  onChangeText={(val) => this.onChangeText("password", val)}
                />
                <View style={styles.pwcontainer}>
                  <PasswordStrengthMeterBar password={password} />
                </View>
                {this.state.displayAgeInputWarning && (
                  <Text style={{ color: "red" }}>Please enter a positive age.</Text>
                )}
                <View>
                  <DropDownPicker
                    open={this.state.open}
                    setOpen={this.setOpen}
                    items={this.state.items}
                    placeholder="Select your sex"
                    onChangeValue={(itemValue) => this.onChangeText("sex", itemValue)}
                    setItems={this.setItems}
                    value={this.state.value}
                    setValue={this.setValue}
                    containerStyle={styles.dropdown}
                    nestedScrollEnabled={false}
                    onOpen={() => Keyboard.dismiss()} // Close keyboard when dropdown is opened
                  />
                </View>
                <Button
                  style={styles.button}
                  mode="contained"
                  onPress={this.checkNewUserData}
                  disabled={this.state.SignUpIsDisabled}
                >
                  <Text style={styles.buttonText}>Sign Up!</Text>
                </Button>
              </View>
            </ScrollView>
          </ScreenWrapper>
        </LinearGradient>
      </TouchableWithoutFeedback>
    );
  }
}

const styles = StyleSheet.create({
  input: {
    width: 200,
    height: 60,
    backgroundColor: "transparent",
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderColor: "transparent",
    borderWidth: 1,
    borderRadius: 10,
    fontSize: 16,
    marginTop: 40,
  },
  dropdown: {
    width: 200,
    height: 100,
    fontSize: 16,
    marginTop: 40,
  },
  button: {
    marginTop: 120,
    width: 200,
  },
  buttonText: {
    color: "white",
  },
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
  age: {
    backgroundColor: "transparent",
  },
  sex: {
    marginLeft: 60,
    backgroundColor: "transparent",
  },
  bottom: {
    marginTop: -10,
    flexDirection: "row",
    marginBottom: -20,
  },
  container: {
    flex: 1,
    alignItems: "center",
  },
  pwcontainer: {
    width: 200,
    marginTop: 10,
    marginBottom: 20,
  },
  inputContainer: {
    marginTop: 30,
    width: "100%",
    alignItems: "center",
  },
  picker: {},
});