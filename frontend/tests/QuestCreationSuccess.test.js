import React from 'react';
import { Alert, Animated } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Button } from 'react-native-paper';
import CreateQuest from '../screens/CreateQuest';
import QuestCreationSuccess from '../components/QuestCreationSuccess';
import { NetworkContext } from '../contexts/Networking';

const mockGoBack = jest.fn();
const mockNavigation = { goBack: mockGoBack };
jest.mock('@react-navigation/native', () => ({ useNavigation: () => mockNavigation }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null, MaterialIcons: () => null }));
jest.mock('react-native-dropdown-picker', () => () => null);
jest.mock('@react-native-community/slider', () => () => null);

describe('quest creation celebration', () => {
    let completeAnimation;
    let stopAnimation;
    let newQuest;

    beforeEach(() => {
        jest.clearAllMocks();
        newQuest = jest.fn().mockResolvedValue({ id: 57, name: 'Take a walk' });
        stopAnimation = jest.fn();
        jest.spyOn(Animated, 'sequence').mockImplementation(() => ({
            start: callback => { completeAnimation = callback; },
            stop: stopAnimation,
        }));
        jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    const renderForm = () => render(
        <NetworkContext.Provider value={{ newQuest, getUserEmail: jest.fn().mockResolvedValue('user@example.com'), username: 'user' }}>
            <CreateQuest />
        </NetworkContext.Provider>
    );

    const fillForm = screen => {
        fireEvent.changeText(screen.getByPlaceholderText('Quest Title'), 'Take a walk');
        fireEvent.changeText(screen.getByPlaceholderText('How to complete this quest'), 'Walk outside');
        fireEvent.changeText(screen.getByPlaceholderText('How does this quest benefit me?'), 'Fresh air');
    };

    const submit = async screen => {
        await act(async () => { fireEvent.press(screen.getByText('Submit Quest')); });
    };

    it('shows the submitted name and sparkles only after success, then navigates on completion', async () => {
        let resolveRequest;
        newQuest.mockImplementation(() => new Promise(resolve => { resolveRequest = resolve; }));
        const screen = renderForm();
        fillForm(screen);
        await submit(screen);
        expect(screen.queryByTestId('quest-creation-success')).toBeNull();
        expect(mockGoBack).not.toHaveBeenCalled();

        await act(async () => { resolveRequest({ id: 57 }); });
        expect(screen.getByText('Take a walk')).toBeTruthy();
        expect(screen.getAllByTestId('quest-success-sparkle')).toHaveLength(6);
        expect(mockGoBack).not.toHaveBeenCalled();
        expect(screen.UNSAFE_getByType(Button).props.disabled).toBe(true);
        await act(async () => { screen.UNSAFE_getByType(Button).props.onPress(); });
        expect(newQuest).toHaveBeenCalledTimes(1);

        act(() => completeAnimation({ finished: true }));
        expect(mockGoBack).toHaveBeenCalledTimes(1);
    });

    it.each([[], null, undefined])('keeps the form open for an unsuccessful response: %p', async response => {
        newQuest.mockResolvedValue(response);
        const screen = renderForm();
        fillForm(screen);
        await submit(screen);
        expect(screen.queryByTestId('quest-creation-success')).toBeNull();
        expect(mockGoBack).not.toHaveBeenCalled();
        expect(screen.UNSAFE_getByType(Button).props.disabled).toBe(false);
    });

    it('allows retry after a rejected request without celebrating', async () => {
        newQuest.mockRejectedValue(new Error('Offline'));
        const screen = renderForm();
        fillForm(screen);
        await submit(screen);
        expect(Alert.alert).toHaveBeenCalledWith('Quest creation failed', 'Please try again.');
        expect(screen.queryByTestId('quest-creation-success')).toBeNull();
        expect(mockGoBack).not.toHaveBeenCalled();
        expect(screen.UNSAFE_getByType(Button).props.disabled).toBe(false);
    });

    it('does not submit or celebrate when required fields are empty', async () => {
        const screen = renderForm();
        await submit(screen);
        expect(newQuest).not.toHaveBeenCalled();
        expect(screen.queryByTestId('quest-creation-success')).toBeNull();
        expect(mockGoBack).not.toHaveBeenCalled();
    });

    it('fades in, pauses, fades out, and stops on unmount without navigating on cancellation', () => {
        const timing = jest.spyOn(Animated, 'timing');
        const delay = jest.spyOn(Animated, 'delay');
        const onFinish = jest.fn();
        const screen = render(<QuestCreationSuccess questName="Take a walk" onFinish={onFinish} />);
        expect(timing).toHaveBeenNthCalledWith(1, expect.anything(), {
            toValue: 1, duration: 250, useNativeDriver: true,
        });
        expect(delay).toHaveBeenCalledWith(1400);
        expect(timing).toHaveBeenNthCalledWith(2, expect.anything(), {
            toValue: 0, duration: 400, useNativeDriver: true,
        });
        act(() => completeAnimation({ finished: false }));
        expect(onFinish).not.toHaveBeenCalled();
        screen.unmount();
        expect(stopAnimation).toHaveBeenCalledTimes(1);
    });
});
