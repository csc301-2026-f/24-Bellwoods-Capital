import React, {useCallback, useContext, useEffect, useRef, useState} from 'react';
import {
    AccessibilityInfo,
    Animated,
    Easing,
    Image,
    Modal,
    Platform,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import * as Font from 'expo-font';
import {ThemeContext} from '../../contexts/ThemeContext';
import {RankUpContext} from './RankUp';
import {formatPlacesUp, ordinalSuffix} from './rankChange';
import {useReduceMotion} from './reduceMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// The ring and the fill are the same warm green, so the fill reads as the
// ring spilling outward. Cream, ink and evergreen come from the redesign
// ("warm paper, quiet ink"; theme/tokens.js on the redesign-implementation branch).
const GREEN = '#4A7A57';
const CREAM = '#F5F1E8';
const INK = '#1E2420';
const INK_2 = '#5F5B52';
const DEEP_GREEN = '#2F5D46';

// Colours before the green arrives. Light themes use the redesign's paper;
// dark themes keep the app's own background and text.
const paletteFor = (theme) => (
    theme?.statusBar === 'light-content'
        ? {
            canvas: theme.background,
            track: 'rgba(255, 255, 255, 0.14)',
            avatarWell: theme.cardBackground || '#1A1A1A',
            initials: theme.headerTitle || '#FFFFFF',
            text: theme.headerTitle || '#FFFFFF',
            text2: theme.text || '#CCCCCC',
            button: theme.headerTitle || '#FFFFFF',
            onButton: theme.background || '#121212',
        }
        : {
            canvas: CREAM,
            track: 'rgba(30, 36, 32, 0.10)',
            avatarWell: '#ECE6D9',
            initials: INK,
            text: INK,
            text2: INK_2,
            button: INK,
            onButton: CREAM,
        }
);

// The redesign's serif (Fraunces) once it is loaded; a system serif until then.
const serif = (weight) => {
    const name = weight === 'light' ? 'Fraunces_300Light' : 'Fraunces_400Regular';
    try {
        if (Font.isLoaded(name)) return {fontFamily: name};
    } catch (error) {
        // Fall through to the system serif.
    }
    return {
        fontFamily: Platform.select({ios: 'Georgia', android: 'serif', default: undefined}),
        fontWeight: weight === 'light' ? '300' : '400',
    };
};

// Timeline, in ms from when the celebration opens. Each beat starts before
// the last one has come to rest, so it plays as one continuous motion.
const FADE_IN_MS = 500; // everything appears together
const RING_AT = 250; // the ring starts drawing while the screen is still arriving
const RING_MS = 900;
const POP_PRESS_MS = 90;
const RING_END = RING_AT + RING_MS;
// The photo dips just before the ring closes, so it springs out the instant it does.
const POP_AT = RING_END - POP_PRESS_MS;
const POP_OUT_MS = 260;
const WAVE_AT = RING_END; // the green bursts out with the pop
const WAVE_MS = 2000;
// With Reduce Motion on: the finished ring and rank fade in, then the green
// fades in over them instead of spilling out.
const CALM_GREEN_AT = FADE_IN_MS + 400;
const CALM_GREEN_MS = 700;
const FADE_OUT_MS = 450; // the green dissolves while the row starts to climb

// Starts gently and arrives with some speed, so the ring closing flows
// straight into the pop instead of coasting to a stop first.
const ringEase = Easing.bezier(0.42, 0, 0.6, 0.85);

// Layout (also used to work out when the green reaches each element).
const PORTRAIT_SIZE = 148;
const RING_STROKE = 3;
const AVATAR_SIZE = 116;
const RING_RADIUS = (PORTRAIT_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RANK_GAP = 32;
const NUMBER_HEIGHT = 92;
const CAPTION_GAP = 6;
const CAPTION_HEIGHT = 24;
const COLUMN_HEIGHT = PORTRAIT_SIZE + RANK_GAP + NUMBER_HEIGHT + CAPTION_GAP + CAPTION_HEIGHT;
const BUTTON_HEIGHT = 54;
const FOOTER_BOTTOM = 48;
const FOOTER_HEIGHT = BUTTON_HEIGHT + FOOTER_BOTTOM;
const SIDE = 24;

// Large text settings: the caption stays on one line in its fixed-height slot,
// shrinking to fit if it has to, and the button label grows only so far.
const CAPTION_FIT = {numberOfLines: 1, adjustsFontSizeToFit: true, maxFontSizeMultiplier: 1.3};
const BUTTON_TEXT_MAX_SCALE = 1.4;

const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
const clamp01 = (x) => Math.min(Math.max(x, 0), 1);

/**
 * Full-screen rank-up moment shown after a pull-to-refresh where the user
 * climbed the leaderboard.
 *
 * Everything appears at once; a green ring draws around the user's photo
 * while the rank counts up from the old one, one place at a time. The ring
 * closes on the new rank, the photo pops, and the green spills out of the
 * ring and fills the screen, turning the text cream as it passes. Reads the rank-up from
 * <RankUpProvider> and renders nothing unless one is being celebrated.
 * Continue closes it (at any point): the screen dissolves while the user's
 * row is already starting to climb the list behind it.
 */
export default function RankUpCelebration({boardName}) {
    const state = useContext(RankUpContext);
    const rankUp = state?.rankUp;
    // Kept on screen while it dissolves, after the climb has already started.
    const [leavingId, setLeavingId] = useState(null);
    if (!rankUp || !(rankUp.celebrating || rankUp.id === leavingId)) return null;
    return (
        <Celebration
            key={rankUp.id}
            rankUp={rankUp}
            boardName={boardName}
            onLeave={() => {
                setLeavingId(rankUp.id);
                state.finishCelebration(rankUp.id);
            }}
            onExited={() => setLeavingId(null)}
        />
    );
}

function Celebration({rankUp, boardName, onLeave, onExited}) {
    const {currentTheme} = useContext(ThemeContext);
    const {width, height} = useWindowDimensions();
    const palette = paletteFor(currentTheme);
    const newRank = rankUp.newIndex + 1;
    const oldRank = rankUp.oldIndex + 1;
    // Read once, so the setting can't change halfway through a celebration.
    const reduceMotion = useReduceMotion();
    const calm = useRef(reduceMotion).current;
    // The rank shown counts from the old rank to the new one as the ring draws.
    const [shownRank, setShownRank] = useState(calm ? newRank : oldRank);

    // The fill is a circle centred on the portrait. It starts exactly the size
    // of the ring and grows until it covers the screen.
    const waveSize = 2 * Math.hypot(width, height);
    const startRadius = PORTRAIT_SIZE / 2;
    const endRadius = waveSize / 2;
    // How far through the fill (0–1) its edge reaches `distance` from the
    // portrait's centre. Used to turn each element cream as the green passes.
    const reach = (distance) => clamp01((distance - startRadius) / (endRadius - startRadius));
    const portraitCenterY = (height - FOOTER_HEIGHT - COLUMN_HEIGHT) / 2 + PORTRAIT_SIZE / 2;
    const rankTop = PORTRAIT_SIZE / 2 + RANK_GAP;
    const rankBottom = rankTop + NUMBER_HEIGHT;
    const captionTop = rankBottom + CAPTION_GAP;
    const captionBottom = captionTop + CAPTION_HEIGHT;
    const buttonTop = height - FOOTER_HEIGHT - portraitCenterY;
    const buttonBottomCorner = Math.hypot(width / 2 - SIDE, height - FOOTER_BOTTOM - portraitCenterY);
    // With Reduce Motion on, the green fades in everywhere at once, so every
    // element turns cream together.
    const reaches = calm ? {
        ring: [0, 1], rank: [0, 1], caption: [0, 1], button: [0, 1], statusBar: 0.5,
    } : {
        ring: [0, 0.02],
        rank: [reach(rankTop), reach(Math.hypot(70, rankBottom))],
        caption: [reach(captionTop), reach(Math.hypot(150, captionBottom))],
        button: [reach(buttonTop), reach(buttonBottomCorner)],
        statusBar: reach(portraitCenterY),
    };

    const screen = useRef(new Animated.Value(0)).current;
    const ring = useRef(new Animated.Value(calm ? 1 : 0)).current; // SVG prop: JS driver
    const pop = useRef(new Animated.Value(1)).current;
    const wave = useRef(new Animated.Value(0)).current;
    // Paces the rank count. Linear, so each place gets the same time on screen
    // (the ring itself eases, and would rush through the middle places).
    const count = useRef(new Animated.Value(0)).current;

    const [onGreen, setOnGreen] = useState(false);
    const closing = useRef(false);

    useEffect(() => {
        AccessibilityInfo.announceForAccessibility?.(
            `You moved up ${rankUp.ranksGained} ${rankUp.ranksGained === 1 ? 'place' : 'places'}. `
            + `You are now ${newRank}${ordinalSuffix(newRank)}`
            + `${boardName ? ` on the ${boardName} leaderboard` : ''}.`
        );

        const native = {useNativeDriver: true};
        if (calm) {
            // Fades only: no drawing ring, counting, pop or spreading green.
            const fades = Animated.parallel([
                Animated.timing(screen, {toValue: 1, duration: FADE_IN_MS, easing: Easing.out(Easing.quad), ...native}),
                Animated.timing(wave, {
                    toValue: 1,
                    duration: CALM_GREEN_MS,
                    delay: CALM_GREEN_AT,
                    easing: Easing.inOut(Easing.quad),
                    ...native,
                }),
            ]);
            fades.start();
            const calmGreenTimer = setTimeout(() => setOnGreen(true), CALM_GREEN_AT + CALM_GREEN_MS / 2);
            return () => {
                clearTimeout(calmGreenTimer);
                fades.stop();
            };
        }
        const animation = Animated.parallel([
            Animated.timing(screen, {toValue: 1, duration: FADE_IN_MS, easing: Easing.out(Easing.quad), ...native}),
            Animated.timing(ring, {
                toValue: 1,
                duration: RING_MS,
                delay: RING_AT,
                easing: ringEase,
                useNativeDriver: false,
            }),
            Animated.timing(count, {
                toValue: 1,
                duration: RING_MS,
                delay: RING_AT,
                easing: Easing.linear,
                useNativeDriver: false,
            }),
            // A press-and-release: a small dip, a pop outward, then a spring
            // back with a slight settle. No holds, so it never freezes.
            Animated.sequence([
                Animated.delay(POP_AT),
                Animated.timing(pop, {toValue: 0.94, duration: POP_PRESS_MS, easing: Easing.out(Easing.quad), ...native}),
                Animated.timing(pop, {toValue: 1.12, duration: POP_OUT_MS, easing: easeOut, ...native}),
                Animated.spring(pop, {toValue: 1, stiffness: 120, damping: 13, mass: 1, ...native}),
            ]),
            Animated.timing(wave, {
                toValue: 1,
                duration: WAVE_MS,
                delay: WAVE_AT,
                // Moving from the first frame, so it reads as coming out of the pop.
                easing: Easing.out(Easing.quad),
                ...native,
            }),
        ]);
        // One place per equal stretch of time; the new rank lands exactly as
        // the ring closes, on the same frame as the pop.
        const counter = count.addListener(({value}) => {
            const places = value >= 0.999 ? rankUp.ranksGained : Math.floor(value * rankUp.ranksGained);
            setShownRank(oldRank - places);
        });
        animation.start();
        // Light status bar text once the green has covered the top of the screen.
        const greenTimer = setTimeout(() => setOnGreen(true), WAVE_AT + WAVE_MS * 0.6);

        return () => {
            clearTimeout(greenTimer);
            count.removeListener(counter);
            animation.stop();
        };
        // Runs once per celebration (the parent remounts it with a new key).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const close = useCallback(() => {
        if (closing.current) return;
        closing.current = true;
        // Start the climb now, so it is already moving as the green dissolves.
        onLeave();
        Animated.timing(screen, {
            toValue: 0,
            duration: FADE_OUT_MS,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
        }).start(() => onExited());
    }, [onLeave, onExited, screen]);

    // Opacity that switches from 1 to 0 (`before`) or 0 to 1 (`after`) while
    // the green's edge passes over an element.
    const crossing = ([from, to]) => {
        const end = Math.max(to, from + 0.001);
        return {
            before: wave.interpolate({inputRange: [from, end], outputRange: [1, 0], extrapolate: 'clamp'}),
            after: wave.interpolate({inputRange: [from, end], outputRange: [0, 1], extrapolate: 'clamp'}),
        };
    };
    // The whole column settles in as it appears and eases back as it leaves.
    const contentScale = calm ? 1 : screen.interpolate({inputRange: [0, 1], outputRange: [0.97, 1]});
    // The number lifts slightly with the photo's pop as it lands.
    const numeralPop = pop.interpolate({inputRange: [0.94, 1, 1.12], outputRange: [0.98, 1, 1.04]});
    const ringSwap = crossing(reaches.ring);
    const rankSwap = crossing(reaches.rank);
    const captionSwap = crossing(reaches.caption);
    const buttonSwap = crossing(reaches.button);

    const {firstname, lastname, profilePicture} = rankUp.me || {};
    const initials = `${(firstname || '')[0] || ''}${(lastname || '')[0] || ''}`.toUpperCase()
        || (rankUp.username || '?')[0].toUpperCase();
    const captionText = `${formatPlacesUp(rankUp.ranksGained)}${boardName ? ` · ${boardName}` : ''}`;

    const numeral = (color, hidden) => (
        <Text
            // Already display-sized, and its slot has a fixed height.
            allowFontScaling={false}
            style={[styles.numeral, serif('light'), {color}]}
            accessibilityElementsHidden={hidden}
            importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
            accessibilityLabel={hidden ? undefined : `${newRank}${ordinalSuffix(newRank)} place`}
        >
            {shownRank}
            <Text style={[styles.suffix, serif('regular')]}>{ordinalSuffix(shownRank)}</Text>
        </Text>
    );

    return (
        <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={close}>
            {onGreen ? <StatusBar barStyle="light-content" animated/> : null}
            <Animated.View
                testID="rank-up-celebration"
                style={[styles.fill, {backgroundColor: palette.canvas, opacity: screen}]}
            >
                <Animated.View style={[styles.content, {transform: [{scale: contentScale}]}]}>
                    <View style={styles.portrait}>
                        {/* The single green fill, spilling out of the ring. */}
                        <Animated.View
                            testID="rank-up-wave"
                            pointerEvents="none"
                            style={[
                                styles.wave,
                                {
                                    width: waveSize,
                                    height: waveSize,
                                    borderRadius: waveSize / 2,
                                    left: (PORTRAIT_SIZE - waveSize) / 2,
                                    top: (PORTRAIT_SIZE - waveSize) / 2,
                                    backgroundColor: GREEN,
                                    ...(calm ? {
                                        // Already full size; it only fades in.
                                        opacity: wave,
                                    } : {
                                        opacity: wave.interpolate({inputRange: [0, 0.001], outputRange: [0, 1], extrapolate: 'clamp'}),
                                        transform: [{
                                            scale: wave.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [PORTRAIT_SIZE / waveSize, 1],
                                            }),
                                        }],
                                    }),
                                },
                            ]}
                        />

                        <Animated.View style={[StyleSheet.absoluteFill, {opacity: ringSwap.before}]}>
                            <ProgressRing color={GREEN} track={palette.track} progress={ring}/>
                        </Animated.View>
                        <Animated.View style={[StyleSheet.absoluteFill, {opacity: ringSwap.after}]}>
                            <ProgressRing color={CREAM} track="rgba(245, 241, 232, 0.28)" progress={ring}/>
                        </Animated.View>

                        <Animated.View
                            testID="rank-up-avatar"
                            style={[styles.avatar, {backgroundColor: palette.avatarWell, transform: [{scale: pop}]}]}
                        >
                            {profilePicture ? (
                                <Image source={{uri: profilePicture}} style={styles.avatarImage}/>
                            ) : (
                                <Text maxFontSizeMultiplier={1.4} style={[styles.initials, serif('regular'), {color: palette.initials}]}>
                                    {initials}
                                </Text>
                            )}
                        </Animated.View>
                    </View>

                    <Animated.View style={[styles.rankSlot, {transform: [{scale: numeralPop}]}]}>
                        <Animated.View style={[styles.layer, {opacity: rankSwap.before}]}>
                            {numeral(palette.text, true)}
                        </Animated.View>
                        <Animated.View style={[styles.layer, {opacity: rankSwap.after}]}>
                            {numeral(CREAM, false)}
                        </Animated.View>
                    </Animated.View>

                    <View style={styles.captionSlot}>
                        <Animated.Text
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                            {...CAPTION_FIT}
                            style={[styles.caption, styles.layer, {color: palette.text2, opacity: captionSwap.before}]}
                        >
                            {captionText}
                        </Animated.Text>
                        <Animated.Text
                            {...CAPTION_FIT}
                            style={[styles.caption, styles.layer, {color: 'rgba(245, 241, 232, 0.85)', opacity: captionSwap.after}]}
                        >
                            {captionText}
                        </Animated.Text>
                    </View>
                </Animated.View>

                <View style={styles.footer}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Continue"
                        onPress={close}
                        style={({pressed}) => [styles.button, pressed && styles.buttonPressed]}
                    >
                        <Animated.View style={[styles.buttonFace, {backgroundColor: palette.button, opacity: buttonSwap.before}]}>
                            <Text
                                maxFontSizeMultiplier={BUTTON_TEXT_MAX_SCALE}
                                style={[styles.buttonText, {color: palette.onButton}]}
                                accessibilityElementsHidden
                                importantForAccessibility="no-hide-descendants"
                            >
                                Continue
                            </Text>
                        </Animated.View>
                        <Animated.View style={[styles.buttonFace, {backgroundColor: CREAM, opacity: buttonSwap.after}]}>
                            <Text maxFontSizeMultiplier={BUTTON_TEXT_MAX_SCALE} style={[styles.buttonText, {color: DEEP_GREEN}]}>Continue</Text>
                        </Animated.View>
                    </Pressable>
                </View>
            </Animated.View>
        </Modal>
    );
}

