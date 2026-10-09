import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import SignIn from '../screens/Authentication/LogIn';
import { NetworkContext } from "../contexts/Networking"
import SplashScreen from '../screens/Authentication/SplashScreen';

const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
};

describe('<SplashScreen />', () => {
    const mockloadToken = jest.fn();
    const mockNetworkContext = {
      loadToken: mockloadToken,
    };
  
    it('renders correctly', () => {
      const tree = TestRenderer.create(
        <NetworkContext.Provider value={mockNetworkContext}>
          <SplashScreen navigation={mockNavigation} />
        </NetworkContext.Provider>
      ).toJSON();
  
      expect(tree).toMatchSnapshot();
    });
});