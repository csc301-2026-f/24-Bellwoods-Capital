import React, {useState} from "react";
import {Pressable, View} from "react-native";
import {Icon, Txt, colors} from "../ui";

/** "Why do this quest?": a dropdown that starts closed; tap the title to open or close it. */
export default function QuestWhy({text, style}) {
    const [open, setOpen] = useState(false);
    if (!text) return null;
    return (
        <View style={[{gap: 8}, style]}>
            <Pressable onPress={() => setOpen((o) => !o)} hitSlop={8} accessibilityRole="button"
                       accessibilityLabel="Why do this quest?" accessibilityState={{expanded: open}}
                       style={{flexDirection: "row", alignItems: "center", justifyContent: "space-between",
                           paddingVertical: 4}}>
                <Txt variant="cardTitle">Why do this quest?</Txt>
                <Icon name={open ? "caret-up" : "caret-down"} size={18} color={colors.ink2}/>
            </Pressable>
            {open ? <Txt color={colors.ink2}>{text}</Txt> : null}
        </View>
    );
}
