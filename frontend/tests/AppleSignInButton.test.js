import React from 'react';
import {Alert, Platform} from 'react-native';
import {render, fireEvent, act, waitFor} from '@testing-library/react-native';
import {NetworkContext} from '../contexts/Networking';
import AppleSignInButton, {resetAppleSignInForTests} from '../components/AppleSignInButton';

// LogIn's password eye icon (Ionicons) loads fonts, which needs the native font module.
jest.mock('expo-font', () => ({
  useFonts: () => [true],
  isLoaded: jest.fn(() => true),
  loadAsync: jest.fn(() => Promise.resolve()),
}));


const mockConfig = {environment: 'bare'};
const mockApple = {missing: false, module: null};

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('expo-constants', () => {
    const actual = jest.requireActual('expo-constants');
    const constants = new Proxy(actual.default || {}, {
        get(target, prop) {
            if (prop === 'executionEnvironment') return mockConfig.environment;
            return target[prop];
        },
    });
    return {...actual, __esModule: true, default: constants};
});

jest.mock('expo-apple-authentication', () => {
    const React = require('react');
    const {Text, TouchableOpacity} = require('react-native');
    return {
        get AppleAuthenticationButton() {
            if (mockApple.missing) {
                throw new Error("Cannot find native module 'ExpoAppleAuthentication'");
            }
            const Button = mockApple.module.AppleAuthenticationButton;
            return (props) => React.createElement(
                TouchableOpacity,
                {onPress: props.onPress, testID: props.testID},
                React.createElement(Text, null, 'Continue with Apple')
            );
        },
        get signInAsync() {
            if (mockApple.missing) {
                throw new Error("Cannot find native module 'ExpoAppleAuthentication'");
            }
            return mockApple.module.signInAsync;
        },
        get isAvailableAsync() {
            return mockApple.module?.isAvailableAsync;
        },
        get AppleAuthenticationScope() {
            return mockApple.module?.AppleAuthenticationScope;
        },
        get AppleAuthenticationButtonType() {
            return mockApple.module?.AppleAuthenticationButtonType;
        },
        get AppleAuthenticationButtonStyle() {
            return mockApple.module?.AppleAuthenticationButtonStyle;
        },
    };
});

function makeApple(signInResult) {
    return {
        signInAsync: typeof signInResult === 'function'
            ? jest.fn(signInResult)
            : jest.fn().mockResolvedValue(signInResult),
        isAvailableAsync: jest.fn().mockResolvedValue(true),
        AppleAuthenticationScope: {FULL_NAME: 0, EMAIL: 1},
        AppleAuthenticationButtonType: {CONTINUE: 0},
        AppleAuthenticationButtonStyle: {BLACK: 0},
        AppleAuthenticationButton: true,
    };
}

const success = {
    identityToken: 'apple-identity-token',
    fullName: {givenName: 'Hayato', familyName: 'H'},
    email: 'hayato@privaterelay.appleid.com',
};

function setup({environment = 'bare', apple = makeApple(success), os = 'ios'} = {}) {
    mockConfig.environment = environment;
    mockApple.missing = apple === 'missing';
    mockApple.module = apple === 'missing' ? null : apple;
    Platform.OS = os;
    resetAppleSignInForTests();
    return apple;
}

function renderButton(network = {}) {
    return render(
        <NetworkContext.Provider value={network}>
            <AppleSignInButton />
        </NetworkContext.Provider>
    );
}

async function press(screen) {
    await act(async () => {
        fireEvent.press(screen.getByTestId('apple-sign-in-button'));
    });
}

describe('<AppleSignInButton />', () => {
    const originalOS = Platform.OS;
    let alertSpy;

    beforeEach(() => {
        alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        Platform.OS = originalOS;
        jest.restoreAllMocks();
    });

    it('hides itself on Android', async () => {
        setup({os: 'android'});
        const screen = renderButton();
        await act(async () => {});
        expect(screen.queryByTestId('apple-sign-in-button')).toBeNull();
    });

    it('hides itself in Expo Go', async () => {
        const apple = setup({environment: 'storeClient'});
        const screen = renderButton();
        await act(async () => {});
        expect(screen.queryByTestId('apple-sign-in-button')).toBeNull();
        expect(apple.isAvailableAsync).not.toHaveBeenCalled();
    });

    it('hides itself when the native module is missing', async () => {
        setup({apple: 'missing'});
        const screen = renderButton();
        await act(async () => {});
        expect(screen.queryByTestId('apple-sign-in-button')).toBeNull();
    });

    it('shows Continue with Apple on iOS and logs in with the identity token and name', async () => {
        const apple = setup();
        const appleSignIn = jest.fn().mockResolvedValue(true);
        const screen = renderButton({appleSignIn});

        await waitFor(() => expect(screen.getByText('Continue with Apple')).toBeTruthy());
        await press(screen);

        expect(apple.signInAsync).toHaveBeenCalledWith({
            requestedScopes: [
                apple.AppleAuthenticationScope.FULL_NAME,
                apple.AppleAuthenticationScope.EMAIL,
            ],
        });
        expect(appleSignIn).toHaveBeenCalledWith('apple-identity-token', 'Hayato', 'H');
        expect(alertSpy).not.toHaveBeenCalled();
    });

    it('does nothing when the user cancels', async () => {
        const apple = setup();
        apple.signInAsync.mockRejectedValue({code: 'ERR_REQUEST_CANCELED'});
        const appleSignIn = jest.fn();
        const screen = renderButton({appleSignIn});

        await waitFor(() => screen.getByTestId('apple-sign-in-button'));
        await press(screen);

        expect(appleSignIn).not.toHaveBeenCalled();
        expect(alertSpy).not.toHaveBeenCalled();
    });

    it('alerts when Apple does not return a token', async () => {
        setup({apple: makeApple({identityToken: null})});
        const screen = renderButton({appleSignIn: jest.fn()});

        await waitFor(() => screen.getByTestId('apple-sign-in-button'));
        await press(screen);

        expect(alertSpy).toHaveBeenCalledWith(
            'Apple sign-in',
            expect.stringContaining('did not return'),
            expect.any(Array)
        );
    });
});

describe('Log In screen with the Apple button', () => {
    const LogIn = require('../screens/onboarding/AuthScreens').LogIn;
    const navigation = {navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true};
    const originalOS = Platform.OS;

    beforeEach(() => {
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        Platform.OS = originalOS;
        jest.restoreAllMocks();
    });

    function renderLogIn() {
        return render(
            <NetworkContext.Provider value={{signIn: jest.fn(), appleSignIn: jest.fn()}}>
                <LogIn navigation={navigation} route={{params: {}}} />
            </NetworkContext.Provider>
        );
    }

    it('shows the Apple button at the end of the login form on iOS', async () => {
        setup();
        const screen = renderLogIn();
        expect(screen.getByText('Log in')).toBeTruthy();
        expect(screen.getByText('Forgot password?')).toBeTruthy();
        await waitFor(() => expect(screen.getByText('Continue with Apple')).toBeTruthy());
    });

    it('does not show the Apple button on Android', async () => {
        setup({os: 'android'});
        const screen = renderLogIn();
        await act(async () => {});
        expect(screen.getByText('Log in')).toBeTruthy();
        expect(screen.queryByText('Continue with Apple')).toBeNull();
    });
});
