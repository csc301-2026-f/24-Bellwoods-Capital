import React, {useContext, useEffect, useRef, useState} from "react";
import {Keyboard, StyleSheet, TextInput, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Divider, Field, IconButton, Screen, Txt, colors, radius, size, type} from "../../ui";
import QuestSteps from "../../components/QuestSteps";
import {amountLabel, countTotal, historyLoaded, questCount, questSteps} from "../../utils/questHelpers";

const sentenceCase = (t = "") => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Doing the quest (Figma: 03 Quest, written reflection). Shows the quest's steps so they stay in view,
 * then, for number-based quests, the number to log (with the running total so far), and the written
 * answer at the very bottom. Then goes to the check-in, or straight to XP for shop quests.
 */
const QuestResponseScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const {quest, journey = null} = route.params;
    const [answer, setAnswer] = useState("");
    const [numericField, setNumericField] = useState("");
    const [busy, setBusy] = useState(false);
    // {total, times} from History, for counted quests. Stays null while loading and if History couldn't load,
    // so a failed request is never mistaken for a total of zero.
    const [sofar, setSofar] = useState(null);
    const scrollRef = useRef(null);
    const answerFocused = useRef(false);
    const steps = questSteps(quest);
    const count = quest.is_unlocked ? null : questCount(quest);
    const unit = count?.unit || "";

    // Each finish saves its number with the quest's history entry; add them up so the box goes somewhere.
    useEffect(() => {
        if (!count) return;
        let live = true;
        Promise.resolve(context.fetchQuestHistory?.())
            .then((history) => { if (live && historyLoaded(history)) setSofar(countTotal(history, quest)); })
            .catch(() => {});
        return () => { live = false; };
    }, [quest.id]);

    // The answer box sits at the bottom, under the steps: keep it in view above the keyboard while it's
    // being typed in. Only for that box, so typing the number above it never scrolls the number away.
    const showAnswer = () => scrollRef.current?.scrollToEnd?.({animated: true});
    useEffect(() => {
        const sub = Keyboard.addListener("keyboardDidShow", () => {
            if (answerFocused.current) showAnswer();
        });
        return () => sub.remove();
    }, []);

    const finish = async () => {
        if (busy) return;
        setBusy(true);
        try {
            if (quest.is_unlocked) {
                const meta = await context.getUserMeta();
                navigation.navigate("XP", {
                    quest, journey, answer,
                    oldXp: meta?.xp_carryover, oldLevel: meta?.level, oldXpRequirement: meta?.level_xp_requirement,
                });
            } else {
                // The new running total, for Quest complete (only when History loaded, so it's never short).
                const numericTotal = numericField && sofar ? sofar.total + Number(numericField) : undefined;
                navigation.navigate("Feedback", {quest, journey, answer, numericField: numericField || undefined,
                    numericTotal});
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <Screen
            keyboard
            scroll
            scrollRef={scrollRef}
            header={(
                <View style={{height: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20}}>
                    <IconButton icon="x" onPress={() => navigation.goBack()} accessibilityLabel="Close"/>
                    <View style={{flex: 1, alignItems: "center"}}>
                        <Txt variant="smallStrong" numberOfLines={1}>{quest.name}</Txt>
                        <Txt variant="caption" color={colors.ink2}>Your response</Txt>
                    </View>
                    <View style={{width: 42}}/>
                </View>
            )}
            footer={<Button title="Finish quest" onPress={finish} loading={busy} testID="finish-quest"/>}
            contentStyle={{gap: 10, paddingTop: 12}}
        >
            <QuestSteps steps={steps} compact/>
            {steps.length ? <Divider style={{marginVertical: 8}}/> : null}
            {count ? (
                <View style={{gap: 8, marginBottom: 14}}>
                    {/* The quest's own label for the number, e.g. "Time spent meditating". */}
                    <Txt variant="small" color={colors.ink2}>{sentenceCase(count.label)}</Txt>
                    <View style={styles.numberField}>
                        <TextInput
                            value={numericField}
                            onChangeText={(v) => setNumericField(v.replace(/[^0-9]/g, ""))}
                            keyboardType="number-pad"
                            placeholder="0"
                            placeholderTextColor={colors.muted}
                            selectionColor={colors.accent}
                            maxLength={5}
                            accessibilityLabel={`${count.label}${unit ? ` in ${unit}` : ""}`}
                            style={[type.body, {flex: 1, color: colors.ink, paddingVertical: 0}]}
                        />
                        {unit ? <Txt color={colors.ink2}>{unit.toLowerCase()}</Txt> : null}
                    </View>
                    <Txt variant="caption" color={colors.ink2} testID="count-so-far">
                        {!sofar ? "Optional"
                            : sofar.times
                                ? `Optional · ${amountLabel(sofar.total, count)} so far, over ${sofar.times === 1 ? "1 time" : `${sofar.times} times`}`
                                : "Optional · adds to your running total"}
                    </Txt>
                </View>
            ) : null}
            <Txt variant="heading" accessibilityRole="header">How did it go?</Txt>
            <Txt color={colors.ink2}>A sentence or two is plenty.</Txt>
            <Field
                multiline
                value={answer}
                onChangeText={setAnswer}
                placeholder="What did you notice?"
                accessibilityLabel={`Response to ${quest.name}`}
                onFocus={() => {
                    answerFocused.current = true;
                    // Moving here from the number box: the keyboard is already up, so no keyboardDidShow.
                    if (Keyboard.isVisible?.()) showAnswer();
                }}
                onBlur={() => { answerFocused.current = false; }}
                style={{marginTop: 8}}
                maxLength={500}
            />
            <Txt variant="caption" color={colors.muted} align="right">{answer.length} / 500</Txt>
        </Screen>
    );
};

const styles = StyleSheet.create({
    numberField: {
        height: size.input, borderRadius: radius.input, backgroundColor: colors.surface, borderWidth: 1,
        borderColor: colors.lineStrong, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10,
    },
});

export default QuestResponseScreen;
