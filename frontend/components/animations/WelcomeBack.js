import React, {useContext, useEffect, useMemo, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View} from 'react-native';
import * as Font from 'expo-font';
import {ThemeContext} from '../../contexts/ThemeContext';
import {isReduceMotionOn} from './reduceMotion';

// Colours from the redesign ("warm paper, quiet ink"; theme/tokens.js on the
// redesign-implementation branch), the same ones the rank-up celebration uses.
const CREAM = '#F5F1E8';
const INK = '#1E2420';
const GREEN = '#4A7A57';

const MESSAGE = 'Welcome back';
const LETTERS = MESSAGE.split('');
// Each word's letters, with their index in LETTERS. Words wrap onto separate
// lines when one line won't fit (small screens, large text settings).
const WORDS = MESSAGE.split(' ').reduce((words, word) => {
    const start = words.length ? words[words.length - 1].end + 1 : 0;
    const letters = word.split('').map((letter, i) => ({letter, index: start + i}));
    return [...words, {letters, end: start + word.length}];
}, []);

// Timeline, in ms.
export const SCREEN_IN_MS = 250; // the paper fades in over the app
export const LETTERS_AT = 120; // the first letter starts rising
export const LETTER_STAGGER_MS = 40; // each letter starts this long after the one before
export const LETTER_MS = 450; // how long one letter takes to rise into place
export const LETTERS_END_MS = LETTERS_AT + LETTER_STAGGER_MS * (LETTERS.length - 1) + LETTER_MS;
export const LINE_AT = 650; // the green line starts drawing while the last letters land
export const LINE_MS = 550;
export const FADE_OUT_START_MS = 1850;
export const FADE_OUT_MS = 400;
export const WELCOME_BACK_TOTAL_MS = FADE_OUT_START_MS + FADE_OUT_MS;

const LETTER_RISE = 16;
const EXIT_LIFT = 8;
const LINE_WIDTH = 56;

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// Native interpolations can't take an easing function, so the curve is sampled.
function easedRange(start, duration, from, to, ease = easeOutCubic, samples = 8) {
    const inputRange = [];
    const outputRange = [];
    for (let i = 0; i <= samples; i += 1) {
        const t = i / samples;
        inputRange.push(start + duration * t);
        outputRange.push(from + (to - from) * ease(t));
    }
    return {inputRange, outputRange, extrapolate: 'clamp'};
}

// The redesign's serif (Fraunces) once it is loaded; a system serif until then.
const serif = () => {
    try {
        if (Font.isLoaded('Fraunces_400Regular')) return {fontFamily: 'Fraunces_400Regular'};
    } catch (error) {
        // Fall through to the system serif.
    }
    return {fontFamily: Platform.select({ios: 'Georgia', android: 'serif', default: undefined})};
};

// Light themes use the redesign's paper; dark themes keep the app's own colours.
const paletteFor = (theme) => (
    theme?.statusBar === 'light-content'
        ? {canvas: theme.background || '#121212', text: theme.headerTitle || '#FFFFFF'}
        : {canvas: CREAM, text: INK}
);

/**
 * Plays once each time the user enters the app, both after logging in and
 * when a saved session is restored. Warm paper fades in over the app, then
 * "Welcome back" rises into place one letter at a time and a short green line
 * draws underneath it, like the ring in the rank-up celebration. Then it all
 * fades out into the app. About 2.3 seconds. It never blocks touches.
 *
 * With the phone's Reduce Motion setting on, the message and line simply fade
 * in and out together.
 *
 * Props:
 * - ready: wait until this is true before deciding whether to play.
 * - skip: when true at the moment `ready` becomes true, never play (used to stay
 *   out of the way of the first-run tutorial). Read once, so a later change of
 *   `skip` does not start the animation.
 * - onFinish: called after it has faded out.
 */
