import {useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

// Whether the phone's Reduce Motion setting is on. Checked once when the app
// loads and kept up to date, so an animation knows the answer the moment it
// mounts instead of waiting for an async check.
let reduceMotion = false;
const listeners = new Set();

function setReduceMotion(value) {
    reduceMotion = !!value;
    listeners.forEach((listener) => listener(reduceMotion));
}

try {
    AccessibilityInfo.isReduceMotionEnabled?.().then(setReduceMotion, () => {});
    AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduceMotion);
} catch (error) {
    // Not available here (tests, web): animations play normally.
}

export function isReduceMotionOn() {
    return reduceMotion;
}

/**
 * True when the user has asked for less motion. Animations should then skip
 * zooms, bounces and slides, and use plain fades instead.
 */
export function useReduceMotion() {
    const [value, setValue] = useState(reduceMotion);
    useEffect(() => {
        setValue(reduceMotion);
        listeners.add(setValue);
        return () => listeners.delete(setValue);
    }, []);
    return value;
}
