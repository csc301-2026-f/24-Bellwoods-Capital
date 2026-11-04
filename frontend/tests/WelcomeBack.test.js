import React from 'react';
import {StyleSheet} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';
import WelcomeBack, {
    FADE_OUT_START_MS,
    LETTERS_AT,
    LETTERS_END_MS,
    LETTER_STAGGER_MS,
    LINE_AT,
    LINE_MS,
    SCREEN_IN_MS,
    WELCOME_BACK_TOTAL_MS,
} from '../components/animations/WelcomeBack';

let mockReduceMotion = false;
jest.mock('../components/animations/reduceMotion', () => ({
    isReduceMotionOn: () => mockReduceMotion,
    useReduceMotion: () => mockReduceMotion,
}));

beforeEach(() => {
    mockReduceMotion = false;
});

const PLAY_TIME = WELCOME_BACK_TOTAL_MS + 200;
const LAST_LETTER = 'Welcome back'.length - 1;
// Every letter except the space between the words.
const LETTER_INDICES = [...'Welcome back'].map((c, i) => (c === ' ' ? -1 : i)).filter((i) => i >= 0);

const advance = (ms) => {
    act(() => {
        jest.advanceTimersByTime(ms);
    });
};

const styleOf = (testID) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
const message = () => screen.queryByLabelText('Welcome back');
const rise = (i) => styleOf(`welcome-back-letter-${i}`).transform[0].translateY;
const line = () => styleOf('welcome-back-line').transform[0].scaleX;

describe('<WelcomeBack />', () => {
    it('shows "Welcome back" on the redesign paper, then removes itself', () => {
        const onFinish = jest.fn();
        render(<WelcomeBack ready skip={false} onFinish={onFinish}/>);

        expect(message()).toBeTruthy();
        expect(styleOf('welcome-back-overlay').backgroundColor).toBe('#F5F1E8');

        advance(PLAY_TIME);

        expect(message()).toBeNull();
        expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it('fades in quickly, holds, then fades out', () => {
        render(<WelcomeBack ready/>);
        expect(styleOf('welcome-back-overlay').opacity).toBe(0);
        advance(SCREEN_IN_MS + 20);
        expect(styleOf('welcome-back-overlay').opacity).toBe(1);
        advance(FADE_OUT_START_MS - SCREEN_IN_MS - 40);
        expect(styleOf('welcome-back-overlay').opacity).toBe(1);
        advance(250);
        expect(styleOf('welcome-back-overlay').opacity).toBeLessThan(1);
    });

    it('raises the letters one after another', () => {
        render(<WelcomeBack ready/>);
        expect(rise(0)).toBeGreaterThan(0);
        expect(styleOf(`welcome-back-letter-${LAST_LETTER}`).opacity).toBe(0);

        // The first letter is moving before the last one has started.
        advance(LETTERS_AT + LETTER_STAGGER_MS * 3);
        expect(rise(0)).toBeLessThan(rise(LAST_LETTER));
        expect(styleOf('welcome-back-letter-0').opacity).toBeGreaterThan(0);
        expect(styleOf(`welcome-back-letter-${LAST_LETTER}`).opacity).toBe(0);

        advance(LETTERS_END_MS);
        LETTER_INDICES.forEach((i) => {
            expect(rise(i)).toBe(0);
            expect(styleOf(`welcome-back-letter-${i}`).opacity).toBe(1);
        });
    });

    it('can wrap onto two lines by word on small screens or with large text', () => {
        render(<WelcomeBack ready/>);
        const message = styleOf('welcome-back-message');
        expect(message.flexDirection).toBe('row');
        expect(message.flexWrap).toBe('wrap');
        // Letters grow with the text size setting, but only so far.
        expect(screen.getByTestId('welcome-back-letter-0').props.maxFontSizeMultiplier).toBeGreaterThan(1);
    });

    it('draws the green line under the message', () => {
        render(<WelcomeBack ready/>);
        expect(line()).toBe(0);
        advance(LINE_AT + LINE_MS / 2);
        expect(line()).toBeGreaterThan(0);
        expect(line()).toBeLessThan(1);
        advance(LINE_MS);
        expect(line()).toBe(1);
    });

    it('keeps playing through re-renders and finishes on time', () => {
        const onFinish = jest.fn();
        const {rerender} = render(<WelcomeBack ready onFinish={onFinish}/>);
        advance(SCREEN_IN_MS + 100);
        expect(styleOf('welcome-back-overlay').opacity).toBe(1);
        // The app re-renders a lot while it loads after login.
        rerender(<WelcomeBack ready onFinish={() => onFinish()}/>);
        expect(styleOf('welcome-back-overlay').opacity).toBe(1);
        advance(PLAY_TIME - SCREEN_IN_MS - 100);
        expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it('never blocks touches on the screen underneath', () => {
        render(<WelcomeBack ready/>);
        expect(screen.getByTestId('welcome-back-overlay').props.pointerEvents).toBe('none');
    });

    it('does not play when skipped (first-run tutorial is showing)', () => {
        render(<WelcomeBack ready skip/>);
        expect(message()).toBeNull();
    });

    it('waits until ready before playing', () => {
        const {rerender} = render(<WelcomeBack ready={false} skip={false}/>);
        expect(message()).toBeNull();

        rerender(<WelcomeBack ready skip={false}/>);
        expect(message()).toBeTruthy();
    });

    it('decides once: finishing the tutorial later does not start it', () => {
        const {rerender} = render(<WelcomeBack ready skip/>);
        rerender(<WelcomeBack ready skip={false}/>);
        expect(message()).toBeNull();
    });

    it('plays only once per mount', () => {
        const {rerender} = render(<WelcomeBack ready/>);
        advance(PLAY_TIME);
        rerender(<WelcomeBack ready/>);
        expect(message()).toBeNull();
    });

    it('with Reduce Motion on, only fades: no rising letters or drawing line', () => {
        mockReduceMotion = true;
        const onFinish = jest.fn();
        render(<WelcomeBack ready onFinish={onFinish}/>);
        expect(rise(0)).toBe(0);
        expect(rise(LAST_LETTER)).toBe(0);
        expect(line()).toBe(1);
        advance(PLAY_TIME);
        expect(onFinish).toHaveBeenCalledTimes(1);
    });
});
