import React from 'react';
import {Alert, Platform} from 'react-native';
import {render, fireEvent, act} from '@testing-library/react-native';
import {NetworkContext} from '../contexts/Networking';
import GoogleSignInButton, {

    isGoogleSignInAvailable,
    resetGoogleSignInForTests,
} from '../components/GoogleSignInButton';

// LogIn's password eye icon (Ionicons) loads fonts, which needs the native font module.
jest.mock('expo-font', () => ({
  useFonts: () => [true],
  isLoaded: jest.fn(() => true),
  loadAsync: jest.fn(() => Promise.resolve()),
}));

// Each test sets these, then the button re-checks availability.
const mockConfig = {clientId: 'test-client-id', iosClientId: 'test-ios-client-id', environment: 'bare'};
const mockGoogle = {missing: false, module: null};

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('expo-constants', () => {
    const actual = jest.requireActual('expo-constants');
    const constants = new Proxy(actual.default || {}, {
        get(target, prop) {
            if (prop === 'expoConfig') {
                const extra = {};
                if (mockConfig.clientId) extra.googleWebClientId = mockConfig.clientId;
                if (mockConfig.iosClientId) extra.googleIosClientId = mockConfig.iosClientId;
                return {extra};
            }
            if (prop === 'executionEnvironment') return mockConfig.environment;
            return target[prop];
        },
    });
    return {...actual, __esModule: true, default: constants};
});

jest.mock('@react-native-google-signin/google-signin', () => ({
    get GoogleSignin() {
        if (mockGoogle.missing) {
            throw new Error("TurboModuleRegistry: 'RNGoogleSignin' could not be found");
        }
        return mockGoogle.module.GoogleSignin;
    },
    get statusCodes() {
        return mockGoogle.module?.statusCodes;
    },
}));

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

function makeGoogle(signInResult) {
    return {
        GoogleSignin: {
            configure: jest.fn(),
            hasPlayServices: jest.fn().mockResolvedValue(true),
            signOut: jest.fn().mockResolvedValue(null),
            signIn: typeof signInResult === 'function'
                ? jest.fn(signInResult)
                : jest.fn().mockResolvedValue(signInResult),
        },
        statusCodes: {
            SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
            IN_PROGRESS: 'IN_PROGRESS',
            PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
        },
    };
}

const success = {
    type: 'success',
    data: {idToken: 'google-id-token', user: {email: 'person@gmail.com'}},
};

function setup({clientId = 'test-client-id', iosClientId = 'test-ios-client-id', environment = 'bare', google = makeGoogle(success)} = {}) {
    mockConfig.clientId = clientId;
    mockConfig.iosClientId = iosClientId;
    mockConfig.environment = environment;
    mockGoogle.missing = google === 'missing';
    mockGoogle.module = google === 'missing' ? null : google;
    resetGoogleSignInForTests();
    return google;
}

function renderButton(network = {}, props = {}) {
    return render(
        <NetworkContext.Provider value={network}>
            <GoogleSignInButton {...props} />
        </NetworkContext.Provider>
    );
}

async function press(screen) {
    await act(async () => {
        fireEvent.press(screen.getByTestId('google-sign-in-button'));
    });
}

