import React, {useState} from "react";
import {TouchableOpacity, Text, ActivityIndicator, Alert, StyleSheet, View} from "react-native";
import Constants from "expo-constants";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

/*
 * "Continue with Google" button.
 *
 * Built so it can never break the login screen:
 *  - The Google sign-in library has native code that does not exist in Expo Go
 *    (or in jest). We load it inside try/catch, and if it is missing the button
 *    renders nothing, so the screen looks exactly as it did before.
 *  - If no web client ID is set in app.json (extra.googleWebClientId), the
 *    button also renders nothing. Removing that value turns the feature off.
 *  - Every Google call is wrapped in try/catch. A cancelled sign-in does
 *    nothing; any other failure shows an alert and the user can still log in
 *    with their username and password.
 *
 * Props:
 *  - onIdToken: async (idToken) => void, called with Google's ID token after a
 *    successful sign-in. If omitted, the token is only logged (for testing).
 */

const webClientId = Constants.expoConfig?.extra?.googleWebClientId;
const isExpoGo = Constants.executionEnvironment === "storeClient";

let GoogleSignin = null;
let statusCodes = {};
if (!isExpoGo && webClientId) {
    try {
        const googleSignInModule = require("@react-native-google-signin/google-signin");
        GoogleSignin = googleSignInModule.GoogleSignin;
        statusCodes = googleSignInModule.statusCodes || {};
        GoogleSignin.configure({webClientId});
    } catch (error) {
        // Native module missing (e.g. a build without it): hide the button.
        console.log("Google sign-in unavailable:", error?.message);
        GoogleSignin = null;
    }
}

if (__DEV__) {
    // Explains in the Metro terminal why the button is (or is not) shown.
    const reason = isExpoGo ? "running in Expo Go"
        : !webClientId ? "no googleWebClientId in app.json extra"
        : !GoogleSignin ? "native Google sign-in module not available in this build"
        : "ready";
    console.log("[GoogleSignInButton]", reason);
}

export const isGoogleSignInAvailable = () => GoogleSignin !== null;

const GoogleSignInButton = ({onIdToken, style}) => {
    const [loading, setLoading] = useState(false);

    if (!GoogleSignin) {
        return null;
    }

    const handlePress = async () => {
        if (loading) return;
        setLoading(true);
        try {
            await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
            if (__DEV__) console.log("[GoogleSignInButton] opening Google sign-in");
            const response = await GoogleSignin.signIn();

            // The user closed Google's account picker: not an error.
            if (response?.type === "cancelled") {
                if (__DEV__) console.log("[GoogleSignInButton] sign-in cancelled");
                return;
            }

            const idToken = response?.data?.idToken;
            if (!idToken) {
                throw new Error("Google did not return an ID token.");
            }

            if (onIdToken) {
                await onIdToken(idToken);
            } else {
                console.log("Google sign-in succeeded. Email:", response.data.user?.email,
                    "| ID token length:", idToken.length);
            }
        } catch (error) {
            if (error?.code === statusCodes.SIGN_IN_CANCELLED) {
                if (__DEV__) console.log("[GoogleSignInButton] sign-in cancelled");
                return;
            }
            if (error?.code === statusCodes.IN_PROGRESS) return;
            console.log("Google sign-in failed:", error?.code, error?.message);
            const message = error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
                ? "Google Play Services is not available on this device."
                : "Google sign-in isn't available right now. Please use your username and password.";
            Alert.alert("Google sign-in", message, [{text: "Close", style: "cancel"}]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, style]}>
            <TouchableOpacity
                style={styles.button}
                onPress={handlePress}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Continue with Google"
                testID="google-sign-in-button"
            >
                {loading ? (
                    <ActivityIndicator color="#3c4043" />
                ) : (
                    <>
                        <Icon name="google" size={20} color="#3c4043" style={styles.icon} />
                        <Text style={styles.text}>Continue with Google</Text>
                    </>
                )}
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        marginTop: 16,
    },
    button: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        width: 300,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: "#dadce0",
        backgroundColor: "#ffffff",
    },
    icon: {
        marginRight: 10,
    },
    text: {
        fontSize: 16,
        fontWeight: "500",
        color: "#3c4043",
    },
});

export default GoogleSignInButton;
