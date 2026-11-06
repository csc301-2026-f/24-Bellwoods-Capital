import React, {useContext, useState} from "react";
import {Alert, StyleSheet, View, Platform} from "react-native";
import Constants from "expo-constants";
import {NetworkContext} from "../contexts/Networking";
import {Button, Txt, colors} from "../ui";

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
 *  - showDivider: optional, shows an "or" divider above the button (hidden with it).
 *  - onIdToken: optional async (idToken) => void, called with Google's ID token
 *    after a successful sign-in. If omitted, the button logs the user in with
 *    NetworkContext.googleSignIn (the backend's /api/auth/social-login/).
 */

// Loaded once, on first use. null means Google sign-in is unavailable here.
let cachedGoogle;

function getGoogle() {
    if (cachedGoogle !== undefined) return cachedGoogle;

    const webClientId = Constants.expoConfig?.extra?.googleWebClientId;
    // iOS also needs its own client ID; without it the native module throws.
    const iosClientId = Constants.expoConfig?.extra?.googleIosClientId;
    const missingIosClientId = Platform.OS === "ios" && !iosClientId;
    const isExpoGo = Constants.executionEnvironment === "storeClient";
    cachedGoogle = null;

    if (!isExpoGo && webClientId && !missingIosClientId) {
        try {
            const googleSignInModule = require("@react-native-google-signin/google-signin");
            const GoogleSignin = googleSignInModule.GoogleSignin;
            GoogleSignin.configure(Platform.OS === "ios" ? {webClientId, iosClientId} : {webClientId});
            cachedGoogle = {GoogleSignin, statusCodes: googleSignInModule.statusCodes || {}};
        } catch (error) {
            // Native module missing (e.g. a build without it): hide the button.
            console.log("Google sign-in unavailable:", error?.message);
        }
    }

    if (__DEV__) {
        // Explains in the Metro terminal why the button is (or is not) shown.
        const reason = isExpoGo ? "running in Expo Go"
            : !webClientId ? "no googleWebClientId in app.json extra"
            : missingIosClientId ? "no googleIosClientId in app.json extra"
            : !cachedGoogle ? "native Google sign-in module not available in this build"
            : "ready";
        console.log("[GoogleSignInButton]", reason);
    }
    return cachedGoogle;
}

export const isGoogleSignInAvailable = () => getGoogle() !== null;

// Lets tests re-run the availability check with different mocks.
export const resetGoogleSignInForTests = () => {
    cachedGoogle = undefined;
};

const GoogleSignInButton = ({onIdToken, style, showDivider}) => {
    const [loading, setLoading] = useState(false);
    const network = useContext(NetworkContext);

    const google = getGoogle();
    if (!google) {
        return null;
    }
    const {GoogleSignin, statusCodes} = google;

    const handlePress = async () => {
        if (loading) return;
        setLoading(true);
        try {
            await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog: true});
            // Forget the account picked last time, so Google always shows the account
            // chooser (lets people switch accounts, e.g. after signing out of Thrive).
            await GoogleSignin.signOut().catch(() => {});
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

            if (__DEV__) console.log("[GoogleSignInButton] Google sign-in succeeded for", response.data.user?.email);
            if (onIdToken) {
                await onIdToken(idToken);
            } else if (network?.googleSignIn) {
                const loggedIn = await network.googleSignIn(idToken);
                if (!loggedIn) {
                    // Don't keep Google's account choice if our backend refused it.
                    await GoogleSignin.signOut().catch(() => {});
                }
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

    // Styled like the redesign's secondary button, so it sits under the main Log in / Continue button.
    return (
        <View style={[styles.container, style]}>
            {showDivider && (
                <View style={styles.dividerRow}>
                    <View style={styles.dividerLine}/>
                    <Txt variant="caption" color={colors.muted}>or</Txt>
                    <View style={styles.dividerLine}/>
                </View>
            )}
            <Button
                title="Continue with Google"
                variant="secondary"
                icon="google-logo"
                onPress={handlePress}
                loading={loading}
                accessibilityLabel="Continue with Google"
                testID="google-sign-in-button"
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {alignSelf: "stretch", gap: 16},
    dividerRow: {flexDirection: "row", alignItems: "center", gap: 12},
    dividerLine: {flex: 1, height: 1, backgroundColor: colors.line},
});

export default GoogleSignInButton;
