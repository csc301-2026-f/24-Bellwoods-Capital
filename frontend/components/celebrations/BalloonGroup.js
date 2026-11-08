import React from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import BalloonIcon from './BalloonIcon';
import {categories} from '../../theme/tokens';

// Journey category colours, softer than the old rainbow, so the balloons sit on the cream paper.
const DEFAULT_COLORS = [categories.kindness.dot, categories.mindfulness.dot, categories.optimism.dot,
    categories.sleep.dot, categories.movement.dot, categories.gratitude.dot, categories.relationships.dot];
const STATIC_COLORS = DEFAULT_COLORS.slice(0, 3);

// The caller owns the 0–1 timeline and available bounds. These visuals have
// no timers, navigation, or knowledge of which milestone was completed.
export function FloatingBalloons({progress, width, height, size, colors = DEFAULT_COLORS, testID}) {
    return (
        <View testID={testID} pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {colors.map((color, index) => {
                const delay = (index % 3) * 0.055;
                const rise = progress.interpolate({inputRange: [delay, delay + 0.82], outputRange: [0, 1], extrapolate: 'clamp'});
                const sway = size * 0.12 * (index % 2 ? -1 : 1);
                const position = colors.length === 1 ? 0.5 : index / (colors.length - 1);
                return (
                    <Animated.View key={index} style={{
                        position: 'absolute', top: 0,
                        left: size * 0.12 + (width - size * 1.24) * position,
                        transform: [
                            {translateY: rise.interpolate({inputRange: [0, 1], outputRange: [height + size, -size * 1.6]})},
                            {translateX: rise.interpolate({inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, sway, 0, -sway, 0]})},
                        ],
                    }}>
                        <BalloonIcon size={size} color={color}/>
                    </Animated.View>
                );
            })}
        </View>
    );
}

export function StaticBalloons({size, colors = STATIC_COLORS, testID}) {
    return (
        <View testID={testID} pointerEvents="none" style={styles.staticBalloons} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {colors.map((color, index) => <BalloonIcon key={index} size={size} color={color}/>)}
        </View>
    );
}

const styles = StyleSheet.create({
    staticBalloons: {flexDirection: 'row', alignItems: 'center'},
});
