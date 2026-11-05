import React, {useContext, useState} from "react";
import {StyleSheet, TextInput, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Field, IconButton, Screen, Txt, colors, radius, size, type} from "../../ui";

const sentenceCase = (t = "") => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Doing the quest (Figma: 03 Quest, written reflection). Collects the written answer and, for
 * number-based quests, the number. Then goes to the check-in, or straight to XP for shop quests.
 */
const QuestResponseScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const {quest, journey = null} = route.params;
    const [answer, setAnswer] = useState("");
    const [numericField, setNumericField] = useState("");
    const [busy, setBusy] = useState(false);
    const numeric = quest.numeric_description && quest.numeric_description !== "None";
    const unit = quest.numeric_unit && quest.numeric_unit !== "None" ? quest.numeric_unit : "";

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
                navigation.navigate("Feedback", {quest, journey, answer, numericField: numericField || undefined});
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <Screen
            keyboard
            scroll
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
            contentStyle={{gap: 10, paddingTop: 20}}
        >
            <Txt variant="title">How did it go?</Txt>
            <Txt color={colors.ink2}>A sentence or two is plenty.</Txt>
            <Field
                multiline
                value={answer}
                onChangeText={setAnswer}
                placeholder="What did you notice?"
                accessibilityLabel={`Response to ${quest.name}`}
                style={{marginTop: 8}}
                maxLength={500}
            />
            <Txt variant="caption" color={colors.muted} align="right">{answer.length} / 500</Txt>
            {numeric ? (
                <View style={{gap: 8, marginTop: 14}}>
                    {/* The quest's own label for the number, e.g. "Time spent meditating". */}
                    <Txt variant="small" color={colors.ink2}>{sentenceCase(quest.numeric_description)}</Txt>
                    <View style={styles.numberField}>
                        <TextInput
                            value={numericField}
                            onChangeText={(v) => setNumericField(v.replace(/[^0-9]/g, ""))}
                            keyboardType="number-pad"
                            placeholder="0"
                            placeholderTextColor={colors.muted}
                            selectionColor={colors.accent}
                            maxLength={5}
                            accessibilityLabel={`${quest.numeric_description}${unit ? ` in ${unit}` : ""}`}
                            style={[type.body, {flex: 1, color: colors.ink, paddingVertical: 0}]}
                        />
                        {unit ? <Txt color={colors.ink2}>{unit.toLowerCase()}</Txt> : null}
                    </View>
                    <Txt variant="caption" color={colors.ink2}>Optional</Txt>
                </View>
            ) : null}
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
