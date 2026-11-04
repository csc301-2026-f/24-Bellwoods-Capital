import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, StyleSheet} from 'react-native';
import useCelebrationMotion from '../../hooks/useCelebrationMotion';
import {FloatingBalloons, StaticBalloons} from './BalloonGroup';
import Confetti from './Confetti';

export const JOURNEY_CELEBRATION_MS = 3800;
const FADE_MS = 450;

export default function JourneyCompletionCelebration({onFinish}) {
    const [size, setSize] = useState({width: 0, height: 0});
    const [finished, setFinished] = useState(false);
    const reducedMotion = useCelebrationMotion();
    const progress = useRef(new Animated.Value(0)).current;
    const opacity = useRef(new Animated.Value(1)).current;
    const finish = useRef(onFinish);
    finish.current = onFinish;
    const ready = size.width > 0 && size.height > 0 && reducedMotion !== null;
    const shortestSide = Math.min(size.width, size.height);
    const balloonSize = Math.min(100, Math.max(24, shortestSide * 0.19), shortestSide * 0.25);

    function measureOverlay({nativeEvent: {layout}}) {
        // Ignore transient zero layouts during rotation so the lifetime stays
        // active until usable dimensions arrive again.
        if (layout.width > 0 && layout.height > 0) {
            setSize({width: layout.width, height: layout.height});
        }
    }

    useEffect(() => {
        if (!ready) return undefined;
        AccessibilityInfo.announceForAccessibility?.('Journey complete. Great job!');
        const fade = Animated.timing(opacity, {
            toValue: 0, duration: FADE_MS, delay: JOURNEY_CELEBRATION_MS - FADE_MS,
            useNativeDriver: true, isInteraction: false,
        });
        fade.start();
        const timer = setTimeout(() => {
            setFinished(true);
            finish.current?.();
        }, JOURNEY_CELEBRATION_MS);
        return () => {
            fade.stop();
            clearTimeout(timer);
        };
        // Only readiness starts the lifetime: resizing and motion changes must
        // not postpone dismissal or repeat the announcement.
    }, [ready, opacity]);

    useEffect(() => {
        if (!ready || reducedMotion || finished) return undefined;
        progress.setValue(0);
        const motion = Animated.timing(progress, {
            toValue: 1, duration: JOURNEY_CELEBRATION_MS, easing: Easing.linear,
            useNativeDriver: true, isInteraction: false,
        });
        motion.start();
        return () => motion.stop();
    }, [ready, reducedMotion, finished, progress]);

    if (finished) return null;
    return (
        <Animated.View
            testID="journey-completion-celebration"
            pointerEvents="none"
            accessible={ready}
            accessibilityRole="image"
            accessibilityLabel="Journey complete. Great job!"
            style={[styles.overlay, {opacity}]}
            onLayout={measureOverlay}
        >
            {ready && (reducedMotion ? (
                <StaticBalloons testID="journey-static-balloons" size={balloonSize}/>
            ) : (
                <>
                    <Confetti testID="journey-confetti" progress={progress} {...size}/>
                    <FloatingBalloons testID="journey-balloons" progress={progress} {...size} size={balloonSize}/>
                </>
            ))}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    overlay: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 20},
});
