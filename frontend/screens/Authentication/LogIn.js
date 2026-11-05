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
import {Ionicons} from "@expo/vector-icons";

const REMEMBERED_SIGN_IN_KEY = "rememberedSignIn";
const LEGACY_USERNAME_KEY = "user";
const LEGACY_PASSWORD_KEY = "pw";
const LEGACY_REMEMBER_OPTION_KEY = "option";


export default class SignIn extends React.Component {
    static contextType = NetworkContext;

    // state to keep track of email and password data
    state = {
        loginIdentifier: "",
        password: "",
        // Controls whether the password input displays its value.
        showPassword: false,
        // Remember the last successful sign-in identifier by default.
        rememberMe: true,
        // Prevent duplicate requests and show progress while signing in.
        signingIn: false,
    };

    onChangeText = (key, value) => {
        this.setState({[key]: value});
    };

    // Check the input before sending data to the server
    checkInput = async () => {
        // Ignore another press if the previous sign-in request is still running.
        if (this.state.signingIn) return;

        // i.e. check if the email (unless using login) is valid etc
        const {loginIdentifier, password} = this.state;
        const normalizedIdentifier = loginIdentifier.trim();
        if (normalizedIdentifier === "" || password === "") {
            this.displayEmptyFieldsAlert();
            return;
        }
        this.setState({signingIn: true});
        try {
            // Only remember an identifier after the server confirms sign-in succeeded.
            const signedIn = await this.context.signIn(normalizedIdentifier, password);
            if (!signedIn) return;

            if (this.state.rememberMe) {
                await AsyncStorage.setItem(REMEMBERED_SIGN_IN_KEY, normalizedIdentifier);
            } else {
                await AsyncStorage.removeItem(REMEMBERED_SIGN_IN_KEY);
            }
        } catch (error) {
            console.warn("Could not update remembered sign-in:", error?.message ?? "Unknown error");
        } finally {
            this.setState({signingIn: false});
        }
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
        await this.loadRememberedSignIn();
        // if (username != "" && password != "" ) {
        //   this.checkInput();
        // }
    }

    loadRememberedSignIn = async () => {
        try {
            // Remove passwords saved by older app versions.
            await AsyncStorage.removeItem(LEGACY_PASSWORD_KEY);

            let rememberedSignIn = await AsyncStorage.getItem(REMEMBERED_SIGN_IN_KEY);
            if (rememberedSignIn === null) {
                // Migrate the old remembered username so existing users keep the convenience.
                rememberedSignIn = await AsyncStorage.getItem(LEGACY_USERNAME_KEY);
                if (rememberedSignIn !== null) {
                    await AsyncStorage.setItem(REMEMBERED_SIGN_IN_KEY, rememberedSignIn);
                }
            }

            // Retire the old keys after migration.
            await AsyncStorage.multiRemove([LEGACY_USERNAME_KEY, LEGACY_REMEMBER_OPTION_KEY]);
            this.setState({loginIdentifier: rememberedSignIn || "", rememberMe: true});
        } catch (error) {
            console.warn("Could not load remembered sign-in:", error?.message ?? "Unknown error");
        }
    };

