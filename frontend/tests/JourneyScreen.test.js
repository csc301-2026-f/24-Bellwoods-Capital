import React from 'react';
import TestRenderer from 'react-test-renderer';
import FeaturedJourneys from '../screens/FeaturedJourneys';
import { NetworkContext } from "../contexts/Networking";



const mockNavigate = jest.fn();
const mockAddListener = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  addListener: mockAddListener
};

const mock_unsubscribe = jest.fn();

describe('<FeaturedJourneys />', () => {
    const mockGetFeaturedJourneys = jest.fn();
    const mockGetStreak = jest.fn();
    const mockNetworkContext = {
        getFeaturedJourneys: mockGetFeaturedJourneys,
        getStreak: mockGetStreak,
        journeys: [],
        streak: {streak: 0},
    };

    it('renders correctly', () => {
        const screen = TestRenderer.create(
            <NetworkContext.Provider value={mockNetworkContext}>
                <FeaturedJourneys navigation={mockNavigation} _unsubscribe={mock_unsubscribe}/>
            </NetworkContext.Provider>
        ).toJSON();

        expect(screen).toMatchSnapshot();
    });
});
