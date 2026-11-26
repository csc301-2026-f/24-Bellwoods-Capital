import React, {useEffect, useRef} from "react";
import {Animated, Modal, StyleSheet, View} from "react-native";
import {Card, Icon, IconWell, Txt, colors} from "../ui";
import {isReduceMotion} from "../ui/motion";

// Sparkles around the card, in the redesign's evergreen and gold.
const SPARKLES = [
    {top: -24, left: 24, color: colors.gold},
    {top: -18, right: 40, color: colors.accent},
    {top: 32, left: -16, color: colors.accent},
    {bottom: -22, left: 70, color: colors.gold},
    {bottom: -24, right: 24, color: colors.accent},
    {top: 24, right: -16, color: colors.gold},
];

// Who else can see a quest, by its access level (see ACCESS in FormBits). Only-you quests add nothing.
const AUDIENCE = {
    1: "Anyone on Thrive can see it on your profile.",
    2: "Your buddies can see it on your profile.",
};

/**
 * "Quest created" card shown for a few seconds after a quest is saved, then onFinish.
 * It says where the quest went (You → Created by you) and, for public or buddies-only quests, who can see it.
 */
export default function QuestCreationSuccess({questName, onFinish, title = "Quest created", access}) {
    const audience = AUDIENCE[Number(access)];
    const progress = useRef(new Animated.Value(0)).current;
    const calm = useRef(isReduceMotion()).current;

    useEffect(() => {
        const animation = Animated.sequence([
            Animated.timing(progress, {toValue: 1, duration: 250, useNativeDriver: true}),
            Animated.delay(2600),
            Animated.timing(progress, {toValue: 0, duration: 400, useNativeDriver: true}),
        ]);
        animation.start(({finished}) => {
            if (finished) onFinish();
        });
        // Leaving the screen early must not trigger a delayed navigation.
        return () => animation.stop();
    }, [progress, onFinish]);

    return (
        <Modal transparent visible animationType="none" onRequestClose={() => {}} statusBarTranslucent>
            <View style={styles.overlay}>
                <Animated.View
                    testID="quest-creation-success"
                    accessibilityRole="alert"
                    accessibilityLabel={`${title}: ${questName}. Saved to You, Created by you.${audience ? ` ${audience}` : ""}`}
                    style={[styles.celebration, {
                        opacity: progress,
                        transform: calm ? [] : [{scale: progress.interpolate({inputRange: [0, 1], outputRange: [0.92, 1]})}],
                    }]}
                >
                    {SPARKLES.map(({color, ...position}, index) => (
                        <View key={index} testID="quest-success-sparkle" accessible={false}
                              style={[styles.sparkle, position]}>
                            <Icon name="sparkle" size={20} color={color} weight="fill"/>
                        </View>
                    ))}
                    <Card padded style={{gap: 12}}>
                        <View style={styles.card}>
                            <IconWell icon="check" color={colors.accent} bg={colors.accentTint} size={48}/>
                            <View style={{flex: 1, gap: 2}}>
                                <Txt variant="caption" color={colors.ink2}>{title}</Txt>
                                <Txt variant="cardTitle" style={{flexShrink: 1}}>{questName}</Txt>
                            </View>
                        </View>
                        <View style={styles.where} testID="quest-saved-where">
                            <Icon name="pencil-simple" size={16} color={colors.ink2} style={{marginTop: 2}}/>
                            <Txt variant="small" color={colors.ink2} style={{flex: 1}}>
                                Saved to <Txt variant="smallStrong">You → Created by you</Txt>
                                {audience ? `. ${audience}` : ""}
                            </Txt>
                        </View>
                    </Card>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.scrim},
    celebration: {width: "82%", maxWidth: 420},
    card: {flexDirection: "row", alignItems: "center", gap: 14},
    where: {flexDirection: "row", alignItems: "flex-start", gap: 8, paddingTop: 12, borderTopWidth: 1,
        borderTopColor: colors.line},
    sparkle: {position: "absolute"},
});
