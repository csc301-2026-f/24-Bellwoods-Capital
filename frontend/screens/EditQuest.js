import React, { useContext, useState, useEffect } from "react"; 
import { NetworkContext } from "../contexts/Networking";
import {
    ScrollView,
    StyleSheet,
    TextInput,
    View,
    Alert,
    TouchableOpacity,
    ImageBackground
} from "react-native";
import { Button, Text } from "react-native-paper";
import Slider from "@react-native-community/slider";
import { useNavigation, useRoute } from "@react-navigation/native"; 
import * as ImagePicker from "expo-image-picker";
import DropDownPicker from "react-native-dropdown-picker";
import {Ionicons, MaterialIcons} from "@expo/vector-icons";
import { ThemeContext } from "../contexts/ThemeContext";

export default function EditQuest() {
    const networkContext = useContext(NetworkContext);
    const { currentTheme } = useContext(ThemeContext);
    const navigator = useNavigation();

    // Added this to make sure quest data is properly passed to the edit quest screen
    const route = useRoute();
    const { quest: questParam } = route.params;

    const [questName, setQuestName] = useState("");
    const [nameHeight, setNameHeight] = useState(40);
    const [estimatedTime, setEstimatedTime] = useState("");
    const [surveyQuestion, setSurveyQuestion] = useState("");
    const [surveyHeight, setSurveyHeight] = useState(40);
    const [instructions, setInstructions] = useState("");
    const [instructionsHeight, setInstructionsHeight] = useState(100);
    const [explanation, setExplanation] = useState("");
    const [explanationHeight, setExplanationHeight] = useState(100);
    const [difficulty, setDifficulty] = useState(0);
    const [submitForMain, setSubmitForMain] = useState("");
    const [image, setImage] = useState(null);
    const [numericDescription, setNumericDescription] = useState("");
    const [numericUnit, setNumericUnit] = useState("");
    const [openAccessibleBy, setOpenAccessibleBy] = useState(false);
    const [accessibleBy, setAccessibleBy] = useState(3);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const accessibility = [
        { label: "Everyone", value: 1 },
        { label: "Friends Only", value: 2 },
        { label: "Private", value: 3 }
    ];

    // Used to fill the form with existing data so the user does not have to restart
    useEffect(() => {
        if (questParam) {
            setQuestName(questParam.name || "");
            setEstimatedTime(questParam.estimated_time?.toString() || "");
            setSurveyQuestion(questParam.survey_question || "");
            setInstructions(questParam.instructions || "");
            setExplanation(questParam.explanation || "");
            setDifficulty(questParam.difficulty || 0);
            setImage(questParam.media ? { uri: questParam.media } : null);
            setNumericDescription(questParam.numeric_description || "");
            setNumericUnit(questParam.numeric_unit || "");
            setAccessibleBy(questParam.access || 3);
        }
    }, []);

    const handleSubmission = async () => {
        if (isSubmitting) return;

        const validationMessages = [];
        if (!questName.trim()) validationMessages.push("Please fill in the Quest Title field.");
        if (!instructions.trim()) validationMessages.push("Please fill in the Instructions field.");
        if (!explanation.trim()) validationMessages.push("Please fill in the Explanation field.");
        if (numericUnit && !numericDescription) validationMessages.push("Please fill in the Numeric Description field.");
        if (estimatedTime && isNaN(parseInt(estimatedTime, 10))) validationMessages.push("Estimated Time must be a number.");

        if (validationMessages.length > 0) {
            Alert.alert("Validation Error", validationMessages.join("\n"));
            return;
        }

        setIsSubmitting(true);
        try {
            // Using updateQuest instead of newQuest since we are not creating a new quest like CreateQuest
            const updateResponse = await networkContext.updateQuest(
                questParam.id,
                questName,
                surveyQuestion,
                estimatedTime,
                difficulty,
                image,
                numericDescription,
                numericUnit,
                instructions,
                explanation,
                accessibleBy
            );
            if (!updateResponse || updateResponse.length === 0) {
                setIsSubmitting(false);
                return;
            }
            navigator.goBack();
        } catch (error) {
            setIsSubmitting(false);
            console.error("Error updating quest:", error);
            Alert.alert("Error", "Failed to update quest. Please try again.");
        }
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.All,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1
        });

        if (!result.canceled) setImage(result.assets[0]);
    };

    const styles = createStyles(currentTheme);

    return (
        <ScrollView contentContainerStyle={styles.scrollContainer}>
            <View>
                <Text style={styles.inputLabel}>Quest Image</Text>
                <TouchableOpacity style={styles.imageContainer} onPress={pickImage}>
                    {image ? (
                        <ImageBackground source={{ uri: image.uri }} style={styles.image} imageStyle={{ borderRadius: 10 }}>
                            <View style={styles.imageOverlay} />
                            <MaterialIcons name="edit" size={48} color="white" />
                        </ImageBackground>
                    ) : (
                        <Ionicons name="image" size={48} color={currentTheme.text} />
                    )}
                </TouchableOpacity>

                {image && (
                    <View style={styles.buttonContainer}>
                        <Button style={styles.button} onPress={() => setImage(null)}>
                            <Text style={styles.buttonText}>Remove Image</Text>
                        </Button>
                    </View>
                )}

                <Text style={styles.inputLabel}>Quest Title</Text>
                <TextInput
                    style={[styles.inputBig, { height: Math.max(40, nameHeight) }]}
                    multiline
                    placeholder="Quest Title"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    selectionColor={currentTheme.headerTitle}
                    value={questName}
                    onChangeText={setQuestName}
                    onContentSizeChange={(e) => setNameHeight(e.nativeEvent.contentSize.height)}
                />

                <Text style={styles.inputLabel}>Accessible By</Text>
                <DropDownPicker
                    style={styles.dropDown}
                    textStyle={{ color: currentTheme.text, fontSize: 16 }}
                    open={openAccessibleBy}
                    value={accessibleBy}
                    items={accessibility}
                    setValue={setAccessibleBy}
                    setOpen={setOpenAccessibleBy}
                    dropDownContainerStyle={{
                        backgroundColor: currentTheme.cardBackground,
                        borderColor: "transparent",
                        width: 300,
                    }}
                    listItemLabelStyle={{ color: currentTheme.inactiveTint, paddingLeft: 10 }}
                    selectedItemLabelStyle={{ color: currentTheme.text }}
                    arrowIconStyle={{ tintColor: currentTheme.inactiveTint }}
                />

                <Text style={styles.inputLabel}>Survey Question (Optional)</Text>
                <TextInput
                    style={[styles.inputBig, { height: Math.max(40, surveyHeight) }]}
                    multiline
                    placeholder="Question for quest feedback"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    selectionColor={currentTheme.headerTitle}
                    value={surveyQuestion}
                    onChangeText={setSurveyQuestion}
                    onContentSizeChange={(e) => setSurveyHeight(e.nativeEvent.contentSize.height)}
                />

                <Text style={styles.inputLabel}>Instructions</Text>
                <TextInput
                    style={[styles.inputBig, { height: Math.max(40, instructionsHeight) }]}
                    multiline
                    placeholder="How to complete this quest"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    selectionColor={currentTheme.headerTitle}
                    value={instructions}
                    onChangeText={setInstructions}
                    onContentSizeChange={(e) => setInstructionsHeight(e.nativeEvent.contentSize.height)}
                />

                <Text style={styles.inputLabel}>Why do this quest?</Text>
                <TextInput
                    style={[styles.inputBig, { height: Math.max(40, explanationHeight) }]}
                    multiline
                    placeholder="How does this quest benefit me?"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    selectionColor={currentTheme.headerTitle}
                    value={explanation}
                    onChangeText={setExplanation}
                    onContentSizeChange={(e) => setExplanationHeight(e.nativeEvent.contentSize.height)}
                />

                <Text style={styles.inputLabel}>Estimated Time</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Estimated time in minutes"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    selectionColor={currentTheme.headerTitle}
                    value={estimatedTime}
                    onChangeText={setEstimatedTime}
                />

                <Text style={styles.inputLabel}>Numerical Fields (Optional)</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Numeric Description"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    value={numericDescription}
                    onChangeText={setNumericDescription}
                />
                <TextInput
                    style={styles.input}
                    placeholder="Unit (e.g., round, minutes)"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    value={numericUnit}
                    onChangeText={setNumericUnit}
                />

                <Text style={styles.example}>
                    E.g. No. of Completed <Text style={{ fontWeight: "bold", color: currentTheme.text }}>
                    {!numericDescription ? "Push Ups" : numericDescription}
                </Text>: <Text style={{ fontWeight: "bold", color: currentTheme.text }}>
                    {!numericUnit ? 7 : numericUnit}
                </Text> times
                </Text>

                <View style={styles.sliderContainer}>
                    <Text style={styles.sliderText}>Quest Difficulty: {difficulty}</Text>
                    <Slider
                        style={styles.slider}
                        minimumValue={1}
                        maximumValue={10}
                        step={1}
                        value={difficulty}
                        onValueChange={setDifficulty}
                        minimumTrackTintColor={currentTheme.headerTitle}
                        maximumTrackTintColor={currentTheme.inactiveTint}
                        thumbTintColor={currentTheme.headerTitle}
                    />
                </View>

                <View style={styles.buttonContainer}>
                    <Button style={styles.button} mode="contained" onPress={handleSubmission} disabled={isSubmitting}>
                        <Text style={styles.buttonText}>{isSubmitting ? "Updating..." : "Update Quest"}</Text>
                    </Button>
                </View>
            </View>
        </ScrollView>
    );
}

