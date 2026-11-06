import React, {useMemo} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {categories, colors} from '../../theme/tokens';

// The redesign's quiet palette: evergreen and gold, plus the journey category colours.
const COLORS = [colors.accent, colors.gold, categories.gratitude.dot, categories.kindness.dot,
    categories.mindfulness.dot, categories.movement.dot, categories.sleep.dot];

function createPieces() {
    return Array.from({length: 48}, (_, index) => ({
        color: COLORS[index % COLORS.length],
        position: Math.random(),
        delay: Math.random() * 0.18,
        drift: Math.random() - 0.5,
        spin: (Math.random() - 0.5) * 720,
        size: 0.7 + Math.random() * 0.6,
    }));
}

export default function Confetti({progress, width, height, testID}) {
    const pieces = useMemo(createPieces, []);
    const size = Math.min(12, Math.max(4, Math.min(width, height) * 0.02));
    return (
        <View testID={testID} pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {pieces.map((piece, index) => {
                const fall = progress.interpolate({inputRange: [piece.delay, piece.delay + 0.78], outputRange: [0, 1], extrapolate: 'clamp'});
                return (
                    <Animated.View key={index} style={{
                        position: 'absolute', top: 0, left: piece.position * width,
                        width: size * piece.size, height: size * piece.size * 1.6,
                        borderRadius: 2, backgroundColor: piece.color,
                        transform: [
                            {translateY: fall.interpolate({inputRange: [0, 1], outputRange: [-24, height + 24]})},
                            {translateX: fall.interpolate({inputRange: [0, 1], outputRange: [0, piece.drift * width * 0.15]})},
                            {rotate: fall.interpolate({inputRange: [0, 1], outputRange: ['0deg', `${piece.spin}deg`]})},
                        ],
                    }}/>
                );
            })}
        </View>
    );
}
