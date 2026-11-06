import React, {useCallback, useContext, useState} from "react";
import {Pressable, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Button, Card, Divider, EmptyState, Icon, Illustration, Loading, NavBar, Screen, Sheet, Toast, Txt, colors,
} from "../../ui";
import {categoryForQuest, journeyByQuestId, questMeta} from "../../utils/questHelpers";

/** Unlock shelf (Figma: 04 Unlock). Replaces the Shop tab. Route name stays "Shop". */
const UnlockScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [quests, setQuests] = useState(null);
    const [owned, setOwned] = useState([]);
    const [confirm, setConfirm] = useState(null);
    const [busy, setBusy] = useState(false);
    const [toast, setToast] = useState(null);

    const load = useCallback(async () => {
        // The shop only lists quests you haven't bought. Bought ones join the main quest list in Explore,
        // and show under "Unlocked" here (from that list).
        const [locked, all] = await Promise.all([context.getLockedQuests(), context.getFeaturedQuests(true),
            context.getCoins()]);
        setQuests(Array.isArray(locked) ? locked : []);
        setOwned((Array.isArray(all) ? all : []).filter((q) => q.is_unlocked === true || q.is_unlocked === "True"));
    }, []);

    useFocusEffect(useCallback(() => {
        load();
    }, [load]));

    const journeyMap = journeyByQuestId(context.journeys);
    const coins = context.coins ?? 0;
    const available = (quests || []).filter((q) => !q.is_unlocked);
    const unlocked = owned;

    const unlock = async () => {
        if (busy) return;
        setBusy(true);
        const q = confirm;
        const result = await context.unlockQuest(q.id);
        setBusy(false);
        setConfirm(null);
        if (result) {
            setQuests((list) => (list || []).filter((x) => x.id !== q.id));
            setToast(`${q.name} unlocked. It’s in your quest list now.`);
            load();
        }
    };

    const start = (q) => navigation.navigate("Quest Details", {quest: q, journey: null});

    return (
        <Screen scroll header={<NavBar title="Unlock quests" onBack={() => navigation.goBack()}/>}
                contentStyle={{gap: 14}}
                overlay={<Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>}>
            <Card padded style={{gap: 6}}>
                <Txt variant="caption" color={colors.ink2}>Your coins</Txt>
                <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                    <Icon name="coin" size={30} color={colors.gold} weight="fill"/>
                    <Txt variant="numeral">{coins}</Txt>
                </View>
                <Txt variant="small" color={colors.ink2}>You earn coins for every quest you finish.</Txt>
            </Card>
            {quests === null ? <Loading/> : quests.length === 0 && unlocked.length === 0 ? (
                <EmptyState icon="lock-simple" title="Nothing to unlock yet" body="New quests show up here over time."/>
            ) : (
                <>
                    {available.length ? <Txt variant="bodyStrong">Available to unlock</Txt> : null}
                    <View>
                        {available.map((q, i) => {
                            const affordable = coins >= q.unlock_price;
                            return (
                                <View key={q.id}>
                                    {i > 0 ? <Divider/> : null}
                                    <View style={{flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10}}>
                                        <Illustration name={categoryForQuest(q, journeyMap)} width={60} height={60} radius={15}/>
                                        <View style={{flex: 1, gap: 2}}>
                                            <Txt variant="bodyStrong" color={affordable ? colors.ink : colors.ink2}>{q.name}</Txt>
                                            <Txt variant="caption" color={colors.ink2}>{questMeta(q, journeyMap)}</Txt>
                                        </View>
                                        <Pressable onPress={() => setConfirm(q)}
                                                   accessibilityRole="button"
                                                   accessibilityLabel={`Unlock ${q.name} with ${q.unlock_price} coins`}
                                                   style={{height: 36, borderRadius: 12, paddingHorizontal: 12, gap: 6,
                                                       flexDirection: "row", alignItems: "center", borderWidth: 1,
                                                       borderColor: colors.lineStrong}}>
                                            <Icon name={affordable ? "coin" : "lock-simple"} size={14}
                                                  color={affordable ? colors.gold : colors.muted} weight="fill"/>
                                            <Txt variant="smallStrong" color={affordable ? colors.ink : colors.muted}>
                                                {q.unlock_price}
                                            </Txt>
                                        </Pressable>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                    {unlocked.length ? <Txt variant="bodyStrong">Unlocked</Txt> : null}
                    <View>
                        {unlocked.map((q, i) => (
                            <View key={q.id}>
                                {i > 0 ? <Divider/> : null}
                                <Pressable onPress={() => start(q)}
                                           style={{flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10}}>
                                    <Illustration name={categoryForQuest(q, journeyMap)} width={60} height={60} radius={15}/>
                                    <View style={{flex: 1, gap: 2}}>
                                        <Txt variant="bodyStrong">{q.name}</Txt>
                                        <Txt variant="caption" color={colors.accent}>Ready to start</Txt>
                                    </View>
                                    <Icon name="check-circle" size={22} color={colors.accent} weight="fill"/>
                                </Pressable>
                            </View>
                        ))}
                    </View>
                </>
            )}
            <Sheet visible={!!confirm} onClose={() => setConfirm(null)} gap={10}>
                {confirm ? (
                    <>
                        <Illustration name={categoryForQuest(confirm, journeyMap)} height={150} radius={18}/>
                        <Txt variant="heading" style={{marginTop: 6}}>Unlock {confirm.name}?</Txt>
                        <Txt variant="small" color={colors.ink2}>
                            {coins >= confirm.unlock_price
                                ? `This uses ${confirm.unlock_price} of your ${coins} coins. It stays unlocked for good.`
                                : `You need ${confirm.unlock_price - coins} more coins. Finish a few more quests and come back.`}
                        </Txt>
                        <View style={{height: 6}}/>
                        {coins >= confirm.unlock_price ? (
                            <Button title={`Unlock for ${confirm.unlock_price} coins`} onPress={unlock} loading={busy}/>
                        ) : null}
                        <Button variant="ghost" title="Not now" onPress={() => setConfirm(null)}/>
                    </>
                ) : null}
            </Sheet>
        </Screen>
    );
};

export default UnlockScreen;
