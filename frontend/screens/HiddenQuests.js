import {useContext, useEffect, useState} from "react";
import {FlatList, StyleSheet, Text, View} from "react-native";
import {ActivityIndicator} from "react-native-paper";
import {useIsFocused} from "@react-navigation/native";
import QuestCard from "../components/QuestCard";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";

const HiddenQuests = ({navigation}) => {
    const {getHiddenQuests, unhideQuest, getFeaturedQuests} = useContext(NetworkContext);
    const {currentTheme} = useContext(ThemeContext);
    const isFocused = useIsFocused();
    const [quests, setQuests] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!isFocused) return;
        let active = true;

        const loadQuests = async () => {
            setIsLoading(true);
            try {
                const hiddenQuests = await getHiddenQuests();
                if (active) {
                    setQuests(Array.isArray(hiddenQuests) ? hiddenQuests : null);
                }
            } catch (error) {
                if (active) setQuests(null);
            } finally {
                if (active) setIsLoading(false);
            }
        };

        loadQuests();
        return () => {
            active = false;
        };
    }, [isFocused, getHiddenQuests]);

    const handleUnhideQuest = async (quest) => {
        const result = await unhideQuest(quest.id);
        if (result?.hidden === false && result.quest_id === quest.id) {
            setQuests((prevQuests) => prevQuests?.filter((item) => item.id !== quest.id) ?? null);
            await getFeaturedQuests(true);
        }
    };

    return (
        <View style={[styles.container, {backgroundColor: currentTheme.background}]}>
            {isLoading ? (
                <View style={styles.stateContainer}>
                    <ActivityIndicator
                        color={currentTheme.headerTitle}
                        accessibilityLabel="Loading hidden quests"
                    />
                </View>
            ) : quests !== null ? (
                <FlatList
                    data={quests}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={quests.length ? styles.list : styles.emptyList}
                    renderItem={({item}) => (
                        <QuestCard
                            item={item}
                            index={1}
                            viewingOnly={true}
                            navigation={navigation}
                            onUnhide={handleUnhideQuest}
                            handleJourneyTap={() => navigation.navigate("Quest Details", {
                                quest: item,
                                journey: null,
                            })}
                        />
                    )}
                    ListEmptyComponent={
                        <Text style={[styles.message, {color: currentTheme.text}]}>
                            There are no hidden quests.
                        </Text>
                    }
                />
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    stateContainer: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },
    emptyList: {
        flexGrow: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },
    list: {
        paddingBottom: 24,
    },
    message: {
        textAlign: "center",
    },
});

export default HiddenQuests;
