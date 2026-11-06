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

/** "Quest created" card shown for about two seconds after a new quest is saved, then onFinish. */
export default function QuestCreationSuccess({questName, onFinish}) {
    const progress = useRef(new Animated.Value(0)).current;
    const calm = useRef(isReduceMotion()).current;

    useEffect(() => {
        const animation = Animated.sequence([
            Animated.timing(progress, {toValue: 1, duration: 250, useNativeDriver: true}),
            Animated.delay(1400),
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
                    accessibilityLabel={`Quest created: ${questName}`}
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
                    <Card padded style={styles.card}>
                        <IconWell icon="check" color={colors.accent} bg={colors.accentTint} size={48}/>
                        <View style={{flex: 1, gap: 2}}>
                            <Txt variant="caption" color={colors.ink2}>Quest created</Txt>
                            <Txt variant="cardTitle" style={{flexShrink: 1}}>{questName}</Txt>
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
    sparkle: {position: "absolute"},
});
