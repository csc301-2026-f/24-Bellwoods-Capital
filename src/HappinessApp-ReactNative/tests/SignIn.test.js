import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import SignIn from '../screens/Authentication/LogIn';
import { NetworkContext } from "../contexts/Networking"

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
    const testRenderer = TestRenderer.create(
      <NetworkContext.Provider value={mockNetworkContext}>
        <SignIn navigation={mockNavigation} />
      </NetworkContext.Provider>
    );

    const rememberMeText = testRenderer.root.findByProps({ children: 'Remember Me' });

    // Find the CheckBox component
    const checkBox = testRenderer.root.findByProps({ testID: 'rememberMeCheckBox' });

    expect(checkBox.props.value).toBe(false);

    await act(async () => {
      checkBox.props.onValueChange();
    });

    expect(checkBox.props.value).toBe(true);
  });
});