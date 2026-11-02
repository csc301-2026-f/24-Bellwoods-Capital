import React, {useContext, useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, StyleSheet} from 'react-native';
import {ThemeContext} from '../../contexts/ThemeContext';
import {isReduceMotionOn} from './reduceMotion';

// Total on-screen time is about 2.3 seconds.
export const WELCOME_BACK_HOLD_MS = 1900;
export const WELCOME_BACK_FADE_OUT_MS = 350;

const isLightTheme = (theme) => theme?.statusBar === 'dark-content';

/**
 * A waving 👋 that bounces in with "Welcome Back!" underneath, then fades out.
 * With the phone's Reduce Motion setting on, the hand and text simply fade in.
 *
 * Mount it on the authenticated side of the app so it plays once each time the
 * user enters the app, both after logging in and when a saved session is
 * restored. It never blocks touches.
 *
 * Props:
 * - ready: wait until this is true before deciding whether to play.
 * - skip: when true at the moment `ready` becomes true, never play (used to stay
 *   out of the way of the first-run tutorial). Read once, so a later change of
 *   `skip` does not start the animation.
 * - onFinish: called after the animation has fully faded out.
 */
export default function WelcomeBack({ready = true, skip = false, onFinish}) {
    const {currentTheme} = useContext(ThemeContext);
    const [phase, setPhase] = useState('waiting'); // waiting | playing | done

    const overlayOpacity = useRef(new Animated.Value(0)).current;
    const handScale = useRef(new Animated.Value(0.3)).current;
    const handRotate = useRef(new Animated.Value(0)).current;
    const textOpacity = useRef(new Animated.Value(0)).current;
    const textOffset = useRef(new Animated.Value(12)).current;

    useEffect(() => {
        if (phase === 'waiting' && ready) {
            setPhase(skip ? 'done' : 'playing');
        }
    }, [phase, ready, skip]);

    useEffect(() => {
        if (phase !== 'playing') return undefined;

        AccessibilityInfo.announceForAccessibility?.('Welcome back!');

        const fadeIn = (value, delay = 0) => Animated.timing(value, {
            toValue: 1,
            duration: 300,
            delay,
            useNativeDriver: true,
        });
        // Reduce Motion: the hand and text just fade in, with no bounce or wave.
        const calm = isReduceMotionOn();
        if (calm) {
            handScale.setValue(1);
            textOffset.setValue(0);
        }

        const wave = (toValue) => Animated.timing(handRotate, {
            toValue,
            duration: 140,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
        });

        const animation = calm ? Animated.parallel([
            fadeIn(overlayOpacity),
            fadeIn(textOpacity, 150),
        ]) : Animated.parallel([
            Animated.timing(overlayOpacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            // Low friction gives the hand its bounce.
            Animated.spring(handScale, {
                toValue: 1,
                friction: 4,
                tension: 90,
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.delay(250),
                wave(1), wave(-0.5), wave(1), wave(-0.5), wave(0),
            ]),
            Animated.sequence([
                Animated.delay(300),
                Animated.parallel([
                    Animated.timing(textOpacity, {
                        toValue: 1,
                        duration: 300,
                        useNativeDriver: true,
                    }),
                    Animated.timing(textOffset, {
                        toValue: 0,
                        duration: 300,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                ]),
            ]),
        ]);

        let cancelled = false;
        const fadeOut = Animated.timing(overlayOpacity, {
            toValue: 0,
            duration: WELCOME_BACK_FADE_OUT_MS,
            useNativeDriver: true,
        });

        animation.start();
        // The hold is a timer, not Animated.delay, so the fade-out starts at
        // the same moment no matter how long the spring takes to settle.
        const holdTimer = setTimeout(() => {
            fadeOut.start(() => {
                if (cancelled) return;
                setPhase('done');
                onFinish?.();
            });
        }, WELCOME_BACK_HOLD_MS);

        return () => {
            cancelled = true;
            clearTimeout(holdTimer);
            animation.stop();
            fadeOut.stop();
        };
        // onFinish is intentionally left out: a new callback identity on a
        // parent re-render must not restart the animation.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase]);

    if (phase !== 'playing') return null;

    const light = isLightTheme(currentTheme);
    const rotate = handRotate.interpolate({
        inputRange: [-1, 1],
        outputRange: ['-20deg', '20deg'],
    });

    return (
        <Animated.View
            testID="welcome-back-overlay"
            pointerEvents="none"
            style={[
                StyleSheet.absoluteFill,
                styles.overlay,
                {
                    opacity: overlayOpacity,
                    backgroundColor: light ? 'rgba(255, 255, 255, 0.92)' : 'rgba(0, 0, 0, 0.85)',
                },
            ]}
        >
            <Animated.Text
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={[styles.hand, {transform: [{scale: handScale}, {rotate}]}]}
            >
                👋
            </Animated.Text>
            <Animated.Text
                style={[
                    styles.title,
                    {
                        color: currentTheme?.headerTitle ?? (light ? '#000' : '#fff'),
                        opacity: textOpacity,
                        transform: [{translateY: textOffset}],
                    },
                ]}
            >
                Welcome Back!
            </Animated.Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        elevation: 1000,
    },
    hand: {
        fontSize: 88,
        // Pivot near the wrist so the rotation reads as a wave.
        transformOrigin: '70% 90%',
    },
    title: {
        marginTop: 16,
        fontSize: 28,
        fontWeight: '700',
    },
});
