import React from 'react';
import '@testing-library/react-native/extend-expect';
import {act, fireEvent, render, screen} from '@testing-library/react-native';
import {Provider as PaperProvider} from 'react-native-paper';
import QuestFeedbackScreen from '../screens/QuestFeedbackScreen';
import {NetworkContext} from '../contexts/Networking';

jest.mock('../screens/Achievements', () => ({
    notifyOfNewlyCompletedAchievements: jest.fn(),
}));

const quest = {id: 1, name: 'Take a walk', survey_question: 'What did you notice?'};
const renderFeedback = (network = {}, navigation = {navigate: jest.fn()}) => render(
    <PaperProvider>
        <NetworkContext.Provider value={network}>
            <QuestFeedbackScreen
                route={{params: {quest, journey: null, answer: 'Done', numericField: ''}}}
                navigation={navigation}
            />
        </NetworkContext.Provider>
    </PaperProvider>
);

it('labels feedback inputs and exposes the current slider values', () => {
    renderFeedback();

    const feeling = screen.getByLabelText('Rate your feeling after completing the quest');
    const rating = screen.getByLabelText('Rate the quest');
    expect(feeling.props.accessibilityRole).toBe('adjustable');
    expect(rating.props.accessibilityRole).toBe('adjustable');
    expect(feeling).toHaveAccessibilityValue({min: 1, max: 10, now: 5});
    expect(rating).toHaveAccessibilityValue({min: 1, max: 10, now: 5});

    fireEvent(feeling, 'change', {nativeEvent: {value: 7}});
    fireEvent(rating, 'change', {nativeEvent: {value: 9}});
    expect(screen.getByLabelText('Rate your feeling after completing the quest'))
        .toHaveAccessibilityValue({min: 1, max: 10, now: 7});
    expect(screen.getByLabelText('Rate the quest'))
        .toHaveAccessibilityValue({min: 1, max: 10, now: 9});
    expect(screen.getByLabelText(quest.survey_question)).toBeTruthy();
});

it('exposes Submit as disabled while feedback is pending and prevents repeat submissions', async () => {
    let finishSubmission;
    const pending = new Promise(resolve => { finishSubmission = resolve; });
    const network = {
        getUserMeta: jest.fn().mockResolvedValue({level: 1, xp_carryover: 5, level_xp_requirement: 100}),
        getAllAchievements: jest.fn().mockResolvedValue([]),
        completeQuest: jest.fn(() => pending),
        getStreak: jest.fn(),
    };
    const navigation = {navigate: jest.fn()};
    renderFeedback(network, navigation);

    await act(async () => {
        fireEvent.press(screen.getByRole('button', {name: 'Submit', disabled: false}));
    });

    const submitting = screen.getByRole('button', {name: 'Submitting quest feedback', disabled: true});
    expect(submitting).toBeDisabled();
    await act(async () => fireEvent.press(submitting));
    expect(network.getUserMeta).toHaveBeenCalledTimes(1);
    expect(network.completeQuest).toHaveBeenCalledTimes(1);

    await act(async () => finishSubmission());
    expect(navigation.navigate).toHaveBeenCalledWith('XP', expect.objectContaining({quest}));
    expect(screen.getByRole('button', {name: 'Submit', disabled: false})).toBeEnabled();
});
