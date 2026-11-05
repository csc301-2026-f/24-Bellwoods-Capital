import React, {useEffect, useMemo, useRef, useState} from "react";
import {
    AccessibilityInfo,
    Animated,
    Easing,
    StyleSheet,
    View,
} from "react-native";
import ThumbsUpIcon from "./ThumbsUpIcon";
import {categories, colors} from "../theme/tokens";

const DURATION_MS = 3200;
const PARTICLE_COUNT = 48;
// The redesign's quiet palette: evergreen and gold, plus the journey category colours.
const COLORS = [colors.accent, colors.gold, categories.gratitude.dot, categories.kindness.dot,
    categories.mindfulness.dot, categories.movement.dot, categories.sleep.dot];

function getBadgeSize({width, height}) {
    const shortestSide = Math.min(width, height);
    // Use the shorter side so landscape and split-screen layouts still have room for the pop animation.
    return Math.min(220, Math.max(96, shortestSide * 0.35), shortestSide * 0.6);
}

function createConfetti() {
    return Array.from({length: PARTICLE_COUNT}, (_, index) => ({
        color: COLORS[index % COLORS.length],
        left: Math.random(),
        delay: Math.random() * 0.22,
        drift: (Math.random() - 0.5) * 100,
        rotation: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
        size: 6 + Math.random() * 6,
    }));
}

function useReducedMotion() {
    const [reducedMotion, setReducedMotion] = useState(null);

    useEffect(() => {
        let subscribed = true;
        let preferenceChanged = false;
        const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
            preferenceChanged = true;
            setReducedMotion(value);
        });

        AccessibilityInfo.isReduceMotionEnabled()
            .then(value => {
                // A live preference change takes precedence over this initial async read.
                if (subscribed && !preferenceChanged) setReducedMotion(value);
            })
            .catch(() => {
                if (subscribed && !preferenceChanged) setReducedMotion(true);
            });

        return () => {
            subscribed = false;
            subscription.remove();
        };
    }, []);

    return reducedMotion;
}

function ConfettiPiece({piece, progress, width, height}) {
    // Each piece uses a different slice of one shared, native-driven timeline.
    const fall = progress.interpolate({
        inputRange: [piece.delay, piece.delay + 0.72],
        outputRange: [0, 1],
        extrapolate: "clamp",
    });

    return (
        <Animated.View
            style={[
                styles.confetti,
                {
                    backgroundColor: piece.color,
                    width: piece.size,
                    height: piece.size * 1.6,
                    left: piece.left * width,
                    transform: [
                        {translateY: fall.interpolate({inputRange: [0, 1], outputRange: [-24, height + 24]})},
                        {translateX: fall.interpolate({inputRange: [0, 1], outputRange: [0, piece.drift]})},
                        {rotate: fall.interpolate({inputRange: [0, 1], outputRange: ["0deg", `${piece.rotation}deg`]})},
                    ],
                },
            ]}
        />
    );
}

export default function QuestCompletionCelebration() {
    const progress = useRef(new Animated.Value(0)).current;
    const pieces = useMemo(createConfetti, []);
    const reducedMotion = useReducedMotion();
    const [size, setSize] = useState({width: 0, height: 0});
    const [finished, setFinished] = useState(false);
    const ready = size.width > 0 && size.height > 0;
    const badgeSize = getBadgeSize(size);

    useEffect(() => {
        if (!ready || reducedMotion === null || finished) return;

        if (reducedMotion) {
            const timeout = setTimeout(() => setFinished(true), DURATION_MS);
            return () => clearTimeout(timeout);
        }

        progress.setValue(0);
        const animation = Animated.timing(progress, {
            toValue: 1,
            duration: DURATION_MS,
            easing: Easing.linear,
            useNativeDriver: true,
            isInteraction: false,
        });
        animation.start(({finished: completed}) => {
            if (completed) setFinished(true);
        });

        return () => animation.stop();
    }, [ready, reducedMotion, finished, progress]);

    function measureOverlay({nativeEvent: {layout}}) {
        setSize({width: layout.width, height: layout.height});
    }

    if (finished) return null;

    return (
        <View
            testID="quest-completion-celebration"
            pointerEvents="none"
            style={styles.overlay}
            onLayout={measureOverlay}
        >
            {ready && reducedMotion === false && (
                <View testID="quest-completion-confetti" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {pieces.map((piece, index) => (
                        <ConfettiPiece key={index} piece={piece} progress={progress} {...size} />
                    ))}
                </View>
            )}
            {ready && reducedMotion !== null && (
                <Animated.View
                    accessible
                    accessibilityRole="image"
                    accessibilityLabel="Quest complete. Great job!"
                    style={[
                        styles.badge,
                        {width: badgeSize, height: badgeSize, borderRadius: badgeSize / 2},
                        !reducedMotion && {
                            opacity: progress.interpolate({inputRange: [0, 0.08, 0.78, 1], outputRange: [0, 1, 1, 0]}),
                            transform: [{scale: progress.interpolate({inputRange: [0, 0.12, 0.2, 1], outputRange: [0.5, 1.15, 1, 1]})}],
                        },
                    ]}
                >
                    <ThumbsUpIcon size={badgeSize * 0.7} />
                </Animated.View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        zIndex: 10,
    },
    confetti: {
        position: "absolute",
        top: 0,
        borderRadius: 2,
    },
    badge: {
        backgroundColor: colors.accentTint,
        borderWidth: 1,
        borderColor: colors.line,
        alignItems: "center",
        justifyContent: "center",
    },
});
