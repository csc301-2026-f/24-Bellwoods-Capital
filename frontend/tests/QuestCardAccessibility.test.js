import React from 'react';
import '@testing-library/react-native/extend-expect';
import {act, fireEvent, render, screen} from '@testing-library/react-native';
import {Provider as PaperProvider} from 'react-native-paper';
import ChatQuestCard from '../components/ChatQuestCard';
import QuestCard from '../components/QuestCard';
import ShopQuestCard from '../components/ShopQuestCard';
import {NetworkContext} from '../contexts/Networking';

jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({navigate: jest.fn()}),
}));

jest.mock('expo-font', () => ({
    isLoaded: () => true,
}));

const quest = {id: 1, name: 'Take a walk', instructions: 'Walk outside.', unlock_price: 10};

const renderCard = (Component, item, props = {}, network = {}) => render(
    <PaperProvider>
        <NetworkContext.Provider value={network}>
            <Component item={item} index={0} {...props}/>
        </NetworkContext.Provider>
    </PaperProvider>
);

describe.each([
    ['chat card', ChatQuestCard, {}],
    ['quest card', QuestCard, {}],
    ['unlocked shop card', ShopQuestCard, {unlocked: true}],
    ['locked shop card', ShopQuestCard, {unlocked: false}],
])('%s accessibility', (_name, Component, props) => {
    it.each([
        ['known difficulty without a time estimate', {difficulty: 3, estimated_time: null}, 'Difficulty: 3', '3'],
        ['zero difficulty', {difficulty: 0, estimated_time: 10}, 'Difficulty: 0', '0'],
        ['null difficulty with a time estimate', {difficulty: null, estimated_time: 10}, 'Difficulty unknown', 'Unknown'],
        ['missing difficulty with a time estimate', {estimated_time: 10}, 'Difficulty unknown', 'Unknown'],
    ])('describes %s accurately', (_case, metadata, label, visibleValue) => {
        renderCard(Component, {...quest, ...metadata}, props);

        expect(screen.getByRole('header', {name: quest.name})).toBeTruthy();
        expect(screen.getByLabelText(label)).toHaveTextContent(visibleValue);
        expect(screen.getByRole('button', {
            name: props.unlocked === false ? `Unlock ${quest.name} with 10 coins` : `Start quest: ${quest.name}`,
        })).toBeTruthy();
    });
});

it('updates the favourite action label and selected state after activation', async () => {
    const network = {addToPlaylist: jest.fn().mockResolvedValue({})};
    renderCard(QuestCard, {...quest, difficulty: 3}, {
        setSnackbarVisible: jest.fn(),
    }, network);

    const favourite = screen.getByRole('button', {name: `Add ${quest.name} to favourites`, selected: false});
    await act(async () => fireEvent.press(favourite));

    expect(network.addToPlaylist).toHaveBeenCalledWith(quest.id);
    expect(screen.getByRole('button', {name: `Remove ${quest.name} from favourites`, selected: true})).toBeTruthy();
});

it('makes icon-only quest actions discoverable by their purpose', () => {
    const onHide = jest.fn();
    const navigate = jest.fn();
    renderCard(QuestCard, quest, {isUserQuest: true, onHide, navigation: {navigate}});

    fireEvent.press(screen.getByRole('button', {name: `Edit ${quest.name}`}));
    expect(navigate).toHaveBeenCalledWith('Edit Quest', {quest});
    fireEvent.press(screen.getByRole('button', {name: `Hide ${quest.name}`}));
    expect(onHide).toHaveBeenCalledWith(quest);
    expect(screen.getByRole('button', {name: `Delete ${quest.name}`})).toBeTruthy();
    expect(screen.getByRole('button', {name: `Share ${quest.name}`})).toBeTruthy();
});