const createStyles = (theme) => StyleSheet.create({
    scrollContainer: {
        flexGrow: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: theme.background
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
        fontSize: 16
    },
    inputBig: {
        width: 300,
        backgroundColor: theme.cardBackground,
        color: theme.text,
        paddingHorizontal: 15,
        borderRadius: 10,
        marginTop: 8,
        fontSize: 16
    },
    inputLabel: {
        color: theme.text,
        fontWeight: "700",
        fontSize: 16,
        marginTop: 15
    },
    dropDown: {
        width: 300,
        height: 40,
        backgroundColor: theme.cardBackground,
        borderColor: "transparent",
        borderRadius: 10,
        marginTop: 8
    },
    button: {
        marginTop: 20,
        width: 185,
        backgroundColor: theme.headerTitle
    },
    buttonText: {
        color: theme.background,
        textAlign: "center"
    },
    buttonContainer: {
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 20
    },
    sliderContainer: {
        marginTop: 10,
        marginHorizontal: 10,
        alignItems: "center"
    },
    sliderText: {
        fontSize: 16,
        textAlign: "center",
        fontWeight: "bold",
        color: theme.text
    },
    slider: { width: "100%", height: 40 },
    example: {
        width: 300,
        marginTop: 8,
        fontSize: 16,
        color: theme.text
    },
    imageContainer: {
        width: 300,
        aspectRatio: 16 / 9,
        backgroundColor: theme.cardBackground,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: theme.text + "99",
        justifyContent: "center",
        alignItems: "center",
        overflow: "hidden",
        marginBottom: 10,
        marginTop: 10
    },
    image: { flex: 1, width: "100%", justifyContent: "center", alignItems: "center" },
    imageOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0,0,0,0.5)"
    },
    imagePlaceholder: {
        fontSize: 18,
        fontWeight: "600",
        color: theme.inactiveTint
    }
});

