// SignUp1.js
import React from 'react'
import {
    View,
    _Button,
    TextInput,
    StyleSheet,
    Alert,
    ScrollView,
    TouchableOpacity,
    Text,
} from 'react-native'
import {
    Button,
    Provider as PaperProvider
} from 'react-native-paper';
import {LinearGradient} from 'expo-linear-gradient';
import {NetworkContext} from '../../contexts/Networking'
import {ThemeContext} from '../../contexts/ThemeContext'
import ScreenWrapper from '../../components/ScreenWrapper';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import AppleSignInButton from '../../components/AppleSignInButton';


export default class SignUp1 extends React.Component {

    static contextType = NetworkContext
    state = {
        firstName: '',
        lastName: '',
        email: '',
        phone_number: '',
    }
    onChangeText = (key, val) => {
        this.setState({[key]: val})
    }
    // Check if email is correct format
    // check if phone number is correct format
    checkNewUserData = () => {
        const {firstName, lastName, email} = this.state

        if (firstName === '' || lastName === '' || email === '') {
            this.displayEmptyFieldsAlert()
            return
        }
        this.props.navigation.navigate('SignUp2', {
            firstName: this.state.firstName,
            lastName: this.state.lastName,
            email: this.state.email,
            phoneNumber: this.state.phone_number
        })
    }

    displayEmptyFieldsAlert = () => {
        Alert.alert(
            "Empty input",
            "Please make sure to fill all required fields.",
            [
                {
                    text: "Close",
                    style: "cancel"
                }
            ]
        );
    }

    render() {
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
                                        placeholder="First Name"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        onChangeText={val => this.onChangeText('firstName', val)}
                                    />
                                    <TextInput
                                        style={styles.input}
                                        textAlign="left"
                                        placeholder="Last Name"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        onChangeText={val => this.onChangeText('lastName', val)}
                                    />
                                    <TextInput
                                        style={styles.input}
                                        textAlign="left"
                                        placeholder="Email"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        onChangeText={val => this.onChangeText('email', val)}
                                    />
                                    <TextInput
                                        style={styles.input}
                                        textAlign="left"
                                        placeholder="Phone Number (Optional)"
                                        placeholderTextColor={currentTheme.inactiveTint + "99"}
                                        keyboardType="phone-pad"
                                        selectionColor={currentTheme.headerTitle}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        onChangeText={val => {
                                            // Restrict input to numbers only
                                            const numericValue = val.replace(/[^0-9]/g, '');
                                            this.onChangeText('phone_number', numericValue);
                                        }}
                                    />
                                    <View style={styles.buttonContainer}>
                                        <Button
                                            autoCapitalize="none"
                                            style={styles.button2}
                                            mode="contained"
                                            onPress={this.checkNewUserData}>
                                            <Text style={styles.buttonText2}>Continue</Text>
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
        )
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
    button: {
        marginTop: 80,
        width: 200
    },
    buttonText: {
        color: "white",
    },
    linearGradient: {
        flex: 1,
        alignItems: "center",
    },
    container: {
        flex: 1,
        alignItems: 'center'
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
})
