import React, {useState} from 'react';
import {AccessibilityInfo, Alert} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import {NetworkContext} from '../contexts/Networking';
import CheckInScreen from '../screens/quest/CheckInScreen';
import QuestCompleteScreen from '../screens/quest/QuestCompleteScreen';
import {JOURNEY_CELEBRATION_MS} from '../components/celebrations/JourneyCompletionCelebration';

jest.mock('expo-notifications', () => ({}));
jest.mock('../contexts/networkingHelpers/notifications', () => ({}));
jest.mock('../screens/Achievements', () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Check-in (the old feedback screen) and Quest complete (the old XP screen) in the redesign.

const quest = {id: 3, survey_question: '', name: 'Final quest'};
const journey = {id: 12, name: 'A journey'};
const metadata = {level: 1, xp_carryover: 5, level_xp_requirement: 10};
const xpParams = {quest, journey, oldLevel: 1, oldXp: 5, oldXpRequirement: 10};

describe('journey celebration completion flow', () => {
    let network;
    let navigation;
    let blur;
    beforeEach(() => {
        jest.useFakeTimers({doNotFake: ['requestAnimationFrame', 'cancelAnimationFrame']});
        jest.clearAllMocks();
        network = {
            getUserMeta: jest.fn().mockResolvedValue(metadata),
            getAllAchievements: jest.fn().mockResolvedValue([]),
            getStreak: jest.fn(),
            getCoins: jest.fn().mockResolvedValue(10),
            getJourneyProgress: jest.fn().mockResolvedValue([]),
            completeQuest: jest.fn().mockResolvedValue({Success: 'Success', journeyCompleted: true}),
        };
        navigation = {
            navigate: jest.fn(), setOptions: jest.fn(), setParams: jest.fn(),
            addListener: jest.fn((event, handler) => {blur = handler; return jest.fn();}),
        };
        jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    });
    afterEach(() => jest.restoreAllMocks());

    const feedback = (params = {quest, journey, answer: 'Done'}) => render(
        <NetworkContext.Provider value={network}>
            <CheckInScreen route={{params}} navigation={navigation}/>
        </NetworkContext.Provider>
    );
    const submit = async view => {
        if (view.queryByTestId('save-feedback') === null) {
            await act(async () => { fireEvent(view.getByLabelText('Rate your feeling after completing the quest'), 'onRNCSliderValueChange', {nativeEvent: {value: 8}}); });
        }
        await act(async () => { fireEvent.press(view.getByTestId('save-feedback')); });
    };

    it('passes a celebration event only after final quest completion is confirmed', async () => {
        let confirm;
        network.completeQuest.mockReturnValue(new Promise(resolve => {confirm = resolve;}));
        const view = feedback();
        await submit(view);
        expect(navigation.navigate).not.toHaveBeenCalled();
        await act(async () => confirm({Success: 'Success', journeyCompleted: true}));
        expect(navigation.navigate).toHaveBeenCalledWith('XP', expect.objectContaining({journeyCompleted: true, journey}));
    });

    it('shows ordinary quest XP without celebrating an incomplete journey', async () => {
        network.completeQuest.mockResolvedValue({Success: 'Success', journeyCompleted: false});
        await submit(feedback());
        expect(navigation.navigate).toHaveBeenCalledWith('XP', expect.objectContaining({journeyCompleted: false}));
    });

    it.each([null, [], {Success: 'Failure'}, {journeyCompleted: true}])('stays on feedback for failed/unconfirmed quest completion: %j', async result => {
        network.completeQuest.mockResolvedValue(result);
        const view = feedback();
        await submit(view);
        expect(navigation.navigate).not.toHaveBeenCalled();
        expect(Alert.alert).toHaveBeenCalled();
        network.completeQuest.mockResolvedValue({Success: 'Success', journeyCompleted: true});
        await submit(view);
        expect(navigation.navigate).toHaveBeenCalledTimes(1);
    });

    it('blocks duplicate taps and allows retry after a rejected request', async () => {
        let reject;
        network.completeQuest.mockReturnValue(new Promise((resolve, fail) => {reject = fail;}));
        const view = feedback();
        await submit(view);
        await submit(view);
        expect(network.completeQuest).toHaveBeenCalledTimes(1);
        await act(async () => reject(new Error('offline')));
        expect(navigation.navigate).not.toHaveBeenCalled();
        network.completeQuest.mockResolvedValue({Success: 'Success'});
        await submit(view);
        expect(navigation.navigate).toHaveBeenCalledWith('XP', expect.objectContaining({journeyCompleted: false}));
    });

    it('does not celebrate standalone quests', async () => {
        await submit(feedback({quest, journey: null}));
        expect(navigation.navigate).toHaveBeenCalledWith('XP', expect.objectContaining({journeyCompleted: false}));
    });

    it('lets Skip complete an untouched check-in with neutral ratings', async () => {
        const view = feedback({quest, journey: null, answer: 'Done'});

        expect(view.queryByTestId('save-feedback')).toBeNull();
        await act(async () => { fireEvent.press(view.getByTestId('skip-feedback')); });

        expect(network.completeQuest).toHaveBeenCalledWith('FeaturedQuests', quest.id, 'Done', 5, 5, '', undefined);
        expect(navigation.navigate).toHaveBeenCalledWith('XP', expect.objectContaining({quest}));
    });

    function xp(initialParams) {
        let savedParams = initialParams;
        function Screen() {
            const [params, setParams] = useState(savedParams);
            navigation.setParams.mockImplementation(update => {
                savedParams = {...savedParams, ...update};
                setParams(savedParams);
            });
            return <NetworkContext.Provider value={network}><QuestCompleteScreen route={{params}} navigation={navigation}/></NetworkContext.Provider>;
        }
        return {Screen, params: () => savedParams};
    }

    it('consumes the event and does not replay on XP updates or revisiting the route', async () => {
        const flow = xp({...xpParams, journeyCompleted: true});
        const view = render(<flow.Screen/>);
        await act(async () => {});
        expect(view.getByTestId('journey-completion-celebration')).toBeTruthy();
        expect(flow.params().journeyCompleted).toBe(false);
        fireEvent(view.getByTestId('journey-completion-celebration'), 'layout', {nativeEvent: {layout: {width: 390, height: 844}}});
        await act(async () => {});
        act(() => jest.advanceTimersByTime(JOURNEY_CELEBRATION_MS));
        view.rerender(<flow.Screen/>);
        expect(view.queryByTestId('journey-completion-celebration')).toBeNull();
        view.unmount();
        const revisit = render(<flow.Screen/>);
        await act(async () => {});
        expect(revisit.queryByTestId('journey-completion-celebration')).toBeNull();
    });

    it('stops the celebration when leaving the XP screen', async () => {
        const flow = xp({...xpParams, journeyCompleted: true});
        const view = render(<flow.Screen/>);
        await act(async () => {});
        expect(view.getByTestId('journey-completion-celebration')).toBeTruthy();
        act(() => blur());
        expect(view.queryByTestId('journey-completion-celebration')).toBeNull();
    });

    it('never starts from journey data alone or a refreshed XP response', async () => {
        const flow = xp(xpParams);
        const view = render(<flow.Screen/>);
        await act(async () => {});
        expect(view.queryByTestId('journey-completion-celebration')).toBeNull();
        expect(navigation.setParams).not.toHaveBeenCalled();
    });
});