    componentDidUpdate(prevProps) {
        // Method to update the username and password if we have route parameters
        // This is only the case after signup is completed.
        if (this.props.route?.params && this.props.route.params != prevProps.route.params) {
            const {username = '', email = '', password = ''} = this.props.route.params;
            this.setState({
                loginIdentifier: email || username,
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
                                    placeholder="Username or email"
                                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                                    selectionColor={currentTheme.headerTitle}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={this.state.loginIdentifier}
                                    onChangeText={(val) => this.onChangeText("loginIdentifier", val)}
                                />
                                <View style={styles.passwordContainer}>
                                    <TextInput
                                        style={[styles.input, styles.passwordInput]}
                                        textAlign="left"
                                        placeholder="Password"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        secureTextEntry={!this.state.showPassword}
                                        value={this.state.password}
                                        onChangeText={(val) => this.onChangeText("password", val)}
                                    />
                                    <TouchableOpacity
                                        accessibilityRole="button"
                                        accessibilityLabel={this.state.showPassword ? "Hide password" : "Show password"}
                                        onPress={() => this.setState({showPassword: !this.state.showPassword})}
                                        style={styles.passwordVisibilityButton}
                                    >
                                        <Ionicons
                                            name={this.state.showPassword ? "eye-off-outline" : "eye-outline"}
                                            size={20}
                                            color={currentTheme.inactiveTint}
                                        />
                                    </TouchableOpacity>
                                </View>
                                {/* Keep account options together directly below the password field. */}
                                <View style={styles.accountOptions}>
                                    <CheckBox
                                        style={styles.checkbox}
                                        value={this.state.rememberMe}
                                        onValueChange={() =>
                                            this.setState({rememberMe: !this.state.rememberMe})
                                        }
                                        color={this.state.rememberMe ? currentTheme.headerTitle : undefined}
                                        testID="rememberMeCheckBox"
                                    />
                                    <Text style={styles.label}>Remember me</Text>
                                    <TouchableOpacity
                                        accessibilityRole="button"
                                        accessibilityLabel="About Remember me"
                                        onPress={() => Alert.alert(
                                            "Remember me",
                                            "We’ll remember your username or email on this device.",
                                            [{text: "Got it", style: "cancel"}]
                                        )}
                                        style={styles.infoButton}
                                        testID="rememberSignInInfo"
                                    >
                                        <Ionicons
                                            name="information-circle-outline"
                                            size={18}
                                            color={currentTheme.inactiveTint}
                                        />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        accessibilityRole="button"
                                        onPress={() => navigate("ForgotPassword")}
                                        style={styles.forgot}
                                    >
                                        <Text style={styles.linkText}>Forgot password?</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.buttonContainer}>
                                    <Button
                                        autoCapitalize="none"
                                        style={styles.button2}
                                        mode="contained"
                                        onPress={this.checkInput}
                                        loading={this.state.signingIn}
                                        disabled={this.state.signingIn}
                                    >
                                        <Text style={styles.buttonText2}>
                                            Sign in
                                        </Text>
                                    </Button>
                                </View>

                                {/* Social sign-in controls keep their native provider styling and availability. */}
                                <GoogleSignInButton showDivider />
                                {Platform.OS === "ios" && <AppleSignInButton />}

                                <View style={styles.signUpPrompt}>
                                    <Text style={styles.promptText}>Don’t have an account? </Text>
                                    <TouchableOpacity
                                        accessibilityRole="button"
                                        onPress={() => navigate("SignUp1")}
                                    >
                                        <Text style={styles.linkText}>Sign up</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </ScreenWrapper>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) => StyleSheet.create({
    passwordContainer: {
        width: 300,
        flexDirection: "row",
        alignItems: "center",
        marginTop: 8,
        backgroundColor: theme.cardBackground,
        borderRadius: 10,
    },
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
    passwordInput: {
        flex: 1,
        width: undefined,
        marginTop: 0,
        paddingRight: 4,
    },
    passwordVisibilityButton: {
        height: 40,
        paddingHorizontal: 12,
        justifyContent: "center",
        alignItems: "center",
    },

    opacity: {
        marginTop: 6,
    },

    accountOptions: {
        width: 300,
        flexDirection: "row",
        alignItems: "center",
        marginTop: 10,
    },

    forgot: {
        marginLeft: "auto",
        paddingVertical: 8,
    },

    linkText: {
        fontSize: 14,
        fontWeight: "600",
        color: theme.headerTitle,
    },

    signUpPrompt: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginTop: 24,
    },

    promptText: {
        fontSize: 14,
        color: theme.text,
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
        marginLeft: 8,
        color: theme.text,
        fontSize: 14,
    },
    infoButton: {
        padding: 6,
        justifyContent: "center",
        alignItems: "center",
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
