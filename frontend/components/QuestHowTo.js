import React from "react";
import {View} from "react-native";
import {Txt} from "../ui";

/** "How to do it": the quest's instructions as one block of text, with no numbered steps. */
export default function QuestHowTo({text, style}) {
    if (!text) return null;
    return (
        <View style={[{gap: 4}, style]}>
            <Txt variant="bodyStrong" accessibilityRole="header">How to do it</Txt>
            <Txt>{text}</Txt>
        </View>
    );
}
