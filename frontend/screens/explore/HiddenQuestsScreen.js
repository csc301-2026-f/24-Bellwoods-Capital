import React, {useCallback, useContext, useState} from "react";
import {FlatList, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Divider, EmptyState, Illustration, Loading, NavBar, Screen, Toast, Txt, colors} from "../../ui";
import {categoryForQuest, journeyByQuestId, questMeta, questPhoto} from "../../utils/questHelpers";

/** Hidden quests (Figma: 04 Hidden quests). Restore puts a quest back in Explore. */
const HiddenQuestsScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [quests, setQuests] = useState(null);
    const [restoring, setRestoring] = useState(null);
    const [toast, setToast] = useState(null);

    useFocusEffect(useCallback(() => {
        context.getHiddenQuests().then((list) => setQuests(Array.isArray(list) ? list : []));
    }, [context.token]));

    const journeyMap = journeyByQuestId(context.journeys);

    const restore = async (quest) => {
        setRestoring(quest.id);
        const result = await context.unhideQuest(quest.id);
        setRestoring(null);
        if (result?.hidden === false && result.quest_id === quest.id) {
            setQuests((list) => (list || []).filter((q) => q.id !== quest.id));
            setToast(`${quest.name} is back in Explore`);
            await context.getFeaturedQuests(true);
        }
    };

    return (
        <Screen
            header={<NavBar title="Hidden quests" onBack={() => navigation.goBack()}/>}
            padded={false}
            contentStyle={{paddingTop: 0}}
            overlay={<Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>}
        >
            {quests === null ? <Loading/> : (
                <FlatList
                    data={quests}
                    keyExtractor={(q) => String(q.id)}
                    contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 32}}
                    ItemSeparatorComponent={Divider}
                    ListHeaderComponent={quests.length ? (
                        <Txt variant="small" color={colors.ink2} style={{paddingTop: 8, paddingBottom: 6}}>
                            Hidden quests don’t appear in Explore. Restore one to bring it back.
                        </Txt>
                    ) : null}
                    renderItem={({item}) => (
                        <View style={{flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10}}>
                            <Illustration name={categoryForQuest(item, journeyMap)} uri={questPhoto(item)} width={56} height={56} radius={15}/>
                            <View style={{flex: 1, gap: 2}}>
                                <Txt variant="bodyStrong" numberOfLines={1}>{item.name}</Txt>
                                <Txt variant="caption" color={colors.ink2} numberOfLines={1}>
                                    {questMeta(item, journeyMap)}
                                </Txt>
                            </View>
                            <Button small inline variant="secondary" title="Restore" loading={restoring === item.id}
                                    onPress={() => restore(item)}/>
                        </View>
                    )}
                    ListEmptyComponent={(
                        <EmptyState icon="eye-slash" title="No hidden quests"
                                    body="Long-press a quest in Explore to hide it. It will show up here."/>
                    )}
                />
            )}
        </Screen>
    );
};

export default HiddenQuestsScreen;
