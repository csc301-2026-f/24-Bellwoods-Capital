import React from 'react';
import {StyleSheet} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';
import WelcomeBack, {
    WELCOME_BACK_FADE_OUT_MS,
    WELCOME_BACK_HOLD_MS,
} from '../components/animations/WelcomeBack';

let mockReduceMotion = false;
jest.mock('../components/animations/reduceMotion', () => ({
    isReduceMotionOn: () => mockReduceMotion,
    useReduceMotion: () => mockReduceMotion,
}));

beforeEach(() => {
    mockReduceMotion = false;
});

const PLAY_TIME = WELCOME_BACK_HOLD_MS + WELCOME_BACK_FADE_OUT_MS + 200;

describe('<WelcomeBack />', () => {
    it('shows the wave and message, then removes itself and calls onFinish', () => {
        const onFinish = jest.fn();
        render(<WelcomeBack ready skip={false} onFinish={onFinish}/>);

        // The hand is hidden from screen readers; the announcement covers it.
        expect(screen.getByText('👋', {includeHiddenElements: true})).toBeTruthy();
        expect(screen.getByText('Welcome Back!')).toBeTruthy();
        expect(onFinish).not.toHaveBeenCalled();

        act(() => {
            jest.advanceTimersByTime(PLAY_TIME);
        });

        expect(screen.queryByText('Welcome Back!')).toBeNull();
        expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it('never blocks touches on the screen underneath', () => {
        render(<WelcomeBack ready/>);
        expect(screen.getByTestId('welcome-back-overlay').props.pointerEvents).toBe('none');
    });

    it('does not play when skipped (first-run tutorial is showing)', () => {
        render(<WelcomeBack ready skip/>);
        expect(screen.queryByText('Welcome Back!')).toBeNull();
    });

    it('waits until ready before playing', () => {
        const {rerender} = render(<WelcomeBack ready={false} skip={false}/>);
        expect(screen.queryByText('Welcome Back!')).toBeNull();

        rerender(<WelcomeBack ready skip={false}/>);
        expect(screen.getByText('Welcome Back!')).toBeTruthy();
    });

    it('decides once: finishing the tutorial later does not start it', () => {
        const {rerender} = render(<WelcomeBack ready skip/>);
        rerender(<WelcomeBack ready skip={false}/>);
        expect(screen.queryByText('Welcome Back!')).toBeNull();
    });

    it('plays only once per mount', () => {
        const {rerender} = render(<WelcomeBack ready/>);
        act(() => {
            jest.advanceTimersByTime(PLAY_TIME);
        });
        rerender(<WelcomeBack ready/>);
        expect(screen.queryByText('Welcome Back!')).toBeNull();
    });

    it('with Reduce Motion on, fades in without bouncing or waving', () => {
        mockReduceMotion = true;
        const onFinish = jest.fn();
        render(<WelcomeBack ready onFinish={onFinish}/>);
        const hand = screen.getByText('👋', {includeHiddenElements: true});
        const [scale, rotate] = StyleSheet.flatten(hand.props.style).transform;
        // Full size and upright from the first frame.
        expect(scale.scale).toBe(1);
        act(() => {
            jest.advanceTimersByTime(400);
        });
        expect(rotate.rotate).toBe('0deg');
        expect(scale.scale).toBe(1);
        act(() => {
            jest.advanceTimersByTime(PLAY_TIME);
        });
        expect(onFinish).toHaveBeenCalledTimes(1);
    });
});