describe('<GoogleSignInButton />', () => {
    let alertSpy;

    beforeEach(() => {
        alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('hides itself instead of crashing', () => {
        it('when the native Google module is missing (Expo Go / old build)', () => {
            setup({google: 'missing'});
            const screen = renderButton({}, {showDivider: true});
            expect(screen.queryByTestId('google-sign-in-button')).toBeNull();
            expect(screen.queryByText('or')).toBeNull();
            expect(isGoogleSignInAvailable()).toBe(false);
        });

        it('when running in Expo Go, without touching the library', () => {
            const google = setup({environment: 'storeClient'});
            const screen = renderButton();
            expect(screen.queryByTestId('google-sign-in-button')).toBeNull();
            expect(google.GoogleSignin.configure).not.toHaveBeenCalled();
        });

        it('on iOS when no iOS client ID is configured, without calling configure()', () => {
            const originalOS = Platform.OS;
            Platform.OS = 'ios';
            try {
                const google = setup({iosClientId: ''});
                const screen = renderButton();
                expect(screen.queryByTestId('google-sign-in-button')).toBeNull();
                expect(google.GoogleSignin.configure).not.toHaveBeenCalled();
            } finally {
                Platform.OS = originalOS;
            }
        });

        it('when no web client ID is configured', () => {
            setup({clientId: ''});
            const screen = renderButton();
            expect(screen.queryByTestId('google-sign-in-button')).toBeNull();
        });
    });

    it('shows the button (and optional "or" divider) when Google is available', () => {
        const google = setup();
        const screen = renderButton({}, {showDivider: true});
        expect(screen.getByText('Continue with Google')).toBeTruthy();
        expect(screen.getByText('or')).toBeTruthy();
        expect(isGoogleSignInAvailable()).toBe(true);
        const expected = Platform.OS === 'ios'
            ? {webClientId: 'test-client-id', iosClientId: 'test-ios-client-id'}
            : {webClientId: 'test-client-id'};
        expect(google.GoogleSignin.configure).toHaveBeenCalledWith(expected);
    });

    it('logs in through the backend with the Google ID token', async () => {
        const google = setup();
        const network = {googleSignIn: jest.fn().mockResolvedValue(true)};
        const screen = renderButton(network);

        await press(screen);

        // Clears the previous Google account first, so the account picker always shows.
        expect(google.GoogleSignin.signOut).toHaveBeenCalledTimes(1);
        expect(google.GoogleSignin.signIn).toHaveBeenCalled();
        expect(network.googleSignIn).toHaveBeenCalledWith('google-id-token');
        expect(alertSpy).not.toHaveBeenCalled();
    });

    it('signs out of Google again if the backend refuses the login', async () => {
        const google = setup();
        const network = {googleSignIn: jest.fn().mockResolvedValue(false)};
        const screen = renderButton(network);

        await press(screen);

        expect(network.googleSignIn).toHaveBeenCalledWith('google-id-token');
        // Once before opening the picker, once after the refusal.
        expect(google.GoogleSignin.signOut).toHaveBeenCalledTimes(2);
    });

    it('does nothing when the user closes the account picker', async () => {
        setup({google: makeGoogle({type: 'cancelled', data: null})});
        const network = {googleSignIn: jest.fn()};
        const screen = renderButton(network);

        await press(screen);

        expect(network.googleSignIn).not.toHaveBeenCalled();
        expect(alertSpy).not.toHaveBeenCalled();
    });

    it('treats a SIGN_IN_CANCELLED error as a cancel, not a failure', async () => {
        setup({google: makeGoogle(() => Promise.reject(Object.assign(new Error('cancelled'), {code: 'SIGN_IN_CANCELLED'})))});
        const network = {googleSignIn: jest.fn()};
        const screen = renderButton(network);

        await press(screen);

        expect(network.googleSignIn).not.toHaveBeenCalled();
        expect(alertSpy).not.toHaveBeenCalled();
    });

    it('shows a friendly alert instead of crashing when Google fails', async () => {
        setup({google: makeGoogle(() => Promise.reject(Object.assign(new Error('boom'), {code: 'DEVELOPER_ERROR'})))});
        const network = {googleSignIn: jest.fn()};
        const screen = renderButton(network);

        await press(screen);

        expect(network.googleSignIn).not.toHaveBeenCalled();
        expect(alertSpy).toHaveBeenCalledWith(
            'Google sign-in',
            expect.stringContaining('username and password'),
            expect.any(Array)
        );
        // The button is still there and usable afterwards.
        expect(screen.getByTestId('google-sign-in-button')).toBeTruthy();
    });

    it('alerts when Google returns no ID token', async () => {
        setup({google: makeGoogle({type: 'success', data: {idToken: null, user: {}}})});
        const network = {googleSignIn: jest.fn()};
        const screen = renderButton(network);

        await press(screen);

        expect(network.googleSignIn).not.toHaveBeenCalled();
        expect(alertSpy).toHaveBeenCalled();
    });

    it('explains when Google Play Services is unavailable', async () => {
        const google = setup();
        google.GoogleSignin.hasPlayServices.mockRejectedValue(
            Object.assign(new Error('no play services'), {code: 'PLAY_SERVICES_NOT_AVAILABLE'})
        );
        const screen = renderButton({googleSignIn: jest.fn()});

        await press(screen);

        expect(alertSpy).toHaveBeenCalledWith(
            'Google sign-in',
            expect.stringContaining('Google Play Services'),
            expect.any(Array)
        );
    });

    it('passes the token to a custom onIdToken handler when one is given', async () => {
        setup();
        const network = {googleSignIn: jest.fn()};
        const onIdToken = jest.fn().mockResolvedValue();
        const screen = renderButton(network, {onIdToken});

        await press(screen);

        expect(onIdToken).toHaveBeenCalledWith('google-id-token');
        expect(network.googleSignIn).not.toHaveBeenCalled();
    });
});

describe('Sign Up screen with the Google button', () => {
    // Imported here so the mocks above apply.
    const SignUp1 = require('../screens/onboarding/AuthScreens').CreateAccount;
    const navigation = {navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true};

    beforeEach(() => {
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    function renderSignUp() {
        return render(
            <NetworkContext.Provider value={{googleSignIn: jest.fn()}}>
                <SignUp1 navigation={navigation} />
            </NetworkContext.Provider>
        );
    }

    it('offers "Continue with Google" under the normal form when Google is available', () => {
        setup();
        const screen = renderSignUp();
        expect(screen.getByText('Continue')).toBeTruthy();
        expect(screen.getByText('or')).toBeTruthy();
        expect(screen.getByText('Continue with Google')).toBeTruthy();
    });

    it('shows only the normal sign-up form when Google is unavailable', () => {
        setup({google: 'missing'});
        const screen = renderSignUp();
        expect(screen.getByText('Continue')).toBeTruthy();
        expect(screen.queryByText('or')).toBeNull();
        expect(screen.queryByText('Continue with Google')).toBeNull();
    });
});

describe('Log In screen with the Google button', () => {
    const LogIn = require('../screens/onboarding/AuthScreens').LogIn;
    const navigation = {navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true};

    beforeEach(() => {
        jest.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    function renderLogIn() {
        return render(
            <NetworkContext.Provider value={{signIn: jest.fn(), googleSignIn: jest.fn()}}>
                <LogIn navigation={navigation} route={{params: {}}} />
            </NetworkContext.Provider>
        );
    }

    it('offers "Continue with Google" under Log in when Google is available', () => {
        setup();
        const screen = renderLogIn();
        expect(screen.getByText('Log in')).toBeTruthy();
        expect(screen.getByText('or')).toBeTruthy();
        expect(screen.getByText('Continue with Google')).toBeTruthy();
    });

    it('shows only the normal login form when Google is unavailable', () => {
        setup({google: 'missing'});
        const screen = renderLogIn();
        expect(screen.getByText('Log in')).toBeTruthy();
        expect(screen.queryByText('Continue with Google')).toBeNull();
        expect(screen.queryByText('or')).toBeNull();
    });
});
