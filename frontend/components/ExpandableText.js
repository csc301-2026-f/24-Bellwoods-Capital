import React, {useState} from "react";
import {Pressable, View} from "react-native";
import {Txt, colors} from "../ui";

/**
 * Text clamped to `maxLines`, with a "Read more" / "Show less" toggle that only appears
 * when the text is actually longer than that. A hidden, unclamped copy measures the real
 * line count (onTextLayout on the clamped copy can't tell how many lines were cut off).
 */
const ExpandableText = ({children, maxLines = 5, color = colors.ink2, testID = "expandable-text",
    moreLabel = "Read more", lessLabel = "Show less", ...rest}) => {
    const [expanded, setExpanded] = useState(false);
    const [overflows, setOverflows] = useState(false);

    const measure = (e) => setOverflows(e.nativeEvent.lines.length > maxLines);

    return (
        <View>
            <Txt color={color} numberOfLines={expanded ? undefined : maxLines} testID={testID} {...rest}>
                {children}
            </Txt>
            <View style={{position: "absolute", left: 0, right: 0, opacity: 0}} pointerEvents="none"
                  accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Txt color={color} onTextLayout={measure} testID={`${testID}-measure`} {...rest}>{children}</Txt>
            </View>
            {overflows ? (
                <Pressable onPress={() => setExpanded((v) => !v)} hitSlop={10} accessibilityRole="button"
                           style={{alignSelf: "flex-start", marginTop: 6}} testID={`${testID}-toggle`}>
                    <Txt variant="smallStrong">{expanded ? lessLabel : moreLabel}</Txt>
                </Pressable>
            ) : null}
        </View>
    );
};

export default ExpandableText;
