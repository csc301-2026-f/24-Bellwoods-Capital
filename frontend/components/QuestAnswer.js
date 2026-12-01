import React from "react";
import {StyleSheet, TextInput, View} from "react-native";
import {Field, Txt, colors, radius, size, type} from "../ui";
import {amountLabel} from "../utils/questHelpers";

const sentenceCase = (t = "") => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * The part of a quest you fill in: for number-based quests the number to log (with the running total so far),
 * then the written answer. Shown at the bottom of Quest details, under "Why do this quest?".
 * `sofar` is {total, times} from History, or null while loading or if History couldn't load.
 */
const QuestAnswer = ({quest, count, sofar, numericField, onNumericChange, answer, onAnswerChange,
    onAnswerFocus, onAnswerBlur}) => {
    const unit = count?.unit || "";
    return (
        <View style={{gap: 10}}>
            {count ? (
                <View style={{gap: 8, marginBottom: 14}}>
                    {/* The quest's own label for the number, e.g. "Time spent meditating". */}
                    <Txt variant="small" color={colors.ink2}>{sentenceCase(count.label)}</Txt>
                    <View style={styles.numberField}>
                        <TextInput
                            value={numericField}
                            onChangeText={(v) => onNumericChange(v.replace(/[^0-9]/g, ""))}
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
                onChangeText={onAnswerChange}
                placeholder="What did you notice?"
                accessibilityLabel={`Response to ${quest.name}`}
                onFocus={onAnswerFocus}
                onBlur={onAnswerBlur}
                style={{marginTop: 8}}
                maxLength={500}
            />
            <Txt variant="caption" color={colors.muted} align="right">{answer.length} / 500</Txt>
        </View>
    );
};

const styles = StyleSheet.create({
    numberField: {
        height: size.input, borderRadius: radius.input, backgroundColor: colors.surface, borderWidth: 1,
        borderColor: colors.lineStrong, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10,
    },
});

export default QuestAnswer;
