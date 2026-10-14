import "react-native-gesture-handler";
import React from "react";
import {
    StyleSheet,
    Text,
    SafeAreaView,
    ImageBackground, View, TextInput,
} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import ScreenWrapper from "../../components/ScreenWrapper";
import {Button} from "react-native-paper";

export default class SplashScreen extends React.Component {
    static contextType = NetworkContext;

    componentDidMount = async () => {
        this.context.loadToken();
    };

    render() {
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <ScreenWrapper>
                            <View style={styles.inputContainer}>
                                <Text style={styles.baseText}>Thrive.</Text>
                            </View>
                        </ScreenWrapper>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) => StyleSheet.create({
    heading: {
        fontSize: 32,
        color: "#918573",
        textAlign: "center",
        fontWeight: "bold"
    },
    image: {
        flex: 1,
        resizeMode: "cover",
        justifyContent: "center"
    },
    baseText: {
        fontSize: 60,
        fontWeight: "bold",
        textAlign: "left",
        color: theme.headerTitle,
        marginBottom: 30
    },
    inputContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        backgroundColor: theme.background,
    },
});