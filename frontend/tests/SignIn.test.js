import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import SignIn from '../screens/Authentication/LogIn';
import { NetworkContext } from "../contexts/Networking"

// LogIn's password eye icon (Ionicons) loads fonts, which needs the native font module.
jest.mock('expo-font', () => ({
  useFonts: () => [true],
  isLoaded: jest.fn(() => true),
  loadAsync: jest.fn(() => Promise.resolve()),
}));


const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
};
const initialProps = { route: { params: "" } };

describe('<SignIn />', () => {
  const mockSignIn = jest.fn();
  const mockNetworkContext = {
    signIn: mockSignIn,
  };

  it('renders correctly', () => {
    const tree = TestRenderer.create(
      <NetworkContext.Provider value={mockNetworkContext}>
        <SignIn navigation={mockNavigation} />
      </NetworkContext.Provider>
    ).toJSON();

    expect(tree).toMatchSnapshot();
  });

  it('toggles the checkbox state', async () => {
    let testRenderer;
    // Let the screen finish loading the remembered sign-in before toggling.
    await act(async () => {
      testRenderer = TestRenderer.create(
        <NetworkContext.Provider value={mockNetworkContext}>
          <SignIn navigation={mockNavigation} />
        </NetworkContext.Provider>
      );
    });

    testRenderer.root.findByProps({ children: 'Remember me' });

    // Remember me is on by default and only remembers the username or email, never the password.
    const findCheckBox = () => testRenderer.root.findByProps({ testID: 'rememberMeCheckBox' });
    expect(findCheckBox().props.value).toBe(true);

    await act(async () => {
      findCheckBox().props.onValueChange();
    });

    expect(findCheckBox().props.value).toBe(false);
  });
});