/** A thin track with a ring that draws itself clockwise from 12 o'clock. */
function ProgressRing({color, track, progress}) {
    const c = PORTRAIT_SIZE / 2;
    return (
        <Svg width={PORTRAIT_SIZE} height={PORTRAIT_SIZE}>
            <Circle cx={c} cy={c} r={RING_RADIUS} stroke={track} strokeWidth={RING_STROKE} fill="none"/>
            <AnimatedCircle
                cx={c}
                cy={c}
                r={RING_RADIUS}
                stroke={color}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={progress.interpolate({inputRange: [0, 1], outputRange: [CIRCUMFERENCE, 0]})}
                transform={`rotate(-90 ${c} ${c})`}
            />
        </Svg>
    );
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
        overflow: 'hidden',
    },
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: SIDE,
    },
    portrait: {
        width: PORTRAIT_SIZE,
        height: PORTRAIT_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
    },
    wave: {
        position: 'absolute',
    },
    avatar: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },
    initials: {
        fontSize: 40,
        letterSpacing: -0.5,
    },
    rankSlot: {
        marginTop: RANK_GAP,
        height: NUMBER_HEIGHT,
        alignSelf: 'stretch',
    },
    captionSlot: {
        marginTop: CAPTION_GAP,
        height: CAPTION_HEIGHT,
        alignSelf: 'stretch',
    },
    layer: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
    },
    numeral: {
        fontSize: 76,
        lineHeight: NUMBER_HEIGHT,
        letterSpacing: -2.2,
        textAlign: 'center',
    },
    suffix: {
        fontSize: 28,
        letterSpacing: -0.4,
    },
    caption: {
        fontSize: 16,
        lineHeight: CAPTION_HEIGHT,
        textAlign: 'center',
    },
    footer: {
        paddingHorizontal: SIDE,
        paddingBottom: FOOTER_BOTTOM,
    },
    button: {
        height: BUTTON_HEIGHT,
    },
    buttonFace: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonPressed: {
        opacity: 0.88,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
});
