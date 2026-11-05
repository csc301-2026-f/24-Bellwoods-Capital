import React, { useContext, useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, Text, View } from "react-native";
import { ThemeContext } from "../contexts/ThemeContext";

const SPARKLES = [
    { top: -24, left: 24 },
    { top: -18, right: 40 },
    { top: 32, left: -16 },
    { bottom: -22, left: 70 },
    { bottom: -24, right: 24 },
    { top: 24, right: -16 },
];

export default function QuestCreationSuccess({ questName, onFinish }) {
    const { currentTheme } = useContext(ThemeContext);
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animation = Animated.sequence([
            Animated.timing(progress, { toValue: 1, duration: 250, useNativeDriver: true }),
            Animated.delay(1400),
            Animated.timing(progress, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]);
        animation.start(({ finished }) => {
            if (finished) onFinish();
        });
        // Leaving the screen early must not trigger a delayed navigation.
        return () => animation.stop();
    }, [progress, onFinish]);

    return (
        <Modal transparent visible animationType="none" onRequestClose={() => {}}>
            <View style={styles.overlay}>
                <Animated.View
                    testID="quest-creation-success"
                    accessibilityRole="alert"
                    accessibilityLabel={`Quest created: ${questName}`}
                    style={[styles.celebration, { opacity: progress, transform: [{
                        scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }),
                    }] }]}
                >
                    {SPARKLES.map((position, index) => (
                        <Text
                            key={index}
                            testID="quest-success-sparkle"
                            accessible={false}
                            style={[styles.sparkle, position, { color: currentTheme.headerTitle }]}
                        >✦</Text>
                    ))}
                    <View style={[styles.card, { backgroundColor: currentTheme.cardBackground }]}>
                        <Text accessible={false} style={[styles.check, { color: currentTheme.headerTitle }]}>✓</Text>
                        <View style={styles.message}>
                            <Text style={[styles.heading, { color: currentTheme.headerTitle }]}>Quest created!</Text>
                            <Text style={[styles.name, { color: currentTheme.text }]}>{questName}</Text>
                        </View>
                    </View>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.35)" },
    celebration: { width: "82%", maxWidth: 420 },
    card: { flexDirection: "row", alignItems: "center", padding: 24, borderRadius: 18, elevation: 6 },
    check: { fontSize: 32, marginRight: 16 },
    message: { flex: 1 },
    heading: { fontSize: 16, fontWeight: "700", marginBottom: 4 },
    name: { fontSize: 18, fontWeight: "600", flexShrink: 1 },
    sparkle: { position: "absolute", fontSize: 22 },
});
