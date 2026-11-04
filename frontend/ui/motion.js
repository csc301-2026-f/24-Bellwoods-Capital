import React, {useEffect, useRef, useState} from "react";
import {AccessibilityInfo, Animated, Easing, Pressable} from "react-native";

// Small, shared motion pieces. Everything here is subtle (a press dip, a pop, a short fade) and switches off
// when the phone's Reduce Motion setting is on.

let reduceMotion = false;
const listeners = new Set();
AccessibilityInfo.isReduceMotionEnabled?.().then((v) => {
    reduceMotion = !!v;
    listeners.forEach((l) => l(reduceMotion));
}).catch(() => {});
AccessibilityInfo.addEventListener?.("reduceMotionChanged", (v) => {
    reduceMotion = !!v;
    listeners.forEach((l) => l(reduceMotion));
});

/** True when the user has asked their phone to reduce motion. */
export const useReduceMotion = () => {
    const [value, setValue] = useState(reduceMotion);
    useEffect(() => {
        listeners.add(setValue);
        return () => listeners.delete(setValue);
    }, []);
    return value;
};

export const isReduceMotion = () => reduceMotion;

export const motion = {
    fast: 160,
    base: 220,
    ease: Easing.out(Easing.cubic),
};

/**
 * A Pressable whose content dips slightly while pressed and springs back on release.
 * `style` lays out the outer touch area; `contentStyle` (a style or a function of {pressed}) draws the visible part.
 */
export const PressScale = ({style, contentStyle, scaleTo = 0.96, children, onPressIn, onPressOut, disabled, ...rest}) => {
    const scale = useRef(new Animated.Value(1)).current;
    const reduce = useReduceMotion();
    const to = (value) => Animated.spring(scale, {
        toValue: value, useNativeDriver: true, speed: 40, bounciness: value === 1 ? 7 : 0,
    }).start();
    return (
        <Pressable
            {...rest}
            disabled={disabled}
            style={style}
            onPressIn={(e) => {
                if (!reduce && !disabled) to(scaleTo);
                onPressIn?.(e);
            }}
            onPressOut={(e) => {
                if (!reduce) to(1);
                onPressOut?.(e);
            }}
        >
            {(state) => (
                <Animated.View style={[typeof contentStyle === "function" ? contentStyle(state) : contentStyle,
                    {transform: [{scale}]}]}>
                    {typeof children === "function" ? children(state) : children}
                </Animated.View>
            )}
        </Pressable>
    );
};

/** A scale value that pops (grows a little, then settles) each time `trigger` becomes truthy. */
export const usePop = (trigger, amount = 1.28) => {
    const scale = useRef(new Animated.Value(1)).current;
    const first = useRef(true);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        if (!trigger || isReduceMotion()) return;
        scale.setValue(0.8);
        Animated.sequence([
            Animated.spring(scale, {toValue: amount, useNativeDriver: true, speed: 50, bounciness: 0}),
            Animated.spring(scale, {toValue: 1, useNativeDriver: true, speed: 16, bounciness: 12}),
        ]).start();
    }, [trigger]);
    return scale;
};

/** Fades and lifts its children in when it mounts (or when `trigger` changes). */
export const FadeIn = ({children, style, delay = 0, distance = 8, trigger}) => {
    const reduce = isReduceMotion();
    const progress = useRef(new Animated.Value(reduce ? 1 : 0)).current;
    useEffect(() => {
        if (isReduceMotion()) {
            progress.setValue(1);
            return;
        }
        progress.setValue(0);
        Animated.timing(progress, {
            toValue: 1, duration: motion.base, delay, easing: motion.ease, useNativeDriver: true,
        }).start();
    }, [trigger]);
    return (
        <Animated.View style={[style, {
            opacity: progress,
            transform: [{translateY: progress.interpolate({inputRange: [0, 1], outputRange: [distance, 0]})}],
        }]}>
            {children}
        </Animated.View>
    );
};
