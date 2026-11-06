import {useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

export default function useCelebrationMotion() {
    const [reducedMotion, setReducedMotion] = useState(null);

    useEffect(() => {
        let active = true;
        let changed = false;
        const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
            changed = true;
            if (active) setReducedMotion(value);
        });
        AccessibilityInfo.isReduceMotionEnabled().then(value => {
            // A newer live setting wins over the initial asynchronous read.
            if (active && !changed) setReducedMotion(value);
        }).catch(() => {
            if (active && !changed) setReducedMotion(true);
        });
        return () => {
            active = false;
            subscription.remove();
        };
    }, []);

    return reducedMotion;
}
