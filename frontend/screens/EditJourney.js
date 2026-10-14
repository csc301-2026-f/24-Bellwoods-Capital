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
import { useNavigation, useRoute } from "@react-navigation/native"; 
import * as ImagePicker from "expo-image-picker";
import DropDownPicker from "react-native-dropdown-picker";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { ThemeContext } from "../contexts/ThemeContext";

export default function EditJourney() {
    const networkContext = useContext(NetworkContext);
    const { currentTheme } = useContext(ThemeContext);
    const navigator = useNavigation();

    // Added this to make sure journey data is properly passed to the edit journey screen
    const route = useRoute();
    const { journey: journeyParam } = route.params;

    const [journeyName, setJourneyName] = useState("");
    const [nameHeight, setNameHeight] = useState(40);
    const [description, setDescription] = useState("");
    const [descriptionHeight, setDescriptionHeight] = useState(100);
    const [image, setImage] = useState(null);
    const [accessibleBy, setAccessibleBy] = useState(3);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [openAccessibleBy, setOpenAccessibleBy] = useState(false);
    const [value, setValue] = useState([]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);

    const accessibility = [
        { label: "Everyone", value: 1 },
        { label: "Friends Only", value: 2 },
        { label: "Private", value: 3 }
    ];

    // Used to fill the form with existing data so the user does not have to restart
    useEffect(() => {
        if (journeyParam) {
            setJourneyName(journeyParam.name || "");
            setDescription(journeyParam.description || "");
            setImage(journeyParam.media ? { uri: journeyParam.media } : null);
            setAccessibleBy(journeyParam.access || 3);
            // Pre-select quests that were used for the journey
            if (journeyParam.quests && journeyParam.quests.length > 0) {
                const existingQuestNames = journeyParam.quests.map(q => q.name);
                setValue(existingQuestNames);
            }
        }
    }, []);

    useEffect(() => {
        const fetchQuests = async () => {
            try {
                const response = await networkContext.getFeaturedQuests();
                const formattedItems = response.map((quest) => ({
                    label: quest.name,
                    value: quest.name,
                }));
                setItems(formattedItems);
            } catch (error) {
                console.error("Failed to fetch quests:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchQuests();
    }, []);

    const raiseValidationAlert = (messages) => {
        Alert.alert("Validation Error", messages.join("\n"));
    };

    const handleSubmission = async () => {
        if (isSubmitting) return;

        const validationMessages = [];
        if (!journeyName.trim()) validationMessages.push("Please fill in the Journey Title field.");
        if (!description.trim()) validationMessages.push("Please fill in the Description field.");
        if (!value || value.length === 0) validationMessages.push("Please fill in the Quests field.");

        if (validationMessages.length > 0) {
            raiseValidationAlert(validationMessages);
            return;
        }

        setIsSubmitting(true);
        try {
            // Using updateJourney instead of uploadJourney since we are not creating a new journey like CreateJourney
            const updateResponse = await networkContext.updateJourney(
                journeyParam.id,
                journeyName,
                description,
                image,
                value,
                accessibleBy
            );
            if (updateResponse.length === 0) {
                setIsSubmitting(false);
                return;
            }
            navigator.goBack();
        } catch (error) {
            setIsSubmitting(false);
            console.error("Error updating journey:", error);
            Alert.alert("Error", "Failed to update journey. Please try again.");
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
                <Text style={styles.inputLabel}>Journey Image</Text>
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
                        <Button style={styles.removeButton} onPress={() => setImage(null)}>
                            <Text style={styles.buttonText}>Remove Image</Text>
                        </Button>
                    </View>
                )}

                <Text style={styles.inputLabel}>Journey Title</Text>
                <TextInput
                    style={[styles.inputBig, { height: Math.max(40, nameHeight) }]}
                    multiline
                    placeholder="Journey Title"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    selectionColor={currentTheme.headerTitle}
                    value={journeyName}
                    onChangeText={setJourneyName}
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

                <Text style={styles.inputLabel}>Description</Text>
                <TextInput
                    style={[styles.inputBig, { height: Math.max(40, descriptionHeight) }]}
                    multiline
                    placeholder="What is this journey about?"
                    placeholderTextColor={currentTheme.inactiveTint + "99"}
                    selectionColor={currentTheme.headerTitle}
                    value={description}
                    onChangeText={setDescription}
                    onContentSizeChange={(e) => setDescriptionHeight(e.nativeEvent.contentSize.height)}
                />

                <Text style={styles.inputLabel}>Quests</Text>
                    <Button
                        style={styles.button2}
                        contentStyle={{ justifyContent: 'flex-start' }}
                        onPress={() => navigator.navigate("Quest Selection", {
                            onQuestsSelected: (selectedQuests) => {
                                const questNames = selectedQuests.map(quest => quest.name);
                                setValue(questNames);
                            }
                        })}
                    >
                        <Text style={{color: currentTheme.text, textAlign: "left", fontSize: 16}}>
                            {value.length > 0 ? `Selected ${value.length} Quests` : "Select Quests"}
                        </Text>
                    </Button>

                <View style={styles.buttonContainer}>
                    <Button style={styles.button} mode="contained" onPress={handleSubmission} disabled={isSubmitting}>
                        <Text style={styles.buttonText}>{isSubmitting ? "Updating..." : "Update Journey"}</Text>
                    </Button>
                </View>
            </View>
        </ScrollView>
    );
}

const createStyles = (theme) => StyleSheet.create({
    scrollContainer: {
        flexGrow: 1,
        justifyContent: "flex-start",
        alignItems: "center",
        backgroundColor: theme.background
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
        marginTop: 30,
        width: 185,
        backgroundColor: theme.headerTitle
    },
    button2: {
        width: 300,
        backgroundColor: theme.cardBackground,
        color: theme.text,
        borderRadius: 10,
        paddingVertical: 4,
        paddingHorizontal: 4,
        marginTop: 8,
        fontSize: 16,
        borderColor: 0,
    },
    removeButton: {
        width: 185,
        backgroundColor: theme.headerTitle
    },
    buttonText: {
        color: theme.background,
        textAlign: "center",
    },
    buttonContainer: {
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 5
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
    }
});

