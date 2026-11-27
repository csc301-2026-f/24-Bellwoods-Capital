import React from "react";
import {View} from "react-native";
import {Divider, Txt, colors} from "../ui";

/** "How to do it": a quest's numbered steps. `compact` tightens the rows for the response screen. */
export default function QuestSteps({steps, compact = false, style}) {
    if (!steps?.length) return null;
    return (
        <View style={style}>
            <Txt variant="bodyStrong" style={{marginBottom: 4}} accessibilityRole="header">How to do it</Txt>
            {steps.map((step, i) => (
                <View key={i}>
                    {i > 0 ? <Divider/> : null}
                    <View style={{flexDirection: "row", gap: 14, paddingVertical: compact ? 9 : 12}}>
                        <Txt variant="cardTitle" color={colors.accent} style={{width: 18}}>{i + 1}</Txt>
                        <Txt style={{flex: 1}}>{step}</Txt>
                    </View>
                </View>
            ))}
        </View>
    );
}
