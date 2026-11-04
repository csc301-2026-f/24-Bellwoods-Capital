import "react-native-gesture-handler";
import React, {useState, useContext, useRef} from "react";
import {
    StyleSheet,
    View,
    ScrollView,
    Alert,
} from "react-native";
import {
    Text,
    Button,
} from "react-native-paper";
import {TextInput} from "react-native";
import Slider from "@react-native-community/slider";
import {KeyboardAwareScrollView} from "react-native-keyboard-aware-scroll-view";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {notifyOfNewlyCompletedAchievements} from "./Achievements";

let QuestFeedbackScreen;
export default QuestFeedbackScreen = ({route, navigation}) => {
    const netContext = useContext(NetworkContext);
    const {quest, journey, answer, numericField} = route.params;

    const [feelingRating, setFeelingRating] = useState(5);
    const [questRating, setQuestRating] = useState(5);
    const [surveyAnswer, setSurveyAnswer] = useState("");
    const [submitButtonTapped, setSubmitButtonTapped] = useState(false);
    const submitting = useRef(false);

    const submitFeedback = async () => {
        const oldXpData = await netContext.getUserMeta();
        const oldLevel = oldXpData.level;
        const oldXp = oldXpData.xp_carryover;
        const oldXpRequirement = oldXpData.level_xp_requirement;

        const oldAchievemenents = await netContext.getAllAchievements();

        let journeyCompleted = false;
        if (journey != null) {
            const completion = await netContext.completeQuest(
                journey.id,
                quest.id,
                answer,
                feelingRating,
                questRating,
                surveyAnswer,
                numericField
            );
            if (completion?.Success !== "Success") {
                throw new Error("Quest completion was not confirmed");
            }
            journeyCompleted = completion.journeyCompleted === true;
        } else if (quest.email !== undefined || (quest.is_user_quest !== undefined && quest.is_user_quest)) {
            console.log("Completing submitted quest with ID:", quest?.id);
            await netContext.completeSubmittedQuest(
                quest.id,
                answer,
                feelingRating,
                questRating,
                surveyAnswer,
                numericField
            );
        } else if (quest.is_ai_generated) {
            console.log("Completing AI generated user quest with ID:", quest?.id);
            await netContext.completeAIGeneratedUserQuest(
                quest.id,
                answer,
                feelingRating,
                questRating,
                surveyAnswer,
                numericField
            );
        } else {
            await netContext.completeQuest(
                "FeaturedQuests",
                quest.id,
                answer,
                feelingRating,
                questRating,
                surveyAnswer,
                numericField
            );
        }

        navigation.navigate("XP", {
            quest,
            journey,
            answer,
            oldXp,
            oldLevel,
            oldXpRequirement,
            journeyCompleted,
        });

        netContext.getStreak();

        const newAchievements = await netContext.getAllAchievements();
        notifyOfNewlyCompletedAchievements(oldAchievemenents, newAchievements);
    };

    const onSubmit = async () => {
        // A ref also blocks two taps before React commits the disabled button.
        if (submitting.current) return;
        submitting.current = true;
        setSubmitButtonTapped(true);
        try {
            await submitFeedback();
        } catch (error) {
            Alert.alert("Unable to submit feedback", "Please try again when you have a connection.");
        } finally {
            submitting.current = false;
            setSubmitButtonTapped(false);
        }
    };

    return (
        <ThemeContext.Consumer>
            {({currentTheme}) => {
                const styles = createStyles(currentTheme);

                return (
                    <KeyboardAwareScrollView
                        persistentScrollbar={true}
                        extraHeight={350}
                        extraScrollHeight={-50}
                        style={{backgroundColor: currentTheme.background}}
                    >
                        <Text style={styles.heading2}>Great job!</Text>
                        <Text style={styles.heading3}>How did you like this
                            quest?</Text>
                        <Text style={styles.blobText}>
                            This app is dynamic and gives different users
                            different Quests
                            and different Journey recommendations. The program
                            becomes
                            tailored to meet your individual needs and
                            circumstances. We
                            gather the information below after each quest to
                            help us
                            customize the program to you. Thank you for taking
                            the time to
                            submit it.
                        </Text>

                        <View style={styles.sliderContainer}>
                            <Text style={styles.sliderText}>
                                Rate your feeling after completing the
                                quest: {feelingRating}
                            </Text>
                            <Slider
                                style={styles.slider}
                                minimumValue={1}
                                maximumValue={10}
                                step={1}
                                value={feelingRating}
                                onValueChange={setFeelingRating}
                                minimumTrackTintColor={currentTheme.headerTitle}
                                maximumTrackTintColor={currentTheme.inactiveTint}
                                thumbTintColor={currentTheme.headerTitle}
                            />
                        </View>

                        <View style={styles.sliderContainer}>
                            <Text style={styles.sliderText}>Rate the
                                quest: {questRating}</Text>
                            <Slider
                                style={styles.slider}
                                minimumValue={1}
                                maximumValue={10}
                                step={1}
                                value={questRating}
                                onValueChange={setQuestRating}
                                minimumTrackTintColor={currentTheme.headerTitle}
                                maximumTrackTintColor={currentTheme.inactiveTint}
                                thumbTintColor={currentTheme.headerTitle}
                            />
                        </View>

                        {quest.survey_question !== "" && (
                            <View style={[styles.sliderContainer, {
                                marginBottom: 25,
                                alignItems: "center"
                            }]}>
                                <Text
                                    style={styles.heading4}>{quest.survey_question}</Text>
                                <TextInput
                                    style={[styles.input, {width: "90%"}]}
                                    multiline
                                    placeholder="Enter your response here"
                                    placeholderTextColor={currentTheme.text}
                                    autoCapitalize="none"
                                    onChangeText={setSurveyAnswer}
                                    textAlignVertical="top"
                                    selectionColor={currentTheme.headerTitle}
                                    activeUnderlineColor="transparent"
                                />
                            </View>
                        )}

                        <View style={styles.buttonsView}>
                            <Button
                                autoCapitalize="none"
                                style={styles.submitButton}
                                mode="contained"
                                onPress={onSubmit}
                                disabled={submitButtonTapped}
                                loading={submitButtonTapped}
                            >
                                <Text
                                    style={styles.submitButtonText}> Submit </Text>
                            </Button>
                        </View>
                    </KeyboardAwareScrollView>
                );
            }}
        </ThemeContext.Consumer>
    );
};

const createStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            justifyContent: 'space-between',
            backgroundColor: theme.background
        },
        heading2: {
            fontSize: 25,
            fontWeight: "bold",
            color: theme.headerTitle,
            marginLeft: 20,
            marginRight: 20,
            marginTop: 20,
            textAlign: "center"
        },
        heading3: {
            fontSize: 20,
            fontWeight: "400",
            color: theme.text,
            marginLeft: 20,
            marginRight: 20,
            marginTop: 20,
            textAlign: "center"
        },
        heading4: {
            fontSize: 15,
            color: theme.text,
            marginLeft: 20,
            marginRight: 20,
            textAlign: "center"
        },
        blobText: {
            fontSize: 14,
            textAlign: "center",
            color: theme.text,
            marginTop: 20,
            marginLeft: 20,
            marginRight: 20
        },
        sliderContainer: {
            marginTop: 35,
            marginLeft: 20,
            marginRight: 20,
            alignItems: "center"
        },
        sliderText: {fontSize: 14, color: theme.text, textAlign: "center"},
        slider: {width: "90%", height: 40},
        input: {
            marginTop: 10,
            borderColor: theme.text,
            color: theme.text,
            fontSize: 14,
            textAlignVertical: "top",
            backgroundColor: theme.background,
            borderWidth: 0.75,
            borderRadius: 5,
            minHeight: 66,
            paddingLeft: 10,
            paddingRight: 10
        },
        buttonsView: {
            backgroundColor: "transparent",
            paddingTop: 15,
            paddingBottom: 15
        },
        submitButton: {
            marginVertical: 10,
            width: "70%",
            alignSelf: "center",
            borderRadius: 50,
            backgroundColor: theme.headerTitle
        },
        submitButtonText: {color: theme.background, fontSize: 15},
    });
