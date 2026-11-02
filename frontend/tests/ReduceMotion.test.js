import React from 'react';
import {AccessibilityInfo} from 'react-native';
import {act, renderHook} from '@testing-library/react-native';

// Loads reduceMotion.js fresh, with the phone's setting starting at `initial`.
const load = async (initial) => {
    let changed;
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(initial);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((event, handler) => {
        if (event === 'reduceMotionChanged') changed = handler;
        return {remove: jest.fn()};
    });
    let mod;
    jest.isolateModules(() => {
        // Share this test's React, so the hook runs in the same renderer.
        jest.doMock('react', () => React);
        mod = require('../components/animations/reduceMotion');
    });
    await act(async () => {});
    return {mod, setSetting: (value) => act(() => changed(value))};
};

afterEach(() => {
    jest.restoreAllMocks();
});

describe('reduceMotion', () => {
    it('reads the setting when the app loads', async () => {
        const {mod} = await load(true);
        expect(mod.isReduceMotionOn()).toBe(true);
        const {result} = renderHook(() => mod.useReduceMotion());
        expect(result.current).toBe(true);
    });

    it('follows the setting when it changes', async () => {
        const {mod, setSetting} = await load(false);
        const {result} = renderHook(() => mod.useReduceMotion());
        expect(result.current).toBe(false);
        setSetting(true);
        expect(result.current).toBe(true);
        expect(mod.isReduceMotionOn()).toBe(true);
    });
});
