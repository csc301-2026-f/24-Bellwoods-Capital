import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import {Animated, Alert} from 'react-native';
import SeeBuddyRequests from '../screens/seeBuddyRequest'
import {NetworkContext} from "../contexts/Networking";
import {NavigationContainer} from "@react-navigation/native";

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true), 
}));

jest.mock('../screens/Achievements', () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));

describe('Friend added celebration', () => {
    let context;
    let finishAnimation;

    beforeEach(() => {
        context = {
            username: 'me',
            fetchBuddyRequest: jest.fn().mockResolvedValue(['buddy']),
            fetchUserByUsername: jest.fn().mockResolvedValue({username: 'buddy', firstname: 'Buddy', lastname: 'Test'}),
            getAllAchievements: jest.fn().mockResolvedValue([]),
            acceptBuddyRequest: jest.fn().mockResolvedValue(true),
            getChats: jest.fn().mockResolvedValue([{chat_id: 1, members: [{username: 'me'}, {username: 'buddy'}]}]),
        };
        jest.spyOn(Animated, 'sequence').mockImplementation(() => ({
            start: callback => { finishAnimation = callback; },
            stop: jest.fn(),
        }));
        jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    const renderRequests = () => render(
        <NavigationContainer>
            <NetworkContext.Provider value={context}><SeeBuddyRequests/></NetworkContext.Provider>
        </NavigationContainer>
    );

    it('waits for acceptance, prevents duplicate submissions, and dismisses after the animation', async () => {
        let accept;
        context.acceptBuddyRequest.mockImplementation(() => new Promise(resolve => {accept = resolve;}));
        const screen = renderRequests();
        const button = await screen.findByLabelText('Accept friend request from buddy');
        expect(screen.queryByText('Friend Added!')).toBeNull();
        fireEvent.press(button);
        await waitFor(() => expect(context.acceptBuddyRequest).toHaveBeenCalledTimes(1));
        fireEvent.press(button);
        expect(context.acceptBuddyRequest).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('Friend Added!')).toBeNull();
        await act(async () => accept(true));
        expect(screen.getByText('Friend Added!')).toBeTruthy();
        expect(screen.queryByTestId('buddy')).toBeNull();
        act(() => finishAnimation({finished: true}));
        expect(screen.queryByText('Friend Added!')).toBeNull();
    });

    it('keeps failed requests available without celebrating or starting a chat', async () => {
        context.acceptBuddyRequest.mockResolvedValue(false);
        const screen = renderRequests();
        fireEvent.press(await screen.findByLabelText('Accept friend request from buddy'));
        await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
        expect(screen.queryByText('Friend Added!')).toBeNull();
        expect(screen.getByTestId('buddy')).toBeTruthy();
        expect(context.getChats).not.toHaveBeenCalled();
    });

    it('celebrates successful acceptance even when chat setup fails', async () => {
        context.getChats.mockRejectedValue(new Error('Chat unavailable'));
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
        const screen = renderRequests();
        fireEvent.press(await screen.findByLabelText('Accept friend request from buddy'));
        expect(await screen.findByText('Friend Added!')).toBeTruthy();
        await waitFor(() => expect(warn).toHaveBeenCalled());
        expect(Alert.alert).not.toHaveBeenCalled();
    });
});

describe('BuddyRequest', () => {
    it('displays buddy requests', async () => {
        //  We'll mock netContext.fetchBuddyRequest() to return 2 buddies
        let mockFetchBuddyRequest = jest.fn();
        // Returns buddy usernames
        mockFetchBuddyRequest.mockReturnValue(["buddy1", "buddy2"]);

        // Returns the profile for each buddy username
        let mockFetchUserByUsername = jest.fn((username) => Promise.resolve({
            username: username,
            firstname: username,
            lastname: "Test",
            profile_picture: null,
        }));

        let mockNetworkContext = {
            fetchBuddyRequest: mockFetchBuddyRequest,
            fetchUserByUsername: mockFetchUserByUsername,
        };

        let {findByTestId} = render(
            <NavigationContainer>
                <NetworkContext.Provider value={mockNetworkContext}>
                    <SeeBuddyRequests></SeeBuddyRequests>
                </NetworkContext.Provider>
            </NavigationContainer>
        );

        // We expect there to be two BuddyRequest components each with testId {buddyUsername}
        let buddy1 = await findByTestId("buddy1");
        expect(buddy1).toBeDefined();

        let buddy2 = await findByTestId("buddy2");
        expect(buddy2).toBeDefined();
    });
});
