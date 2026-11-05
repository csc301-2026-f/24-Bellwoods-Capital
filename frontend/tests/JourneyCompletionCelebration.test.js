import React from 'react';
import {AccessibilityInfo, Animated, StyleSheet} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import JourneyCompletionCelebration, {JOURNEY_CELEBRATION_MS} from '../components/celebrations/JourneyCompletionCelebration';
import BalloonIcon from '../components/celebrations/BalloonIcon';

describe('journey celebration overlay', () => {
    let changeMotion;
    let remove;
    let animations;
    beforeEach(() => {
        jest.clearAllMocks();
        jest.useFakeTimers({doNotFake: ['requestAnimationFrame', 'cancelAnimationFrame']});
        animations = [];
        remove = jest.fn();
        jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
        jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
        jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((name, listener) => {
            changeMotion = listener;
            return {remove};
        });
        jest.spyOn(Animated, 'timing').mockImplementation((value, options) => {
            const animation = {start: jest.fn(), stop: jest.fn(), options};
            animations.push(animation);
            return animation;
        });
    });
    afterEach(() => {
        jest.clearAllTimers();
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    const resize = (view, width, height) => fireEvent(view.getByTestId('journey-completion-celebration'), 'layout', {
        nativeEvent: {layout: {width, height}},
    });
    async function show(onFinish) {
        const view = render(<JourneyCompletionCelebration onFinish={onFinish}/>);
        resize(view, 390, 844);
        await act(async () => {});
        return view;
    }

    it('shows accessible, touch-through balloons and confetti, fades and dismisses once', async () => {
        const finish = jest.fn();
        const view = await show(finish);
        expect(view.getByTestId('journey-completion-celebration').props.pointerEvents).toBe('none');
        expect(view.getByLabelText('Journey complete. Great job!')).toBeTruthy();
        expect(view.getByTestId('journey-confetti', {includeHiddenElements: true})).toBeTruthy();
        expect(view.getByTestId('journey-balloons', {includeHiddenElements: true})).toBeTruthy();
        expect(view.queryByTestId('journey-confetti')).toBeNull();
        expect(animations[0].options).toMatchObject({toValue: 0, duration: 450, delay: JOURNEY_CELEBRATION_MS - 450, useNativeDriver: true});
        act(() => jest.advanceTimersByTime(JOURNEY_CELEBRATION_MS - 1));
        expect(finish).not.toHaveBeenCalled();
        act(() => jest.advanceTimersByTime(1));
        expect(view.queryByTestId('journey-completion-celebration')).toBeNull();
        expect(finish).toHaveBeenCalledTimes(1);
    });

    it('uses a static SVG illustration for reduced motion', async () => {
        AccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(true);
        const view = await show();
        expect(view.getByTestId('journey-static-balloons', {includeHiddenElements: true})).toBeTruthy();
        expect(view.queryByTestId('journey-confetti', {includeHiddenElements: true})).toBeNull();
        expect(view.UNSAFE_getAllByType(BalloonIcon)).toHaveLength(3);
        expect(animations).toHaveLength(1); // Only the dismissal fade.
        act(() => jest.advanceTimersByTime(JOURNEY_CELEBRATION_MS));
        expect(view.queryByTestId('journey-completion-celebration')).toBeNull();
    });

    it('stops motion immediately without extending the celebration lifetime', async () => {
        const view = await show();
        act(() => jest.advanceTimersByTime(2000));
        act(() => changeMotion(true));
        expect(animations[1].stop).toHaveBeenCalled();
        expect(view.getByTestId('journey-static-balloons', {includeHiddenElements: true})).toBeTruthy();
        expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledTimes(1);
        act(() => jest.advanceTimersByTime(JOURNEY_CELEBRATION_MS - 2000));
        expect(view.queryByTestId('journey-completion-celebration')).toBeNull();
    });

    it('fits phones, tablets, landscape and narrow windows without restarting', async () => {
        const view = await show();
        const sizes = [];
        for (const [width, height] of [[320, 568], [430, 932], [768, 1024], [1024, 768], [844, 300], [140, 300]]) {
            resize(view, width, height);
            const icons = view.UNSAFE_getAllByType(BalloonIcon);
            const size = icons[0].props.size;
            expect(size * 3).toBeLessThan(width);
            expect(size * 1.5).toBeLessThan(height);
            for (const icon of icons) {
                const floating = icon.parent;
                const style = StyleSheet.flatten(floating.props.style);
                expect(style.left - size * 0.12).toBeGreaterThanOrEqual(-0.001);
                expect(style.left + size * 1.12).toBeLessThanOrEqual(width + 0.001);
                const rise = style.transform[0].translateY;
                expect(typeof rise === 'number' ? rise : rise.__getValue()).toBeGreaterThan(height);
            }
            sizes.push(size);
        }
        expect(sizes[2]).toBe(sizes[3]);
        expect(sizes[2]).toBeGreaterThan(sizes[0]);
        expect(sizes[5]).toBeLessThan(sizes[0]);
        resize(view, 0, 0);
        resize(view, 844, 390);
        view.rerender(<JourneyCompletionCelebration/>);
        expect(animations).toHaveLength(2);
        expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledTimes(1);
    });

    it('cleans up timers, animations and the setting listener on unmount', async () => {
        const finish = jest.fn();
        const view = await show(finish);
        view.unmount();
        expect(remove).toHaveBeenCalledTimes(1);
        expect(animations.every(animation => animation.stop.mock.calls.length === 1)).toBe(true);
        act(() => jest.advanceTimersByTime(JOURNEY_CELEBRATION_MS));
        expect(finish).not.toHaveBeenCalled();
    });

    it('waits for the motion setting and prefers a newer live change', async () => {
        let resolve;
        AccessibilityInfo.isReduceMotionEnabled.mockReturnValue(new Promise(done => {resolve = done;}));
        const view = await show();
        expect(animations).toHaveLength(0);
        act(() => changeMotion(true));
        await act(async () => resolve(false));
        expect(view.getByTestId('journey-static-balloons', {includeHiddenElements: true})).toBeTruthy();
        expect(animations).toHaveLength(1);
    });
});
