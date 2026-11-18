import React, {useContext, useEffect, useState} from "react";
import {FlatList, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Checkbox, Divider, Loading, NavBar, QuestRow, Screen, SearchField, Txt, colors} from "../../ui";
import {categoryForQuest, journeyByQuestId, questMeta, questPhoto} from "../../utils/questHelpers";

// Pick the quests for a journey (route "Quest Selection"). Calls route.params.onQuestsSelected with the picked
// quests, as before. Quests already in the journey (route.params.selected, a list of names) start ticked.

const QuestPickerScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const [quests, setQuests] = useState(null);
    const [query, setQuery] = useState("");
    const [picked, setPicked] = useState([]);

    useEffect(() => {
        context.getFeaturedQuests()
            .then((list) => {
                const all = Array.isArray(list) ? list : [];
                setQuests(all);
                const names = route.params?.selected || [];
                setPicked(names.map((n) => all.find((q) => q.name === n)).filter(Boolean));
            })
            .catch(() => setQuests([]));
    }, []);

    const toggle = (quest) => setPicked((list) => (list.some((q) => q.id === quest.id)
        ? list.filter((q) => q.id !== quest.id) : [...list, quest]));

    const confirm = () => {
        route.params?.onQuestsSelected?.(picked);
        navigation.goBack();
    };

    const journeyMap = journeyByQuestId(context.journeys);
    const q = query.trim().toLowerCase();
    const shown = (quests || []).filter((x) => !q || x.name?.toLowerCase().includes(q)
        || x.description?.toLowerCase().includes(q));

    return (
        <Screen
            padded={false}
            keyboard
            header={<NavBar title="Pick quests" onBack={() => navigation.goBack()}/>}
            footer={<Button title={picked.length ? `Use ${picked.length} ${picked.length === 1 ? "quest" : "quests"}` : "Choose quests"}
                            disabled={!picked.length} onPress={confirm}/>}
        >
            {quests === null ? <Loading/> : (
                <FlatList
                    data={shown}
                    keyExtractor={(x) => String(x.id)}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 24}}
                    ItemSeparatorComponent={Divider}
                    ListHeaderComponent={(
                        <View style={{gap: 10, paddingTop: 8, paddingBottom: 6}}>
                            <View style={{flexDirection: "row"}}>
                                <SearchField value={query} onChangeText={setQuery} onClear={() => setQuery("")}
                                             placeholder="Search quests" active={!!query}/>
                            </View>
                            <Txt variant="small" color={colors.ink2}>
                                {picked.length ? `${picked.length} picked, in the order you tap them.` : "Tap quests to add them, in order."}
                            </Txt>
                        </View>
                    )}
                    renderItem={({item}) => {
                        const index = picked.findIndex((p) => p.id === item.id);
                        return (
                            <QuestRow title={item.name} meta={questMeta(item, journeyMap)}
                                      category={categoryForQuest(item, journeyMap)} image={questPhoto(item)} onPress={() => toggle(item)}
                                      accessibilityRole="checkbox" accessibilityState={{checked: index >= 0}}
                                      accessibilityLabel={`Select quest: ${item.name}`}
                                      right={<Checkbox checked={index >= 0}/>}/>
                        );
                    }}
                    ListEmptyComponent={<Txt variant="small" color={colors.ink2} style={{paddingVertical: 16}}>
                        {q ? `No quests match “${query}”.` : "No quests to pick from yet."}</Txt>}
                />
            )}
        </Screen>
    );
};

export default QuestPickerScreen;
