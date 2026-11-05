import "react-native-gesture-handler";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons } from "@expo/vector-icons";
import {
    StyleSheet,
    Text,
    View,
    Image,
    Dimensions,
} from "react-native";
import React from "react";

import * as Linking from "expo-linking";
import QuestExplanation from "../components/QuestExplanation";
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";

export default class QuestView extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            answer: "",
            numericField: undefined,
            textBoxFlexValue: 1.25,
        };
    }

    onChangeText = (key, value) => {
        this.setState({ [key]: value });
    };

    static contextType = NetworkContext;

    render() {
        const { quest, journey } = this.props.route.params;
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);

                    return (
                        <KeyboardAwareScrollView
                            style={styles.view2}
                            persistentScrollbar={true}
                            extraHeight={350}
                            extraScrollHeight={-50}
                        >
                            <View style={styles.view1}>
                                {quest.media && (
                                    <Image style={styles.image} source={{ uri: quest.media }} />
                                )}
                                {!quest.media && journey?.media && (
                                    <Image style={styles.image} source={{ uri: journey.media }} />
                                )}
                                {quest.video && (
                                    <Ionicons
                                        style={styles.play}
                                        name="play-circle"
                                        accessible
                                        accessibilityRole="button"
                                        accessibilityLabel={`Play video for ${quest.name}`}
                                        accessibilityHint="Opens the quest video link"
                                        size={50}
                                        onPress={() => Linking.openURL(quest.video)}
                                    />
                                )}
                            </View>

                            <Text accessibilityRole="header" style={styles.heading2}>{quest.name}</Text>
                            <Text accessibilityRole="header" style={styles.heading3Bold}>Instructions</Text>
                            <Text style={styles.heading3}>{quest.instructions}</Text>
                            <QuestExplanation quest={quest} />
                        </KeyboardAwareScrollView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) =>
    StyleSheet.create({
        play: {
            opacity: 0.8,
            position: "absolute",
            backgroundColor: "transparent",
            color: "#b4d6c5",
        },
        view1: {
            flex: 1.3,
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "center",
            shadowColor: "#222",
            shadowOffset: { width: 5, height: 3 },
            shadowRadius: 5,
            shadowOpacity: 1.0,
            useNativeDriver: false,
        },
        image: {
            width: Dimensions.get("window").width,
            height: "auto",
            aspectRatio: 16 / 9,
            resizeMode: "contain",
        },
        view2: {
            flex: 5,
            backgroundColor: theme.background,
            flexDirection: "column",
        },
        heading2: {
            fontSize: 25,
            fontWeight: "bold",
            color: theme.headerTitle,
            marginHorizontal: 25,
            marginTop: 10,
            padding: 5,
            textAlign: "center",
        },
        heading3: {
            fontSize: 15,
            color: theme.text,
            marginHorizontal: 25,
            marginVertical: 16,
        },
        heading3Bold: {
            fontSize: 18,
            color: theme.text,
            marginHorizontal: 25,
            marginTop: 16,
            fontWeight: "bold",
        },
    });
