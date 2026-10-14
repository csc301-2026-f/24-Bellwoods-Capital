import React from "react";
import {
    Text,
    View,
    StyleSheet,
    TextInput,
    _Button,
    Alert,
    SafeAreaView,
} from "react-native";
import {
    Button,
    Provider as PaperProvider,
} from "react-native-paper";
import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import {LinearGradient} from "expo-linear-gradient";
import ScreenWrapper from "../../components/ScreenWrapper";

export default class ForgotPassword extends React.Component {
    static contextType = NetworkContext;

    // state to keep track of email
    state = {
        email: "",
        emailSubmitted: false,
    };

    onChangeText = (key, value) => {
        this.setState({[key]: value});
    };

    // Check the input before sending data to the server
    checkInput = () => {
        const {email} = this.state;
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
                <ThemeContext.Consumer>
                    {({ currentTheme }) => {
                        const styles = createStyles(currentTheme);
                        return (
                            <SafeAreaView style={styles.container}>
                                <View style={styles.submissionContainer}>
                                    <Text style={styles.text}>
                                        Please check your email for instructions on how to
                                        reset your
                                        password.
                                    </Text>
                                </View>
                            </SafeAreaView>
                        );
                    }}
                </ThemeContext.Consumer>
            );
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <ScreenWrapper>
                            <View style={styles.inputContainer}>
                                <Text style={styles.baseText}>Forgot Password</Text>
                                <View style={styles.instructions}>
                                    <Text style={styles.text}>
                                        Please enter your email below.
                                    </Text>
                                    <Text style={styles.text}>
                                        You should recieve an email shortly
                                        with instructions on how to reset your password.
                                    </Text>
                                </View>
                                <TextInput
                                    style={styles.input}
                                    textAlign="left"
                                    placeholder="Email"
                                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                                    selectionColor={currentTheme.headerTitle}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    onChangeText={(val) => this.onChangeText("email", val)}
                                />
                                <View style={styles.buttonContainer}>
                                    <Button
                                        autoCapitalize="none"
                                        style={styles.button2}
                                        mode="contained"
                                        onPress={this.checkInput}>
                                        <Text style={styles.buttonText2}>Submit</Text>
                                    </Button>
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
    text: {
        fontSize: 16,
        fontWeight: "bold",
        textAlign: "center",
        color: theme.text,
    },
    input: {
        width: 300,
        height: 40,
        backgroundColor: theme.cardBackground,
        color: theme.text,
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 10,
        marginTop: 15,
        fontSize: 16,
        // marginTop: 40,
    },

    container: {
        flex: 1,
        alignItems: "center",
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
        alignItems: "center",
        justifyContent: "center",
        display: "flex",
        gap: 10,
        marginBottom: 20,
    },

    linearGradient: {
        flex: 1,
        alignItems: "center",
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
        marginTop: 20,
    },
    button2: {
        backgroundColor: theme.headerTitle,
    },
    buttonText2: {
        color: theme.background,
        alignItems: "center",
        justifyContent: "center",
    },
    baseText: {
        fontSize: 40,
        fontWeight: "bold",
        textAlign: "left",
        color: theme.headerTitle,
        marginBottom: 30
    },
});