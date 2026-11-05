import React from "react";
import {
    StyleSheet,
    View,
    Text
} from "react-native";
import {Title, Paragraph, Button} from "react-native-paper";
import {ThemeContext} from "../contexts/ThemeContext";
import {Ionicons} from "@expo/vector-icons";
import {useNavigation} from "@react-navigation/native";

let ChatQuestCard;
export default ChatQuestCard = ({item, props}) => {
    const navigation = useNavigation();

    return (
        <ThemeContext.Consumer>
            {({ currentTheme }) => {
                const styles = createStyles(currentTheme);
                const cardStyles = createCardStyles(currentTheme);
                return (
                    <View style={[cardStyles.cardContainer]}>
                        <Text accessibilityRole="header" style={styles.title}>{item.name}</Text>
                        <View style={{flexDirection: "row"}}>
                            <View style={{flexDirection: "row", marginTop: 5}}>
                                <Ionicons name="time-outline" size={18}
                                          accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                          color={currentTheme.text}
                                          style={{marginRight: 4}}/>
                                <Text accessibilityLabel={item.estimated_time ? `Estimated time: ${item.estimated_time} minutes` : 'Estimated time unknown'} style={{color: currentTheme.text, fontSize: 13}}>
                                    {item.estimated_time ? `${item.estimated_time} min` : "Unknown"}
                                </Text>
                            </View>
                            <View style={{
                                flexDirection: "row",
                                marginTop: 5,
                                marginLeft: 10
                            }}>
                                <Ionicons name="star-outline" size={18}
                                          accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                          color={currentTheme.text}
                                          style={{marginRight: 4}}/>
                                <Text accessibilityLabel={item.difficulty != null ? `Difficulty: ${item.difficulty}` : 'Difficulty unknown'} style={{color: currentTheme.text, fontSize: 13}}>
                                    {item.difficulty != null ? `${item.difficulty}` : "Unknown"}
                                </Text>
                            </View>
                        </View>
                        <Paragraph style={styles.paragraph}
                                   numberOfLines={3}>{item.description}</Paragraph>
                        <Button
                            style={styles.startQuestButton}
                            accessibilityLabel={`Start quest: ${item.name}`}
                            mode="elevated"
                            onPress={() =>
                                navigation.navigate("Quest Details", {
                                    quest: item,
                                    journey: null,
                                })
                            }
                        >
                            <Text style={{color: currentTheme.background}}>START QUEST</Text>
                        </Button>
                    </View>
                );
            }}
        </ThemeContext.Consumer>
    )
}

const createStyles = (theme) => StyleSheet.create({
    title: {
        fontSize: 18,
        color: theme.headerTitle,
        fontWeight: 'bold',
        flexWrap: 'wrap',
    },
    paragraph: {
        color: theme.text,
        fontSize: 12,
        flexWrap: 'wrap',
        maxWidth: '100%',
    },
    icon: {
        marginTop: 5,
    },
    startQuestButton: {
        backgroundColor: theme.headerTitle,
        width: "100%",
        marginTop: 5,
        alignSelf: 'center',
    },
});

const createCardStyles = (theme) => StyleSheet.create({
    cardContainer: {
        margin: 10,
        padding: 10,
        shadowRadius: 12,
        backgroundColor: theme.progressCardBackground,
        borderRadius: 12,
        alignSelf: 'center',
        maxWidth: '90%',
        width: '90%',
    },
});