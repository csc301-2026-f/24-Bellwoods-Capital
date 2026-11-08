import "react-native-gesture-handler";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons } from "@expo/vector-icons";
import {
    StyleSheet,
    Text,
    TextInput,
    View,
    Image,
    Dimensions,
} from "react-native";
import React from "react";

import * as Linking from "expo-linking";
import { Button } from "react-native-paper";
import QuestExplanation from "../components/QuestExplanation";
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";

export default class QuestDetails extends React.Component {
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
        const netContext = this.context;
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

                            <View style={[styles.responseView, { flex: this.state.textBoxFlexValue }]}>
                                <TextInput
                                    style={styles.input}
                                    multiline
                                    placeholder="Enter your response here."
                                    accessibilityLabel={`Response to ${quest.name}`}
                                    placeholderTextColor={currentTheme.text}
                                    autoCapitalize="none"
                                    selectionColor={currentTheme.headerTitle}
                                    onChangeText={(val) => this.onChangeText("answer", val)}
                                    onFocus={() =>
                                        this.setState({ ...this.state, textBoxFlexValue: 2 })
                                    }
                                    onBlur={() =>
                                        this.setState({ ...this.state, textBoxFlexValue: 1.25 })
                                    }
                                />
                            </View>

                            {quest.numeric_description && (
                                <View style={styles.numericInputContainer}>
                                    <Text style={styles.numericDescription}>
                                        I completed {quest.numeric_description}:
                                    </Text>
                                    <TextInput
                                        selectionColor={currentTheme.headerTitle}
                                        style={styles.numericInput}
                                        placeholder="0"
                                        accessibilityLabel={`I completed ${quest.numeric_description}${quest.numeric_unit ? `, in ${quest.numeric_unit}` : ''}`}
                                        placeholderTextColor={currentTheme.text + "99"}
                                        keyboardType="numeric"
                                        onChangeText={(val) =>
                                            this.onChangeText("numericField", val)
                                        }
                                        value={this.state.numericField}
                                        textInputStyle={{ color: currentTheme.text }}
                                    />
                                    <Text style={styles.numericDescription}>{quest.numeric_unit}</Text>
                                </View>
                            )}

                            <View style={styles.buttonsView}>
                                <Button
                                    autoCapitalize="none"
                                    style={[styles.submitButton, { backgroundColor: currentTheme.headerTitle }]}
                                    title="continue"
                                    accessibilityHint={quest.is_unlocked ? 'Shows your XP' : 'Opens quest feedback'}
                                    mode="contained"
                                    onPress={async () => {
                                        try {
                                            if (quest.is_unlocked) {
                                                const oldXpData = await netContext.getUserMeta();
                                                this.props.navigation.navigate("XP", {
                                                    quest,
                                                    journey,
                                                    answer: this.state.answer,
                                                    oldXp: oldXpData.xp_carryover,
                                                    oldLevel: oldXpData.level,
                                                    oldXpRequirement: oldXpData.level_xp_requirement,
                                                });
                                            } else {
                                                this.props.navigation.navigate("Feedback", {
                                                    answer: this.state.answer,
                                                    quest,
                                                    journey,
                                                    numericField: this.state.numericField,
                                                });
                                            }
                                        } catch (error) {
                                            console.error("Error during navigation:", error);
                                        }
                                    }}
                                >
                                    <Text style={[styles.submitButtonText, { color: currentTheme.background }]}>
                                        Next
                                    </Text>
                                </Button>
                            </View>
                        </KeyboardAwareScrollView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) =>
    StyleSheet.create({
        numericInputContainer: {
            flexDirection: "row",
            alignItems: "center",
            marginHorizontal: 25,
        },
        numericDescription: {
            fontSize: 14,
            color: theme.text,
        },
        numericInput: {
            borderBottomWidth: 1,
            borderBottomColor: theme.text + "99",
            marginHorizontal: 10,
            fontSize: 14,
            width: 30,
            textAlign: "center",
            color: theme.text,
        },
        buttonsView: {
            backgroundColor: "transparent",
            paddingTop: 15,
            paddingBottom: 15,
        },
        submitButton: {
            width: "70%",
            alignSelf: "center",
            borderRadius: 50,
        },
        submitButtonText: {
            fontSize: 16,
        },
        play: {
            opacity: 0.8,
            position: "absolute",
            backgroundColor: "transparent",
            color: "#b4d6c5",
        },
        container: {
            flex: 1,
            backgroundColor: theme.background,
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
        responseView: {
            flex: 5,
            paddingTop: 2,
            marginHorizontal: 20,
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
        input: {
            marginVertical: 10,
            marginHorizontal: 5,
            padding: 8,
            borderColor: theme.text,
            color: theme.text,
            fontSize: 14,
            textAlignVertical: "top",
            backgroundColor: theme.background,
            borderWidth: 0.75,
            borderRadius: 5,
            minHeight: 66,
        },
    });
