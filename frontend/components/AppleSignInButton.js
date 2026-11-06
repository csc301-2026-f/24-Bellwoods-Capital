import React, {useContext, useEffect, useState} from "react";
import {ActivityIndicator, Alert, Platform, StyleSheet, View} from "react-native";
import Constants from "expo-constants";
import {NetworkContext} from "../contexts/Networking";
import {colors, radius, size} from "../theme/tokens";

/*
 * "Continue with Apple" button. iOS only.
 *
 * Built so it can never break the login screen, same idea as Google:
 *  - The Apple sign-in library has native code that does not exist in Expo Go
 *    (or in jest, or on Android). We load it inside try/catch, and if it is
 *    missing the button renders nothing.
 *  - Apple's own button is required when the app also offers Google sign-in.
 *  - A cancelled sign-in does nothing. Any other failure shows an alert, and
 *    the user can still log in with a username and password.
 */

let cachedApple;

function getApple() {
    if (cachedApple !== undefined) return cachedApple;
    cachedApple = null;

    const isExpoGo = Constants.executionEnvironment === "storeClient";
    if (Platform.OS !== "ios" || isExpoGo) {
        return cachedApple;
    }

    try {
        const apple = require("expo-apple-authentication");
        if (apple?.AppleAuthenticationButton && apple?.signInAsync) {
            cachedApple = apple;
        }
    } catch (error) {
        console.log("Apple sign-in unavailable:", error?.message);
    }
    return cachedApple;
}

export const resetAppleSignInForTests = () => {
    cachedApple = undefined;
};

const AppleSignInButton = () => {
    const network = useContext(NetworkContext);
    const [available, setAvailable] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const apple = getApple();
        if (!apple?.isAvailableAsync) {
            return undefined;
        }
        apple.isAvailableAsync()
            .then((ok) => {
                if (!cancelled) setAvailable(Boolean(ok));
            })
            .catch(() => {
                if (!cancelled) setAvailable(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    if (!available) {
        return null;
    }

    const apple = getApple();
    const AppleAuthenticationButton = apple?.AppleAuthenticationButton;
    if (!apple || !AppleAuthenticationButton) {
        return null;
    }

    const onPress = async () => {
        if (loading) return;
        setLoading(true);
        try {
            const credential = await apple.signInAsync({
                requestedScopes: [
                    apple.AppleAuthenticationScope.FULL_NAME,
                    apple.AppleAuthenticationScope.EMAIL,
                ],
            });
            if (!credential?.identityToken) {
                Alert.alert(
                    "Apple sign-in",
                    "Apple did not return a sign-in token. Please use your username and password.",
                    [{text: "Close", style: "cancel"}]
                );
                return;
            }
            if (network?.appleSignIn) {
                await network.appleSignIn(
                    credential.identityToken,
                    credential.fullName?.givenName || "",
                    credential.fullName?.familyName || ""
                );
            }
        } catch (error) {
            if (error?.code === "ERR_REQUEST_CANCELED") {
                return;
            }
            console.log("Apple sign-in failed:", error?.code, error?.message);
            Alert.alert(
                "Apple sign-in",
                "Apple sign-in isn't available right now. Please use your username and password.",
                [{text: "Close", style: "cancel"}]
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            {loading ? (
                <ActivityIndicator color={colors.ink} />
            ) : (
                <AppleAuthenticationButton
                    buttonType={apple.AppleAuthenticationButtonType.CONTINUE}
                    buttonStyle={apple.AppleAuthenticationButtonStyle.BLACK}
                    cornerRadius={radius.button}
                    style={styles.button}
                    onPress={onPress}
                    testID="apple-sign-in-button"
                />
            )}
        </View>
    );
};

// Apple's own native button (its guidelines require it), sized like the redesign's buttons.
const styles = StyleSheet.create({
    container: {
        alignSelf: "stretch",
        height: size.button,
        justifyContent: "center",
    },
    button: {
        width: "100%",
        height: size.button,
    },
});

export default AppleSignInButton;
