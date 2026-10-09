import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import NewQuest from '../screens/NewQuest';
import { NetworkContext, NetworkContextProvider } from "../contexts/Networking"
import { NavigationContainer } from '@react-navigation/native';

const mockNavigate = jest.fn();
const mockNavigation = {
    navigate: mockNavigate,
};

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true),  // Always return that fonts are loaded
}));

// same format as from SignIn.test.js
describe('<NewQuest />', () => {
    const mockNewQuest = jest.fn();
    const mockNetworkContext = {
        newQuest: mockNewQuest,
    };

    it('renders correctly', () => {
        const tree = TestRenderer.create(
          <NavigationContainer>
            <NetworkContext.Provider value={mockNetworkContext}>
              <NewQuest navigation={mockNavigation} />
            </NetworkContext.Provider>
          </NavigationContainer>
        ).toJSON();
        expect(tree).toMatchSnapshot();
    });

    it('fills information', async() => {
        const testRenderer = TestRenderer.create(
          <NavigationContainer>
            <NetworkContext.Provider value={mockNetworkContext}>
              <NewQuest navigation={mockNavigation} />
            </NetworkContext.Provider>
          </NavigationContainer>
        );

        // find quest name input field
        const nameInput = testRenderer.root.findByProps({ testID: 'nameInput'});
        expect(nameInput.props.value).toBe('');

        await act(async () => {
            nameInput.props.onChangeText('testing testing 123!')
        });

        expect(nameInput.props.value).toBe('testing testing 123!');
    });
})