export default function WelcomeBack({ready = true, skip = false, onFinish}) {
    const {currentTheme} = useContext(ThemeContext) || {};
    const palette = paletteFor(currentTheme);
    const [phase, setPhase] = useState('waiting'); // waiting | playing | done
    const calm = useRef(isReduceMotionOn()).current;

    // One clock, run on the native side, drives everything, so a busy JS
    // thread (the app loading after login) can't stall it.
    const clock = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (phase === 'waiting' && ready) {
            setPhase(skip ? 'done' : 'playing');
        }
    }, [phase, ready, skip]);

    useEffect(() => {
        if (phase !== 'playing') return undefined;
        AccessibilityInfo.announceForAccessibility?.('Welcome back');

        const timeline = Animated.timing(clock, {
            toValue: WELCOME_BACK_TOTAL_MS,
            duration: WELCOME_BACK_TOTAL_MS,
            easing: Easing.linear,
            useNativeDriver: true,
        });
        let cancelled = false;
        timeline.start(({finished}) => {
            if (cancelled || !finished) return;
            setPhase('done');
            onFinish?.();
        });
        return () => {
            cancelled = true;
            timeline.stop();
        };
        // onFinish is intentionally left out: a new callback identity on a
        // parent re-render must not restart the animation.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase]);

    // Built once: new interpolation nodes on a re-render would cut off the
    // running native animation.
    const motion = useMemo(() => ({
        screen: clock.interpolate({
            inputRange: [0, SCREEN_IN_MS, FADE_OUT_START_MS, WELCOME_BACK_TOTAL_MS],
            outputRange: [0, 1, 1, 0],
            extrapolate: 'clamp',
        }),
        // The message drifts up slightly as everything fades away.
        lift: calm ? 0 : clock.interpolate(
            easedRange(FADE_OUT_START_MS, FADE_OUT_MS, 0, -EXIT_LIFT, (t) => t * t),
        ),
        letters: LETTERS.map((_, i) => {
            if (calm) return {opacity: 1, rise: 0};
            const start = LETTERS_AT + i * LETTER_STAGGER_MS;
            return {
                opacity: clock.interpolate({
                    inputRange: [start, start + LETTER_MS * 0.6],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                }),
                rise: clock.interpolate(easedRange(start, LETTER_MS, LETTER_RISE, 0)),
            };
        }),
        line: calm ? 1 : clock.interpolate(easedRange(LINE_AT, LINE_MS, 0, 1)),
    }), [calm, clock]);

    if (phase !== 'playing') return null;

    return (
        <Animated.View
            testID="welcome-back-overlay"
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.overlay, {backgroundColor: palette.canvas, opacity: motion.screen}]}
        >
            <Animated.View testID="welcome-back-content" style={[styles.content, {transform: [{translateY: motion.lift}]}]}>
                <View
                    testID="welcome-back-message"
                    accessible
                    accessibilityRole="header"
                    accessibilityLabel={MESSAGE}
                    style={styles.message}
                >
                    {WORDS.map((word, w) => (
                        <View key={w} style={styles.word}>
                            {word.letters.map(({letter, index}) => (
                                <Animated.Text
                                    key={index}
                                    testID={`welcome-back-letter-${index}`}
                                    maxFontSizeMultiplier={1.5}
                                    style={[
                                        styles.letter,
                                        serif(),
                                        {
                                            color: palette.text,
                                            opacity: motion.letters[index].opacity,
                                            transform: [{translateY: motion.letters[index].rise}],
                                        },
                                    ]}
                                >
                                    {letter}
                                </Animated.Text>
                            ))}
                        </View>
                    ))}
                </View>
                <Animated.View
                    testID="welcome-back-line"
                    style={[styles.line, {transform: [{scaleX: motion.line}]}]}
                />
            </Animated.View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        zIndex: 1000,
        elevation: 1000,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    message: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        columnGap: 11, // a space at this size
    },
    word: {
        flexDirection: 'row',
    },
    // The redesign's display style.
    letter: {
        fontSize: 40,
        lineHeight: 48,
        fontWeight: '400',
    },
    line: {
        marginTop: 14,
        width: LINE_WIDTH,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: GREEN,
    },
});
