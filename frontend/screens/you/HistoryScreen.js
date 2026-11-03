import React, {useContext, useEffect, useMemo, useState} from "react";
import {FlatList, Pressable, ScrollView, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Card, Chip, EmptyState, Icon, Illustration, Loading, NavBar, Screen, SearchField, Txt, colors,
} from "../../ui";
import {categoryForJourney} from "../../theme/tokens";
import {
    categoryForQuest, historyList, journeyByQuestId, journeyLabel, realText, relativeDay, shortTime,
} from "../../utils/questHelpers";

// The backend names where a quest was done: a journey name, or one of these placeholders.
const sourceLabel = (journey, quest, journeyMap) => {
    if (journey && journey.startsWith("Your Quests")) return "Your quest";
    if (journey === "AI Generated Quests") return "For you";
    if (!journey || journey.startsWith("FeaturedQuests")) return quest ? journeyLabel(quest, journeyMap) : "Quest";
    return journeyLabel(null, null, {name: journey});
};

/** History (Figma: 06 History): searchable list of finished quests with the person's answers. */
const HistoryScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [entries, setEntries] = useState(null);
    const [quests, setQuests] = useState([]);
    const [search, setSearch] = useState("");
    const [source, setSource] = useState("All");

    useEffect(() => {
        (async () => {
            const [history, featured] = await Promise.all([context.fetchQuestHistory(), context.getFeaturedQuests()]);
            setEntries(historyList(history).sort((a, b) => new Date(b.submit_time) - new Date(a.submit_time)));
            setQuests(Array.isArray(featured) ? featured : []);
        })();
    }, []);

    const journeyMap = useMemo(() => journeyByQuestId(context.journeys), [context.journeys]);
    const questFor = (entry) => quests.find((q) => q.name === entry.quest_name);
    const labelFor = (entry) => sourceLabel(entry.journey, questFor(entry), journeyMap);
    const categoryFor = (entry) => {
        const quest = questFor(entry);
        if (quest) return categoryForQuest(quest, journeyMap);
        return categoryForJourney(entry.journey);
    };
    const sources = useMemo(() => ["All", ...new Set((entries || []).map(labelFor))], [entries, quests, journeyMap]);
    const filtered = (entries || []).filter((e) =>
        (source === "All" || labelFor(e) === source)
        && (!search || e.quest_name.toLowerCase().includes(search.toLowerCase())));

    const redo = (entry) => {
        const quest = quests.find((q) => q.name === entry.quest_name);
        if (quest) navigation.navigate("Quest Details", {quest, journey: null});
    };

    return (
        <Screen header={<NavBar title="History" onBack={() => navigation.goBack()}/>} padded={false}
                contentStyle={{paddingTop: 0}}>
            {entries === null ? <Loading/> : (
                <FlatList
                    data={filtered}
                    keyExtractor={(e) => `${e.id}-${e.journey}`}
                    contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 32, gap: 12}}
                    ListHeaderComponent={(
                        <View style={{gap: 12, paddingTop: 8, paddingBottom: 2}}>
                            <View style={{flexDirection: "row"}}>
                                <SearchField value={search} onChangeText={setSearch} onClear={() => setSearch("")}
                                             placeholder="Search your history"/>
                            </View>
                            {sources.length > 2 ? (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}
                                            contentContainerStyle={{gap: 8}}>
                                    {sources.map((s) => (
                                        <Chip key={s} small label={s} selected={source === s}
                                              dot={s !== "All" && categoryForJourney(s) !== "focus" ? categoryForJourney(s) : undefined}
                                              onPress={() => setSource(s)} accessibilityRole="radio"/>
                                    ))}
                                </ScrollView>
                            ) : null}
                        </View>
                    )}
                    renderItem={({item}) => {
                        const canRedo = quests.some((q) => q.name === item.quest_name);
                        const note = realText(item.answer);
                        return (
                            <Card padded style={{gap: 10, paddingVertical: 14, paddingHorizontal: 16}}>
                                <View style={{flexDirection: "row", alignItems: "center", gap: 12}}>
                                    <Illustration name={categoryFor(item)} width={44} height={44} radius={12}/>
                                    <View style={{flex: 1}}>
                                        <Txt variant="bodyStrong" numberOfLines={1}>{item.quest_name}</Txt>
                                        <Txt variant="caption" color={colors.ink2}>
                                            {relativeDay(item.submit_time)} · {shortTime(item.submit_time)} · {labelFor(item)}
                                        </Txt>
                                    </View>
                                    {canRedo ? (
                                        <Pressable onPress={() => redo(item)} accessibilityLabel="Do this quest again"
                                                   style={{height: 32, borderRadius: 10, paddingHorizontal: 10, gap: 5,
                                                       flexDirection: "row", alignItems: "center",
                                                       borderWidth: 2, borderBottomWidth: 3, borderColor: colors.edge, backgroundColor: colors.surface}}>
                                            <Icon name="arrows-clockwise" size={14}/>
                                            <Txt variant="captionStrong">Redo</Txt>
                                        </Pressable>
                                    ) : null}
                                </View>
                                {note ? <Txt variant="quote" color={colors.ink2}>“{note}”</Txt> : null}
                            </Card>
                        );
                    }}
                    ListEmptyComponent={(
                        <EmptyState icon="clock" title={search ? "Nothing matches" : "No quests yet"}
                                    body={search ? "Try a different search." : "Quests you finish show up here, with what you wrote."}/>
                    )}
                />
            )}
        </Screen>
    );
};

export default HistoryScreen;
