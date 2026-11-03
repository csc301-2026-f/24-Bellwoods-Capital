import React, {useState} from "react";
import {
    View,
    StyleSheet,
    TextInput,
    Alert,
    Text,
    TouchableOpacity,
    Pressable,
    Platform,
} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import CheckBox from 'expo-checkbox';
import {LinearGradient} from 'expo-linear-gradient';
import {_Button} from 'react-native-elements';
import ScreenWrapper from "../../components/ScreenWrapper";
import GoogleSignInButton from "../../components/GoogleSignInButton";
import AppleSignInButton from "../../components/AppleSignInButton";
import {Button} from "react-native-paper";


export default class SignIn extends React.Component {
    static contextType = NetworkContext;

    // state to keep track of email and password data
    state = {
        username: "",
        password: "",
        rememberMe: false,
    };

    onChangeText = (key, value) => {
        this.setState({[key]: value});
    };

    // Check the input before sending data to the server
    checkInput = async () => {
        // i.e. check if the email (unless using login) is valid etc
        const {username, password} = this.state;
        if (this.state.username === "" || this.state.password === "") {
            this.displayEmptyFieldsAlert();
            return;
        }
        if (this.state.rememberMe) {
            AsyncStorage.setItem("user", this.state.username);
            AsyncStorage.setItem("pw", this.state.password);
            AsyncStorage.setItem("option", "true");
        } else {
            AsyncStorage.removeItem("user");
            AsyncStorage.removeItem("pw");
            AsyncStorage.setItem("option", "false");
        }
        await this.context.signIn(username, password);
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

    async componentDidMount() {
        const username = await this.getRememberedUser();
        const password = await this.getRememberedPassword();
        const remember = await this.getRememberedOption();
        this.setState({
            username: username,
            password: password,
        });
        if (remember === "true") {
            this.setState({
                rememberMe: true,
            });
        }
        // if (username != "" && password != "" ) {
        //   this.checkInput();
        // }
    }

    getRememberedUser = async () => {
        try {
            const username = await AsyncStorage.getItem("user");
            if (username !== null) {
                return username;
            }
        } catch (error) {
        }
    };

    getRememberedPassword = async () => {
        try {
            const password = await AsyncStorage.getItem("pw");
            if (password !== null) {
                return password;
            }
        } catch (error) {
        }
    };

    getRememberedOption = async () => {
        try {
            const option = await AsyncStorage.getItem("option");
            if (option !== null) {
                return option;
            }
        } catch (error) {
        }
    };

    componentDidUpdate(prevProps) {
        // Method to update the username and password if we have route parameters
        // This is only the case after signup is completed.
        if (this.props.route?.params && this.props.route.params != prevProps.route.params) {
            const {username = '', password = ''} = this.props.route.params;
            this.setState({
                username: username,
                password: password,
            });
        }
    }


    render() {
        const {navigate} = this.props.navigation;
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    const myStyles = createMyStyles(currentTheme);
                    return (
                        <ScreenWrapper>
                            <View style={styles.inputContainer}>
                                <Text style={myStyles.baseText}> Thrive. </Text>
                                <TextInput
                                    style={styles.input}
                                    textAlign="left"
                                    placeholder="Username"
                                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                                    selectionColor={currentTheme.headerTitle}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={this.state.username}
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
                                    value={this.state.password}
                                    onChangeText={(val) => this.onChangeText("password", val)}
                                />
                                <View style={styles.checkboxContainer}>
                                    <CheckBox
                                        style={styles.checkbox}
                                        value={this.state.rememberMe}
                                        onValueChange={() =>
                                            this.setState({rememberMe: !this.state.rememberMe})
                                        }
                                        color={this.state.rememberMe ? currentTheme.headerTitle : undefined}
                                        testID="rememberMeCheckBox"
                                    />
                                    <Text style={styles.label}>Remember Me</Text>
                                </View>
                                <View style={styles.buttonContainer}>
                                    <Button
                                        autoCapitalize="none"
                                        style={styles.button2}
                                        mode="contained"
                                        onPress={this.checkInput}
                                    >
                                        <Text style={styles.buttonText2}>
                                            Sign in
                                        </Text>
                                    </Button>
                                </View>

                                {/* Sign in with Google. Hides itself if Google sign-in isn't available. */}
                                <GoogleSignInButton showDivider />

                                <View style={styles.bottom}>
                                    <TouchableOpacity style={styles.signUp}
                                                      onPress={() => navigate("SignUp1")}>
                                        <View style={styles.appButtonContainer}>
                                            <Text style={styles.signInText}>Sign Up!</Text>
                                        </View>
                                    </TouchableOpacity>

                                    {/*<TouchableOpacity style={styles.forgot} onPress={() => Linking.openURL("https://thriveapp.pythonanywhere.com/api/auth/reset_password/")}>*/}
                                    <TouchableOpacity style={styles.forgot} onPress={() => navigate("ForgotPassword")}>
                                        <View style={styles.appButtonContainer}>
                                            <Text style={styles.signInText}>Forgot password?</Text>
                                        </View>
                                    </TouchableOpacity>
                                </View>
                                {Platform.OS === "ios" && <AppleSignInButton />}
                            </View>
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

    opacity: {
        marginTop: 6,
    },

    bottom: {
        marginTop: 50,
        flexDirection: "row"
    },

    signUp: {},

    forgot: {
        marginLeft: 60
    },

    row: {
        marginTop: 20,
        //flexDirection:"row"
    },
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    inputContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },

    button: {

        alignItems: 'center',
        marginTop: 15,
        width: 200,
        justifyContent: 'center',
        paddingVertical: 5,
        paddingHorizontal: 32,
        borderRadius: 4,
        elevation: 3,
        backgroundColor: '#d7e0df',

    },
    checkboxContainer: {
        flexDirection: "row",
        marginTop: 10,
    },
    buttoncontainer: {
        borderColor: "#000000",
        backgroundColor: "white"
    },
    text: {
        fontSize: 16,
        lineHeight: 21,
        fontWeight: 'bold',
        letterSpacing: 0.25,
        color: "#561d70"
    },
    checkbox: {
        alignSelf: "center",
    },
    label: {
        margin: 12,
        color: theme.text,
    },
    linearGradient: {
        flex: 1,
        alignItems: "center",
    },
    logIn: {
        fontSize: 12,
        color: "#561d70"
    },
    signInText: {
        fontSize: 16,
        fontWeight: "bold",
        color: theme.headerTitle,
    },
    buttonContainer: {
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 10,
    },
    button2: {
        backgroundColor: theme.headerTitle,
    },
    buttonText2: {
        color: theme.background,
        alignItems: "center",
        justifyContent: "center",
    },
    appButtonContainer: {
        // Add any additional styling needed for the button containers
    },
});


const createMyStyles = (theme) => StyleSheet.create({
    baseText: {
        fontSize: 60,
        fontWeight: "bold",
        textAlign: "left",
        color: theme.headerTitle,
        marginBottom: 30
    },
    titleText: {
        fontSize: 20,
        fontWeight: "bold"
    }
});
