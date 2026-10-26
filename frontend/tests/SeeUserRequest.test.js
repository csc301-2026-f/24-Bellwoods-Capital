import React from 'react';
import { render } from '@testing-library/react-native';
import SeeBuddyRequests from '../screens/seeBuddyRequest'
import {NetworkContext} from "../contexts/Networking";
import {NavigationContainer} from "@react-navigation/native";

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true), 
}));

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