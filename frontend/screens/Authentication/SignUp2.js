// SignUp2.js
import React, {useState} from "react";
import {
    View,
    _Button,
    _Text,
    TextInput,
    StyleSheet,
    Alert,
    ScrollView,
    Keyboard,
    TouchableOpacity,
    Text,
} from "react-native";
import DropDownPicker from 'react-native-dropdown-picker';

DropDownPicker.setListMode("SCROLLVIEW")


import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import PasswordStrengthMeterBar from "react-native-password-strength-meter-bar";
import {
    Button,
    Provider as PaperProvider,
} from "react-native-paper";
import {LinearGradient} from "expo-linear-gradient";
import ScreenWrapper from "../../components/ScreenWrapper";
import GoogleSignInButton from "../../components/GoogleSignInButton";
import AppleSignInButton from "../../components/AppleSignInButton";

export default class SignUp2 extends React.Component {
    static contextType = NetworkContext;

    constructor(props) {
        super(props);

        const {
            email,
            firstName,
            lastName,
            phoneNumber
        } = this.props.route.params;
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
            this.setState({password: val});
        } else {
            this.setState({[key]: val});
        }
    };

    onChange = (password) => this.setState({password});

    // Check if email is correct format
    // check if phone number is correct format
    // etc
    checkNewUserData = async () => {

        const {
            username,
            firstName,
            lastName,
            password,
            email,
            age,
            sex,
            phoneNumber
        } =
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
            this.props.navigation.navigate("LogIn", {
                username: username,
                password: password
            });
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
        const {password} = this.state;
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <ScreenWrapper>
                            <ScrollView keyboardShouldPersistTaps="handled"
                                        contentContainerStyle={{flexGrow: 1}}>
                                <View style={styles.inputContainer}>
                                    <Text style={styles.baseText}>Sign up</Text>
                                    <TextInput
                                        style={styles.input}
                                        textAlign="left"
                                        placeholder="Username"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        onChangeText={(val) => this.onChangeText("username", val)}
                                    />
                                    <TextInput
                                        style={styles.input}
                                        textAlign="left"
                                        placeholder="Password"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        secureTextEntry={true}
                                        onChangeText={(val) => this.onChangeText("password", val)}
                                    />
                                    {password !== "" && (
                                        <View style={styles.pwcontainer}>
                                            <PasswordStrengthMeterBar password={password} />
                                        </View>
                                    )}
                                    <TextInput
                                        style={styles.input}
                                        keyboardType="phone-pad"
                                        textAlign="left"
                                        placeholder="Age (Optional)"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        onChangeText={(val) => this.onChangeText("age", val)}
                                    />
                                    {this.state.displayAgeInputWarning && (
                                        <Text style={{color: "crimson"}}>
                                            Please make sure to enter a positive number
                                            for the age
                                        </Text>
                                    )}
                                    {this.state.displaySexInputWarning && (
                                        <Text style={{color: "red"}}>
                                            Please enter either M or F for your sex
                                        </Text>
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
                                            containerStyle={{width: 300, marginTop: 8}}
                                            style={{
                                                backgroundColor: currentTheme.cardBackground,
                                                borderRadius: 10,
                                                borderWidth: 0,
                                                paddingHorizontal: 15,
                                            }}
                                            dropDownContainerStyle={{
                                                backgroundColor: currentTheme.cardBackground,
                                                borderRadius: 10,
                                                borderWidth: 0,
                                            }}
                                            textStyle={{color: currentTheme.text, fontSize: 16,}}
                                            placeholderStyle={{color: currentTheme.inactiveTint + "99",}}
                                            nestedScrollEnabled={true}
                                            onOpen={() => Keyboard.dismiss()}
                                        />
                                    </View>
                                    <View style={styles.buttonContainer}>
                                        <Button
                                            autoCapitalize="none"
                                            style={styles.button2}
                                            mode="contained"
                                            onPress={this.checkNewUserData}
                                            disabled={this.state.SignUpIsDisabled}>
                                            <Text style={styles.buttonText2}>Sign up</Text>
                                        </Button>
                                    </View>

                                    {/* Social sign-in controls keep their native provider styling and availability. */}
                                    <GoogleSignInButton showDivider />
                                    <AppleSignInButton />

                                    <View style={styles.signInPrompt}>
                                        <Text style={styles.promptText}>Already have an account? </Text>
                                        <TouchableOpacity
                                            accessibilityRole="button"
                                            onPress={() => this.props.navigation.navigate('LogIn')}
                                        >
                                            <Text style={styles.linkText}>Sign in</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </ScrollView>
                        </ScreenWrapper>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) => StyleSheet.create({
    input: {
        width: 300,
        height: 40,
        backgroundColor: theme.cardBackground,
        color: theme.text,
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 10,
        marginTop: 8,
        fontSize: 16,
        // marginTop: 40,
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
        width: 300,
        height: 40,
        color: theme.text,
        marginTop: 15,
        fontSize: 16,
        // marginTop: 40,
    },
    inputContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    buttonContainer: {
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 10,
    },
    button2: {
        backgroundColor: theme.headerTitle,
        width: 300,
        height: 44,
        borderRadius: 22,
        justifyContent: "center",
    },
    buttonText2: {
        color: theme.background,
        fontSize: 16,
        fontWeight: "600",
        alignItems: "center",
        justifyContent: "center",
    },
    signInPrompt: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 24,
        marginBottom: 20,
    },
    promptText: {
        fontSize: 14,
        color: theme.text,
    },
    linkText: {
        fontSize: 14,
        fontWeight: "600",
        color: theme.headerTitle,
    },
    baseText: {
        fontSize: 40,
        fontWeight: "bold",
        textAlign: "left",
        color: theme.headerTitle,
        marginBottom: 10
    },
});
