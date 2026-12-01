import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {Alert, AppState} from "react-native";
import {
    getExpoPushTokenAsync,
    registerNotificationToken,
    unregisterNotificationToken,
    unregisterNotificationTokenWithRetry,
    isTransientPushError,
} from "./networkingHelpers/notifications";
import {syncStreakReminderTimezone} from "./networkingHelpers/streakReminders";
import * as Notifications from "expo-notifications";
import url from "./networkingHelpers/BackendURL";

// The following lines were added to ignore warnings when testing with Expo Go.
// I got them from this post:
// https://stackoverflow.com/questions/35309385/how-do-you-hide-the-warnings-in-react-native-ios-simulator
// LogBox.ignoreLogs(['Warning: ...']); // Ignore log notification by message
// LogBox.ignoreAllLogs();//Ignore all log notifications

export const NetworkContext = React.createContext({});

const PUSH_REGISTRATION_CLEANUP_WAIT_MS = 10000;
const DUPLICATE_EMAIL_MESSAGE = "An account is already registered with this email address.";

// How often the app checks for new buddy requests while it's open, so they show up within seconds
// even when push notifications aren't set up on the phone.
export const BUDDY_REQUEST_POLL_MS = 20000;

export class NetworkContextProvider extends React.Component {
    state = {
        token: null,
        isAuthenticated: false,
        isLoading: true,
        isAdmin: false,
        // showNotification: false,
        username: "",
        registerSuccess: "",
        journeys: [],
        allQuests: [],
        incompleteJourney: {
            description: "",
            id: null,
            media: null,
            name: "",
            quests: [],
        },
        streak: null,
        interests: null,
        coins: null,

        buddies: [],
        buddy_requests: [],

        userInfo: {
            firstname: "",
            lastname: "",
            age: -1,
            level: 0,
            monthlyXP: 0,
            lastMonthXP: 0,
            xpCarryover: 0,
            levelXpRequirement: 0,
            phoneNumber: -1,
            profile_picture: null,
            bio: "",
        },

        messageThread: [],
        chats: [],
        curr_chat_id: -1,
    };

    expoPushToken = null;
    pushRegistration = null;
    pushCleanup = null;
    pushSession = null;
    pushTokenListener = null;
    pushRetryTimer = null;
    pendingPushTokens = new Set();
    authVersion = 0;
    pushStorageKey = null;

    persistPushTokens = async () => {
        if (this.pushStorageKey) {
            await AsyncStorage.setItem(this.pushStorageKey, JSON.stringify([...this.pendingPushTokens]));
        }
    };

    stopPushTokenUpdates = () => {
        if (this.pushSession) {
            this.pushSession.active = false;
        }
        this.pushTokenListener?.remove();
        this.pushTokenListener = null;
        clearTimeout(this.pushRetryTimer);
        this.pushRetryTimer = null;
    };

    // Keep notification failures separate from authentication failures.
    registerPushToken = async (userToken, username = this.state.username) => {
        const version = this.authVersion;
        // A new login may finish while old logout cleanup is still running.
        // Order its push requests after cleanup so an old unregister cannot
        // deactivate a freshly registered token for the same account.
        if (this.pushCleanup) await this.pushCleanup;
        if (version !== this.authVersion || this.state.token !== userToken) return;
        this.stopPushTokenUpdates();
        const session = {userToken, username, active: true, initialized: false};
        this.pushSession = session;
        try {
            this.pushTokenListener = Notifications.addPushTokenListener(devicePushToken => {
                // The listener supplies a native token; Django expects an Expo token.
                session.devicePushToken = devicePushToken;
                void this.syncPushToken(session);
            });
        } catch (error) {
            console.warn('Push token listener unavailable:', error?.message ?? 'Unknown error');
        }
        await this.syncPushToken(session);
    };

    syncPushToken = (session, attempt = 0) => {
        if (!session.active) {
            return Promise.resolve();
        }
        clearTimeout(this.pushRetryTimer);
        this.pushRetryTimer = null;
        // Serialize refreshes so older requests cannot overwrite newer tokens.
        this.pushRegistration = Promise.resolve(this.pushRegistration).then(async () => {
            if (!session.active) {
                return;
            }
            try {
                if (!session.initialized) {
                    // Never share an anonymous journal between authenticated accounts.
                    const storageKey = typeof session.username === 'string' && session.username.trim()
                        ? `push-tokens:${encodeURIComponent(session.username)}` : null;
                    const saved = storageKey
                        ? await AsyncStorage.getItem(storageKey) : null;
                    // A timed-out cleanup may already have released a newer session.
                    if (session !== this.pushSession) return;
                    this.pushStorageKey = storageKey;
                    this.pendingPushTokens = new Set(saved ? JSON.parse(saved) : []);
                    session.initialized = true;
                }
                if (!session.active) return;
                const token = await getExpoPushTokenAsync(session.devicePushToken);
                if (!session.active) {
                    return;
                }
                this.expoPushToken = token || null;
                if (token) {
                    // Persist before the request: a lost response may still have saved the token.
                    this.pendingPushTokens.add(token);
                    await this.persistPushTokens();
                    if (!session.active) return;
                    await registerNotificationToken(token, session.userToken);
                }
                if (!session.active) {
                    return;
                }
                for (const previousToken of this.pendingPushTokens) {
                    if (previousToken !== token) {
                        await unregisterNotificationToken(previousToken, session.userToken);
                        if (!session.active || session !== this.pushSession) return;
                        this.pendingPushTokens.delete(previousToken);
                        await this.persistPushTokens();
                    }
                }
            } catch (error) {
                console.warn('Push token synchronization failed:', error?.message ?? 'Unknown error');
                const transient = isTransientPushError(error);
                const retryDelays = [2000, 5000];
                if (session.active && transient && attempt < retryDelays.length) {
                    this.pushRetryTimer = setTimeout(() => {
                        this.pushRetryTimer = null;
                        void this.syncPushToken(session, attempt + 1);
                    }, retryDelays[attempt]);
                }
            }
        });
        return this.pushRegistration;
    };

    //Phone number
    setUserNumber = async (inputNumber) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                user: this.state.user,
                phone_number: inputNumber,
            }),
        };
        console.log(this.state.username);
        console.log(inputNumber);
        try {
            let fetchResponse = await fetch(url + "/api/auth/set-phone-number/", data);

            //Debugging purposes:
            // let rawResponseText = await fetchResponse.text();
            // console.log('Raw response text:', rawResponseText);

            let respJson = await fetchResponse.json();
            if (fetchResponse.status !== 200) {
                this.phoneFailAlert(respJson.error);
            } else {
                console.log("connected phone number properly");
            }
        } catch (e) {
            console.log("failed to connect phone number");
            console.log(e);
        }
    };


    numberIsConnected = async (inputNumber) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                phone_number: inputNumber,
            }),
        };
        try {
            let fetchResponse = await fetch(url + "/api/auth/get-user-with-phone-number/", data);
            let respJson = await fetchResponse.json();

            if (fetchResponse.status !== 200) {
                return {linked: false, username: ""};
            } else {
                const username = respJson.response;
                return {linked: true, username};
            }
        } catch (e) {
            console.log("failed to find a user with such a phone number");
            console.log(e);
        }
    };

    // Check whether an email can be used before starting account creation.
    checkEmailAvailability = async (email) => {
        try {
            const response = await fetch(`${url}/api/auth/check-email/?email=${encodeURIComponent(email.trim())}`);
            const body = await response.text();
            let result;
            try {
                result = JSON.parse(body);
            } catch {
                return {ok: false, available: null, message: "Email availability checking is temporarily unavailable."};
            }
            if (!response.ok || typeof result?.available !== "boolean") {
                return {ok: false, available: null, message: "Email availability checking is temporarily unavailable."};
            }
            return {ok: true, available: result.available, message: result.response};
        } catch (e) {
            console.log("checkEmailAvailability fails");
            console.log(e);
            return {ok: false, available: null, message: "Email availability checking is temporarily unavailable."};
        }
    };

    // Send a new user registration to the server.
    signUp = async (username, password, email, firstName, lastName, age, sex, phone_number, {quiet = false} = {}) => {
        // Returns {ok, message, field}. With quiet, the result is not shown as an alert.
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: null,
            },
            body: JSON.stringify({
                firstname: firstName,
                lastname: lastName,
                username: username,
                email: email,
                password: password,
                age: age,
                sex: sex,
                ...(phone_number && phone_number !== "" && {phone_number: phone_number}),
            }),
        };

        console.log("PHONE NUMBER: " + phone_number);

        //Changed register function on the backend will accommodate for the phone number
        try {
            let fetchResponse = await fetch(url + "/api/auth/register/", data);
            let respJson = await fetchResponse.json();
            console.log("fetchResponse.ok value:");
            console.log(fetchResponse.ok)

            if (!fetchResponse.ok) {
                if (!quiet) this.registerFailAlert(respJson);
                console.log(respJson);
                this.setState({
                    registerSuccess: "f",
                });
                return {
                    ok: false,
                    message: respJson?.response || "Something went wrong. Try again.",
                    field: respJson?.field || (respJson?.response === DUPLICATE_EMAIL_MESSAGE ? "email" : undefined),
                };
            } else {
                if (!quiet) this.registerSuccessAlert();
                console.log("The user was registered, not activated yet.");
                this.setState({
                    registerSuccess: "t",
                });
                return {ok: true};
            }
        } catch (e) {
            console.log("signUp fails");
            console.log(e);
            return {ok: false, message: "Couldn't reach Thrive. Check your connection and try again."};
        }
    };

    // Send a username or email and password to the server, then load the signed-in account.
    signIn = async (login, password, {quiet = false} = {}) => {
        // Returns "ok", "inactive", "wrong" or "network". With quiet, errors are not shown as alerts.
        const version = ++this.authVersion;
        const identifier = login.trim();
        // Check that the user has activated their account before trying to sign in
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: null,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/is_active/?identifier=" + encodeURIComponent(identifier),
                data
            );
            let respJson = await fetchResponse.json();
            if (respJson.active === false) {
                if (!quiet) this.notActivatedAlert();
                return "inactive";
            } else if (respJson.active === "Unsuccessful" || respJson.active !== true) {
                if (!quiet) this.WrongPasswordAlert();
                return "wrong";
            }
        } catch (e) {
            console.log("Activation check failed");
            console.log(e);
            if (!quiet) this.displayNoConnectionAlert(e);
            return "network";
        }
        const data2 = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: null,
            },
            body: JSON.stringify({
                identifier,
                password: password,
            }),
        };
        try {
            let fetchResponse = await fetch(url + "/api/auth/login/", data2);
            let respJson = await fetchResponse.json();

            if (version !== this.authVersion) return "ok";
            if (fetchResponse.ok && respJson.token && respJson.username) {
                console.log("Authenticated!");
                const token = respJson.token;
                const username = respJson.username;
                this.setState({
                    token: token,
                    isAuthenticated: true,
                    username,
                }, () => {
                    // Push setup runs independently once React commits the login.
                    if (version === this.authVersion) {
                        void this.registerPushToken(token, username);
                        void syncStreakReminderTimezone(token);
                    }
                });
                await this.setToken(token);
                await AsyncStorage.setItem("username", username);
                if (version !== this.authVersion) return "ok";
                await this.checkIfAdmin();
                await this.getUserMeta(token);
                return "ok";
            } else {
                console.log("Authentication Failed!");
                if (!quiet) this.WrongPasswordAlert();
                return "wrong";
                // await this.fetchBuddy();
                // await this.fetchBuddyRequest();
            }
        } catch (e) {
            console.log("signIn failed");
            console.log(e);
            if (!quiet) this.displayNoConnectionAlert(e);
            return "network";
        }
    };

    // Sign in with a Google ID token (see components/GoogleSignInButton.js).
    // Kept separate from signIn() so password login is untouched. Returns true on
    // success; on any failure it shows an alert and returns false, never throws.
    googleSignIn = async (idToken) => {
        const version = ++this.authVersion;
        let respJson;
        try {
            const fetchResponse = await fetch(url + "/api/auth/social-login/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: null,
                },
                body: JSON.stringify({provider: "google", id_token: idToken}),
            });
            respJson = await fetchResponse.json();
            if (!fetchResponse.ok || !respJson.token || !respJson.username) {
                Alert.alert(
                    "Google sign-in",
                    respJson?.response || "Google sign-in failed. Please use your username and password.",
                    [{text: "Close", style: "cancel"}]
                );
                return false;
            }
        } catch (e) {
            console.log("googleSignIn failed");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return false;
        }

        if (version !== this.authVersion) return false;
        const {token, username} = respJson;
        this.setState({
            token: token,
            isAuthenticated: true,
            username: username,
        }, () => {
            if (version === this.authVersion) {
                void this.registerPushToken(token, username);
                void syncStreakReminderTimezone(token);
            }
        });
        await this.setToken(token);
        await AsyncStorage.setItem("username", username);
        if (version !== this.authVersion) return true;
        await this.checkIfAdmin();
        await this.getUserMeta(token);
        return true;
    };

    // Sign in with an Apple identity token (see components/AppleSignInButton.js).
    // Same session result as googleSignIn. Apple's name is only sent the first time.
    appleSignIn = async (identityToken, firstName, lastName) => {
        const version = ++this.authVersion;
        let respJson;
        try {
            const fetchResponse = await fetch(url + "/api/auth/apple/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: null,
                },
                body: JSON.stringify({
                    identity_token: identityToken,
                    first_name: firstName || "",
                    last_name: lastName || "",
                }),
            });
            respJson = await fetchResponse.json();
            if (!fetchResponse.ok || !respJson.token || !respJson.username) {
                Alert.alert(
                    "Apple sign-in",
                    respJson?.response || "Apple sign-in failed. Please use your username and password.",
                    [{text: "Close", style: "cancel"}]
                );
                return false;
            }
        } catch (e) {
            console.log("appleSignIn failed");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return false;
        }

        if (version !== this.authVersion) return false;
        const {token, username} = respJson;
        this.setState({
            token: token,
            isAuthenticated: true,
            username: username,
        }, () => {
            if (version === this.authVersion) {
                void this.registerPushToken(token, username);
                void syncStreakReminderTimezone(token);
            }
        });
        await this.setToken(token);
        await AsyncStorage.setItem("username", username);
        if (version !== this.authVersion) return true;
        await this.checkIfAdmin();
        await this.getUserMeta(token);
        return true;
    };

    // SignOut
    signOut = async () => {
        const version = ++this.authVersion;
        const userToken = this.state.token;
        const registration = this.pushRegistration;
        const previousCleanup = this.pushCleanup;
        this.stopPushTokenUpdates();
        // Local logout must not wait for notification network requests or retries.
        this.setState({
            token: null,
            isAuthenticated: false,
            isAdmin: false,
            username: "",
            buddies: [],
            buddy_requests: [],
            streak: null,
        });
        this.pushCleanup = (async () => {
            await previousCleanup;
            await this.cleanupPushTokens(userToken, registration, version);
        })();
        await this.removeToken();
    };

    cleanupPushTokens = async (userToken, registration, version) => {
        let cleanupFailed = false;
        try {
            // Usually registration settles first. A permission dialog can stay open
            // indefinitely, so bound this dependency without timing out the dialog.
            // The stopped session/identity guards discard any eventual late result.
            let waitTimer;
            try {
                await Promise.race([
                    Promise.resolve(registration),
                    new Promise(resolve => {
                        waitTimer = setTimeout(resolve, PUSH_REGISTRATION_CLEANUP_WAIT_MS);
                    }),
                ]);
            } finally {
                clearTimeout(waitTimer);
            }
            // An empty in-memory set is not proof of cleanup if the saved
            // journal could not be loaded. Leave it intact for the next login.
            if (userToken && !this.pushSession?.initialized) {
                cleanupFailed = true;
            }
            if (userToken) {
                for (const token of this.pendingPushTokens) {
                    try {
                        await unregisterNotificationTokenWithRetry(token, userToken);
                        this.pendingPushTokens.delete(token);
                    } catch (error) {
                        cleanupFailed = true;
                        console.warn('Push token unregistration failed:', error?.message ?? 'Unknown error');
                    }
                }
            }
        } catch (error) {
            cleanupFailed = true;
            console.warn('Push token unregistration failed:', error?.message ?? 'Unknown error');
        } finally {
            try {
                if (this.pushSession?.initialized) {
                    await this.persistPushTokens();
                }
            } catch (error) {
                cleanupFailed = true;
                console.warn('Could not save push token cleanup:', error?.message ?? 'Unknown error');
            }
            this.expoPushToken = null;
            this.pendingPushTokens.clear();
            this.pushSession = null;
            this.pushRegistration = null;
            this.pushStorageKey = null;
            // Do not show an old session's warning after a new login or unmount.
            if (cleanupFailed && version === this.authVersion) {
                Alert.alert('Signed out', 'Notification cleanup could not finish. This device may still receive notifications until you sign in to this account again with a working connection.');
            }
        }
    };

    //Send forgot password email to the user
    ForgotPassword = async (email, {quiet = false} = {}) => {
        // Returns true if the reset email was sent. With quiet, the result is not shown as an alert.
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: null,
            },
            body: JSON.stringify({
                email: email,
            }),
        };
        try {
            let fetchResponse = await fetch(url + "/api/auth/reset_password/", data);
            let respJson = await fetchResponse.json();
            if (respJson.response === "Unsuccessful") {
                if (!quiet) this.forgotFailAlert();
                this.setState({
                    registerSuccess: "f",
                });
                return false;
            } else {
                if (!quiet) this.forgotSuccessAlert();
                console.log("Forgot password request successfully recorded.");
                this.setState({
                    registerSuccess: "t",
                });
                return true;
            }
        } catch (e) {
            console.log("ForgotPassword fails");
            console.log(e);
            return false;
        }
    };

    deleteUser = async () => {
        const data = {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            console.log("1");
            let fetchResponse = await fetch(url + "/api/auth/delete_user/", data);
            console.log("2");
            console.log(fetchResponse);

            let respJson = await fetchResponse.json();
            console.log("3");

            if (respJson.response === "User deleted successfully.") {
                console.log("User deleted successfully.");
                try {
                    await this.signOut();
                } catch (e) {
                    console.log(e);
                }
            } else {
                console.log("Forgot password request successfully recorded.");
                this.setState({
                    registerSuccess: "t",
                });
            }
        } catch (e) {
            console.log("delete fails");
            console.log(e);
        }
    };

    controller = new AbortController();

    componentDidMount() {
        this.buddyRequestTimer = setInterval(this.pollBuddyRequests, BUDDY_REQUEST_POLL_MS);
        this.appStateSubscription = AppState.addEventListener?.("change", (next) => {
            if (next === "active") this.pollBuddyRequests();
        });
        // A buddy request push already told the user, so just refresh the list without a second banner.
        this.buddyPushSubscription = Notifications.addNotificationReceivedListener?.((notification) => {
            if (notification?.request?.content?.data?.type === "buddy_request") {
                void this.fetchBuddyRequest({notify: false});
            }
        });
    }

    componentWillUnmount() {
        ++this.authVersion;
        this.stopPushTokenUpdates();
        this.controller.abort();
        clearInterval(this.buddyRequestTimer);
        this.appStateSubscription?.remove?.();
        this.buddyPushSubscription?.remove?.();
    }

    pollBuddyRequests = () => {
        if (!this.state.token || !this.state.username) return;
        // Not while the app is in the background ("unknown" right at launch counts as open).
        const appState = AppState.currentState;
        if (typeof appState === "string" && appState !== "active" && appState !== "unknown") return;
        void this.fetchBuddyRequest();
    };

    // Load token
    loadToken = async () => {
        const version = ++this.authVersion;
        await AsyncStorage.getItem("token").then(async (value) => {
            if (version !== this.authVersion) return;
            if (value == null) {
                this.setState({
                    token: null,
                    isAuthenticated: false,
                    isLoading: false,
                });
            } else {
                const isValid = await this.isValidToken(value);
                if (version !== this.authVersion) return;
                if (isValid) {
                    const username = await AsyncStorage.getItem('username') || '';
                    if (version !== this.authVersion) return;
                    this.setState({
                        token: value,
                        username,
                        isAuthenticated: true,
                        isLoading: false,
                    }, () => {
                        // React may batch this update. Start only after the token commits,
                        // and do not revive registration if logout/unmount won the race.
                        if (version === this.authVersion) {
                            void this.registerPushToken(value, username);
                            void syncStreakReminderTimezone(value);
                        }
                    });
                    if (version !== this.authVersion) return;
                    await this.getUserMeta(value);
                } else {
                    await this.removeToken();
                    this.setState({
                        token: null,
                        isAuthenticated: false,
                        isLoading: false,
                    });
                }
            }
        });
        if (version !== this.authVersion) return;
        await this.checkIfAdmin();

        AsyncStorage.getItem("username").then((value) => {
            if (version !== this.authVersion) return;
            this.setState({username: value});
        });
    };

    // Set token
    setToken = async (token) => {
        await AsyncStorage.setItem("token", token);
    };

    // Remove token from the storage
    removeToken = async () => {
        await AsyncStorage.removeItem("token");
    };

    // Check if a token is valid
    isValidToken = async (token) => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + token,
            },
        };
        try {
            let response = await fetch(url + "/api/auth/is_valid_token/", data);
            return response.status !== 401;

        } catch (e) {
            return true;
        }
    };

    // Check if the user is an Admin
    checkIfAdmin = async () => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let response = await fetch(url + "/api/auth/is_admin/", data);
            let respJson = await response.json();
            if (respJson.status) {
                this.setState({
                    isAdmin: true,
                });
                return true;
            }
            return false;
        } catch (e) {
            console.log("checkIfAdmin fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return false;
        }
    };

    getUserMeta = async (authToken) => {
        const token = authToken ?? this.state.token;
        if (!token) {
            return null;
        }
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + token,
            },
        };
        try {
            let response = await fetch(url + "/api/auth/get_user_meta/", data);
            let respJson = await response.json();
            this.setState({
                userInfo: {
                    firstname: respJson.firstname,
                    lastname: respJson.lastname,
                    age: respJson.age,
                    level: respJson.level,
                    monthlyXP: respJson.monthly_xp,
                    lastMonthXP: respJson.last_month_xp,
                    xpCarryover: respJson.xp_carryover,
                    levelXpRequirement: respJson.level_xp_requirement,
                    phoneNumber: respJson.phone_number,
                    profile_picture: respJson.profile_picture,
                    bio: respJson.bio || "", // the || "" is because the bio is optional
                    pronouns: respJson.pronouns || [], // empty list for empty pronouns since optional
                    profile_visibility: respJson.profile_visibility || "public", // public, buddies or only_me
                },
            });
            return respJson;
        } catch (e) {
            console.log("getUserMeta fails ");
            console.log(e);
            this.displayNoConnectionAlert(e);
        }
    };

    // Get the logged-in user's email
    getUserEmail = async () => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let response = await fetch(url + "/api/auth/get-user-email/", data);
            let email = await response.json();
            return email.email;
        } catch (e) {
            console.log("getUserEmail fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
        }
    };

    // Get journeys from the server
    getFeaturedJourneys = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/journeys/", data);
            let respJson = await fetchResponse.json();
            //console.log(respJson)
            this.setState({
                journeys: respJson,
            });
        } catch (e) {
            console.log("getFeaturedJourneys fails");
            console.log(e);
            this.displayGetJourneyAlert();
        }
    };

    // Get the current streak for the given user
    getStreak = async (stats) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/progress/get-streak", data);
            let respJson = await fetchResponse.json();
            // Early return when updating network context state is
            // not required e.g., when fetching statistics
            if (stats) {
                return respJson;
            }
            this.setState({
                streak: respJson,
            });
        } catch (e) {
            console.log("getStreak failed");
            console.log(e);
        }
    };

    // Get locked quests from the server
    getLockedQuests = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/journeys/locked-quests", data);
            return await fetchResponse.json();
        } catch (e) {
            console.log("getLockedQuests fails");
            console.log(e);
            this.displayGetJourneyAlert();
        }
    };

    unlockQuest = async (questId) => {
        const data = {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({quest: questId}),
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/journeys/unlock-quest", data
            );


            if (!fetchResponse.ok) {
                const text = await fetchResponse.text();
                console.error("Unlock quest failed with status:", fetchResponse.status);
                console.error("Body:", text);
                if (JSON.parse(text).response === "not enough coins") {
                    this.displayNoConnectionAlert("You do not have enough coins so unlock this quest. Earn more coins by completing quests and come back later!"); // optional
                } else {
                    this.displayNoConnectionAlert(text); // optional
                }
                return null;
            }

            const result = await fetchResponse.json();
            await this.getFeaturedQuests(true);
            await this.getCoins();
            return result;
        } catch (e) {
            console.log("unlockQuest fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    // Get the current number of coins that the user has
    getCoins = async (stats) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/auth/coins", data);
            let respJson = await fetchResponse.json();
            // Early return when updating network context state is
            // not required e.g., when fetching statistics
            // if (stats) {
            // return respJson;
            // }
            console.log("Fetched coins JSON:", respJson);

            this.setState({
                coins: respJson.coins,
            });
            return respJson.coins;
        } catch (e) {
            console.log("getCoins failed");
            console.log(e);
        }
    };

    // Get the information of the incomplete journey
    getIncompleteJourney = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/progress/incompleteJourney/",
                data
            );
            if (fetchResponse == null) {
                return null;
            }
            // this.setState({
            //   incompleteJourney: {
            //     description: respJson.description,
            //     id: respJson.id,
            //     media: respJson.media,
            //     name: respJson.name,
            //     quests: respJson.quests
            //   }
            // });
            return await fetchResponse.json();
        } catch (e) {
            console.log("getIncompleteJourney fails");
            console.log(e);
            this.displayNoDailyQuestAlert();
            return null;
        }
    };

    // Get info of a particular journey with the given id
    getJourneyInfo = async (journeyId) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/journeys/" + journeyId + "/",
                data
            );
            // let Response = await fetch(
            //    url + "api/journeys/" + journeyId + "/quests/", data);

            // const Json = await Response.json();
            // respJson.quests = Json;
            return await fetchResponse.json();
        } catch (e) {
            console.log("getJourneyInfo fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    // Get progress of a particular journey with a given id
    // {quiet: true} skips the "no connection" alert, for callers loading several journeys at once.
    getJourneyProgress = async (journeyId, {quiet = false} = {}) => {
        if (!journeyId) {
            return [];
        }
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/progress/getJourneyProgressNew/" + journeyId + "/",
                data
            );
            if (!fetchResponse.ok) {
                console.log("HTTP error!", fetchResponse.status);
                if (!quiet) this.displayNoConnectionAlert();
                return [];
            }
            const respJson = await fetchResponse.json();
            return respJson.data || [];
        } catch (e) {
            console.log("getJourneyProgress fails");
            console.log(e);
            if (!quiet) this.displayNoConnectionAlert(e);
            return [];
        }
    };

    activateJourney = async (journeyId) => {
        const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/active_journeys/" + journeyId + "/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("activateJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    startJourneyProgress = async (journeyId) => {
        const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/progress/startJourney/" + journeyId + "/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("startJourneyProgress fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    // Drop a journey based on the given jid
    dropJourney = async (journeyId) => {
        const data = {
            method: "DELETE",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/progress/dropJourney/" + journeyId + "/",
                data
            );
            let response = await fetch(
                url + "/api/auth/active_journeys/" + journeyId + "/",
                data
            );
            const respJson = await fetchResponse.json();
            const respJ = await response.json();
            if (respJson.success === "Success" && respJ.response === "Success") {
                return respJson;
            } else {
                return null;
            }
        } catch (e) {
            console.log("dropJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    finishJourney = async (journeyId) => {
        const data = {
            method: "DELETE",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let response = await fetch(
                url + "/api/auth/active_journeys/" + journeyId + "/",
                data
            );
            const respJ = await response.json();
            if (respJ.response === "Success") {
                return respJ;
            } else {
                return null;
            }
        } catch (e) {
            console.log("finishJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    getActiveJourneys = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/get_active_journeys/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("getActiveJourneys fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    activateQuest = async (questId) => {
        const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/active_quests/" + questId + "/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("activateQuest fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    getActiveQuests = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/get_active_quests/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("getActiveQuests fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    // Set a particular quest to be complete with a given id
    completeQuest = async (
        journeyId,
        questId,
        answer,
        feelingRating,
        questRating,
        surveyAnswer,
        numericField
    ) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                jid: journeyId,
                answer: answer,
                feeling_rating: feelingRating,
                quest_rating: questRating,
                survey_answer: surveyAnswer,
                numeric_field: numericField,
            }),
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/progress/completeQuest/" + questId + "/",
                data
            );
            const respJson = await fetchResponse.json();
            if (!fetchResponse.ok || respJson?.Success !== "Success") return null;
            if (journeyId === "FeaturedQuests") {
                return respJson;
            }
            // This check also retires the completed journey's progress. Preserve
            // its result here; checking again on the XP screen loses the event.
            const completion = await this.checkCompleteJourney(journeyId);
            return {...respJson, journeyCompleted: completion?.response === "true"};
        } catch (e) {
            console.log("completeJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    // Set a particular quest to be complete with a given id
    completeSubmittedQuest = async (
        questId,
        answer,
        feelingRating,
        questRating,
        surveyAnswer,
        numericField
    ) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                answer: answer,
                feeling_rating: feelingRating,
                quest_rating: questRating,
                survey_answer: surveyAnswer,
                numeric_field: numericField,
            }),
        };
        try {
            console.log("i am here");
            let fetchResponse = await fetch(
                url + "/api/progress/completeSubmittedQuest/" + questId + "/",
                data
            );
            await fetchResponse.json();
            return [];
        } catch (e) {
            console.log("completeJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    completeAIGeneratedUserQuest = async (
        questId,
        answer,
        feelingRating,
        questRating,
        surveyAnswer,
        numericField
    ) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                answer: answer,
                feeling_rating: feelingRating,
                quest_rating: questRating,
                survey_answer: surveyAnswer,
                numeric_field: numericField,
            }),
        };
        try {
            console.log("i am here");
            let fetchResponse = await fetch(
                url + "/api/progress/completeAIGeneratedUserQuest/" + questId + "/",
                data
            );
            await fetchResponse.json();
            return [];
        } catch (e) {
            console.log("completeAIGeneratedUserQuest fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    // submit a journey
    uploadJourney = async (
        journeyName,
        journeyDescription,
        media,
        quests,
        email,
        name,
        accessibleBy,
        isUserJourney
    ) => {
        const form = new FormData();
        form.append("name", journeyName);
        form.append("description", journeyDescription);
        form.append("submitted_quests", quests);
        form.append("email", email);
        form.append("user_name", name);
        form.append("accessibleBy", accessibleBy);
        form.append("isUserJourney", isUserJourney);
        if (media)
            form.append("media", {
                uri: media.uri,
                name: "image.jpg",
                type: "image/jpeg",
            });

        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                // Remove "Content-Type": "multipart/form-data" line
                Authorization: "Token " + this.state.token,
            },
            body: form,
        };

        console.log("FormData contents:");
        for (let [key, value] of form.entries()) {
            console.log(`${key}: ${value}`);
        }

        try {
            let fetchResponse = await fetch(
                url + "/api/journeys/submit-journeys/",
                data
            );
            const respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log("uploadJourney failed with status:", fetchResponse.status);
                this.displayInvalidInfoAlert();
                return [];
            }
            return respJson;
        } catch (e) {
            console.log("uploadJourney fails");
            console.log("Error message: ", e.message);
            this.displayInvalidInfoAlert();
            return [];
        }
    };

    // use to update an existing user journey (pretty similar in principle to the uploadJourney function)
    updateJourney = async (
        journeyId,
        journeyName,
        journeyDescription,
        media,
        quests,
        accessibleBy
    ) => {
        const form = new FormData();
        form.append("name", journeyName);
        form.append("description", journeyDescription);
        form.append("submitted_quests", quests);
        form.append("access", accessibleBy);
        if (media && !media.uri.startsWith("http")) {
            form.append("media", {
                uri: media.uri,
                name: "image.jpg",
                type: "image/jpeg",
            });
        }

        // changed from PUT to PATCH since we are changing an existing journey (not like uploadJourney)
        const data = {
            method: "PATCH",
            headers: {
                Accept: "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: form,
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/journeys/submit-journeys/" + journeyId + "/",
                data
            );
            const respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log("updateJourney failed:", fetchResponse.status);
                Alert.alert("Error", "updateJourney failed");
                return [];
            } else {
                Alert.alert("Success", "Journey updated");
            }
            return respJson;
        } catch (e) {
            console.log("updateJourney fails");
            console.log("Error message: ", e.message);
            Alert.alert("Error", "updateJourney failed");
            return [];
        }
    };

    checkCompleteJourney = async (jid) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/progress/checkCompleteJourney/" + jid + "/",
                data
            );
            if (!fetchResponse.ok) return null;
            return await fetchResponse.json();
        } catch (e) {
            console.log("checkCompleteJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    checkThirdJourney = async (jid) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/get_active_journeys/",
                data
            );
            const respJson = await fetchResponse.json();
            const respLis = [];
            for (let i = 0; i < respJson.length; i++) {
                respLis.push(respJson[i].id);
            }
            if (respLis.length >= 2 && !respLis.includes(jid)) {
                this.displayThirdJourneyAlert();
                return null;
            }
            return respJson;
        } catch (e) {
            console.log("checkThirdJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    // With {quiet: true} a failed request returns null without the "no connection" alert (for optional lookups).
    fetchQuestHistory = async ({quiet = false} = {}) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/questdata/getHistory/", data);
            const respJson = await fetchResponse.json();
            return respJson;
        } catch (e) {
            console.log("fetchQuestHistory fails");
            console.log(e);
            if (!quiet) this.displayNoConnectionAlert(e);
            return null;
        }
    };

    getFeaturedQuests = async (forceRefresh = false) => {
        // Check if we already have quests with user data
        if (!forceRefresh && this.state.allQuests.length > 0 && this.state.allQuests[0]?.hasOwnProperty('is_playlist')) {
            return this.state.allQuests;
        }

        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/journeys/get-featured-quests/", data);

            if (!fetchResponse.ok) {
                console.log("getFeaturedQuests failed with status:", fetchResponse.status);
                this.displayNoConnectionAlert();
                return null;
            }

            const respJson = await fetchResponse.json();
            this.setState({
                allQuests: respJson,
            });
            return respJson;
        } catch (e) {
            console.log("getFeaturedQuests fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    getHiddenQuests = async ({quiet = false} = {}) => {
        // With quiet, a failure returns null without an alert (used for the hidden-quest counts).
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            const response = await fetch(url + "/api/journeys/get-hidden-quests/", data);
            if (!response.ok) {
                throw new Error("Unable to load hidden quests. Please try again.");
            }
            const quests = await response.json();
            if (!Array.isArray(quests)) {
                throw new Error("Unable to load hidden quests. Please try again.");
            }
            return quests;
        } catch (error) {
            console.error("getHiddenQuests failed:", error);
            if (!quiet) this.displayNoConnectionAlert(error);
            return null;
        }
    };

    hideQuest = async(quest_id) => {
            const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        }
        try {
            const response = await fetch(url + `/api/journeys/hide-quest/${quest_id}/`, data);
            if (!response.ok) {
                throw new Error("Unable to hide quest:", response.status);
                return null;
            }
            const result = await response.json();
            if (result.hidden === true && result.quest_id === quest_id) {
                this.setState((prevState) => ({
                    allQuests: prevState.allQuests.filter(
                        (quest) => quest.is_unlocked || quest.id !== quest_id
                    ),
                }));
            }
            return result;
        } catch (error) {
            console.error("HideQuest failed:", error);
            this.displayNoConnectionAlert(error);
            return null;
        }
    }

    unhideQuest = async(quest_id) => {
            const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        }
        try {
            const response = await fetch(url + `/api/journeys/unhide-quest/${quest_id}/`, data);
            if (!response.ok) {
                throw new Error("Unable to unhide quest:", response.status);
                return null;
            }
            return await response.json();
        } catch (error) {
            console.error("UnhideQuest failed:", error);
            this.displayNoConnectionAlert(error);
            return null;
        }
    }

    insertHiddenQuestInPlace = (quest, index) => {
        this.setState((prevState) => {
            if (prevState.allQuests.some((q) => !q.is_unlocked && q.id === quest.id)) {
                return null;
            }
            const updatedQuests = [...prevState.allQuests];
            const insertAt = index === -1 ? updatedQuests.length : index;
            updatedQuests.splice(insertAt, 0, quest);
            return {allQuests: updatedQuests};
        });
    };

    getAIGeneratedQuests = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/journeys/get-ai-generated-quests/", data);
            const respJson = await fetchResponse.json();
            console.log("AI generated quests: ", respJson);
            return respJson;

        } catch (e) {
            console.log("getAIGeneratedQuests fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    // used to generate new AI quests
    generateNewAIQuests = async () => {
        const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/journeys/generate-new-ai-quests/", data);
            const respJson = await fetchResponse.json();
            console.log("Generated new AI quests: ", respJson);
            return respJson;
        } catch (e) {
            console.log("generateNewAIQuests fails");
            console.log(e);
            Alert.alert("Error", "Failed to generate new quests. Please try again.");
            return null;
        }
    };

    getUserQuests = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/journeys/get-user-quests/", data);
            if (!fetchResponse.ok) {
                console.log("getUserQuests failed with status:", fetchResponse.status);
                this.displayNoConnectionAlert();
                return null;
            }
            return await fetchResponse.json();
        } catch (e) {
            console.log("getUserQuests fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    getCreatedJourneys = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(url + "/api/journeys/createdJourneys/", data);
            return await fetchResponse.json();
        } catch (e) {
            console.log("getCreatedJourneys fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    getPlaylistQuests = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/get-user-playlist/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("getPlaylistQuests fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    getFavouriteJourneys = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/journeys/get-favourite-journeys/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("getFavouriteJourneys fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    getSharedQuests = async () => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/journeys/sharedQuests/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("getSharedQuests fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    addToPlaylist = async (questID) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                quest_id: questID,
                loop: -1,
            }),
        };
        try {
            let fetchResponse = await fetch(
                url + `/api/auth/add-user-quest-playlist/${questID}/`,
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("addToPlaylist fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    addToFavouriteJourneys = async (journeyID, submitted = false) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                journey_id: journeyID,
                loop: -1,
            }),
        };
        try {
            let fetchResponse = await fetch(
                url + `/api/journeys/add-user-favourite-journeys/${journeyID}/${submitted}/`,
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("addToFavouriteJourneys fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    removeFromFavouriteJourneys = async (journeyID, isUserJourney) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                is_user_journey: isUserJourney,
            }),
        };
        try {
            let fetchResponse = await fetch(
                url + `/api/journeys/remove-user-favourite-journeys/${journeyID}/${isUserJourney}/`,
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("removeFromFavouriteJourneys fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    addUserSubmittedQuest = async (questID) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
        };
        try {
            let fetchResponse = await fetch(
                url + `/api/auth/add-user-submitted-quest-playlist/${questID}/`,
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("addToPlaylist fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    removeFromPlaylist = async (questID, isUserQuest) => {
        const data = {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                is_user_quest: isUserQuest,
            }),
        };
        try {
            let fetchResponse = await fetch(
                url + `/api/auth/delete-playlist-quest/${questID}/`,
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("removeFromPlaylist fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    // Delete a user submitted quest from the database
    deleteUserSubmittedQuest = async (questID) => {
        // make a breakpoint here so that we can see the response from the server in the console
        console.log("deleteUserSubmittedQuest called");
        const data = {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
        };
        try {
            let fetchResponse = await fetch(
                url + `/api/auth/delete-user-submitted-quest/${questID}/`,
                data
            );
            const respJson = await fetchResponse.json();
            console.log(
                "deleteUserSubmittedQuest response:" + JSON.stringify(respJson)
            );
            return respJson;
        } catch (e) {
            console.log("deleteUserSubmittedQuest fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    deleteUserSubmittedJourney = async (journeyID) => {
        // make a breakpoint here so that we can see the response from the server in the console
        console.log("deleteUserSubmittedJourney called");
        const data = {
            method: "DELETE",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
        };
        try {
            let fetchResponse = await fetch(
                url + `/api/auth/delete-user-submitted-journey/${journeyID}/`,
                data
            );
            const respJson = await fetchResponse.json();
            console.log(
                "deleteUserSubmittedJourney response:" + JSON.stringify(respJson)
            );
            return respJson;
        } catch (e) {
            console.log("deleteUserSubmittedJourney fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };


    addSharedQuest = async (questID) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
        };
        console.log(this.state.token);
        try {
            let fetchResponse = await fetch(
                url + `/api/auth/add-shared-user-quest/${questID}/`,
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("addSharedQuest fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };


    // Get the information of a particular survey given it's surveyID
    getSurveyInfo = async (surveyId) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
                Accept: "application/json",
                "Content-Type": "application/json",
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/survey/" + surveyId + "/",
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("getSurveyInfo fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    setQuestionData = async (surveyId, questionId, answer) => {
        const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                survey: surveyId,
                survey_answer: answer,
            }),
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/surveydata/set-question-data/" + questionId,
                data
            );
            return await fetchResponse.json();
        } catch (e) {
            console.log("setQuestionData fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };

    // Get the current interests of this user from their metadata
    getUserInterests = async () => {
        // Define our get response
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            // Fetch the user's interests from the user's meta-data
            let response = await fetch(url + "/api/auth/get_user_meta/", data);
            let respJson = await response.json();

            // Set the user's current interests to this and return
            this.setState({interests: respJson.interests});
            return respJson.interests;
        } catch (e) {
            console.log("getUserInterests fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return [];
        }
    };


    /*
    METHODS RELATED TO UPDATING USER DATA
    */
    setUsername = async (newUsername) => {
        const data = {
            method: "PATCH",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                username: newUsername,
            }),
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/auth/set-username/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log(respJson.error || "Error in setting username");
                return respJson;
            }
            this.setState({
                username: newUsername,
            });

            await AsyncStorage.setItem("username", newUsername);

            return respJson;
        } catch (e) {
            console.log("setUsername fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    setDisplayName = async (firstName, lastName) => {
        const data = {
            method: "PATCH",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                firstname: firstName,
                lastname: lastName,
            }),
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/auth/set-display-name/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log(respJson.error || "Error in setting display name");
                return respJson;
            }
            this.setState({
                userInfo: {
                    ...this.state.userInfo,
                    firstname: firstName,
                    lastname: lastName,
                },
            });
            return respJson;
        } catch (e) {
            console.log("setDisplayName fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };

    setPronouns = async (pronouns) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                pronouns: pronouns,
            }),
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/auth/set-user-pronouns/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log(respJson.error || "setting pronouns did not work");
                return respJson;
            }
            this.setState({
                userInfo: {
                    ...this.state.userInfo,
                    pronouns: respJson.pronouns,
                },
            });
            return respJson;
        } catch (e) {
            console.log("setPronouns failed", e);
            return null;
        }
    };

    setBio = async (bio) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                bio: bio,
            }),
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/auth/set-user-bio/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log(respJson.error || "bio setting did not work");
                return respJson;
            }
            this.setState({
                userInfo: {
                    ...this.state.userInfo,
                    bio: respJson.bio,
                },
            });
            return respJson;
        } catch (e) {
            console.log("setBio failed", e);
            return null;
        }
    };

    setProfilePrivacy = async (visibility) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                profile_visibility: visibility,
            }),
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/auth/set-profile-privacy/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log(respJson.error || "setting profile privacy did not work");
                return respJson;
            }
            this.setState((prevState) => ({
                userInfo: {
                    ...prevState.userInfo,
                    profile_visibility: respJson.profile_visibility,
                },
            }));
            return respJson;
        } catch (e) {
            console.log("setProfilePrivacy failed", e);
            return null;
        }
    };

    requestEmailChange = async (newEmail) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({new_email: newEmail}),
        };

        try {
            let fetchResponse = await fetch(url + "/api/auth/request-email-change/", data);
            return await fetchResponse.json();
        } catch (e) {
            console.log("requestEmailChange failed", e);
            return null;
        }
    };

    // Save the topics picked during onboarding (also used by recommendations)
    setUserInterests = async (interests) => {
        try {
            const response = await fetch(url + "/api/auth/set-user-interests/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify({interests}),
            });
            return response.ok;
        } catch (e) {
            console.log("setUserInterests failed", e);
            return false;
        }
    };

    // Streak reminder settings: {enabled, time ("HH:MM:SS"), timezone}
    getStreakReminderSettings = async () => {
        try {
            const response = await fetch(url + "/api/auth/get_streak_reminder_settings/", {
                method: "GET",
                headers: {Authorization: "Token " + this.state.token},
            });
            if (!response.ok) return null;
            return await response.json();
        } catch (e) {
            console.log("getStreakReminderSettings failed", e);
            return null;
        }
    };

    setStreakReminderSettings = async (settings) => {
        try {
            const response = await fetch(url + "/api/auth/set_streak_reminder_settings/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify(settings),
            });
            if (!response.ok) return null;
            return await response.json();
        } catch (e) {
            console.log("setStreakReminderSettings failed", e);
            return null;
        }
    };

    getRecommendedQuests = async (limit = 5) => {
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                `${url}/api/questdata/get-recommendations-for-user/${limit}`,
                data
            );
            const respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log("getRecommendations failed with status", fetchResponse.status);
                return null;
            }
            return respJson;
        } catch (e) {
            console.log("getRecommendations failed");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };


    uploadProfilePicture = async (imageUri) => {
        const filename = imageUri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename ?? '');
        const type = match ? `image/${match[1]}` : `image`;

        const formData = new FormData();
        formData.append('profile_picture', {
            uri: imageUri,
            name: filename,
            type: type,
        });

        const data = {
            method: "POST",
            headers: {
                Authorization: "Token " + this.state.token,
                "Content-Type": "multipart/form-data",
                Accept: "application/json",
            },
            body: formData,
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/auth/upload-profile-picture/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log(respJson.error || "Upload failed");
                return respJson;
            }

            return respJson;
        } catch (e) {
            console.log("uploadProfilePicture fails");
            console.log(e);
            //this.displayNoConnectionAlert(e);
            return null;
        }
    };


    /*
    METHODS RELATED TO USER STATISTICS
  */

    getMostCompletedQuests = async (count, days) => {
        // request
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };

        // Modify url depending on arguments
        let apiNav = "/api/questdata/get-most-frequent-quests/" + count;
        if (days) {
            apiNav += "/" + days;
        }

        // Try to fetch
        try {
            let fetchResponse = await fetch(url + apiNav, data);
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log("not a 200 response");
                return;
            }
            return respJson;
        } catch (e) {
            console.log("getMostCompletedQuests fails");
            console.log(e);
            return [];
        }
    };

    getAvgRating = async () => {
        // request
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };

        // Try to fetch
        try {
            let fetchResponse = await fetch(
                url + "/api/questdata/get-avg-rating/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log("not a 200 response");
                return null;
            }
            return respJson;
        } catch (e) {
            console.log("getAvgRating fails");
            console.log(e);
            return null;
        }
    };

    getAllAchievements = async () => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };

        // Try to fetch
        try {
            let fetchResponse = await fetch(
                url + "/api/achievements/get-achievements/",
                data
            );
            let respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log("Failed to get achievements; non-200 response");
                return null;
            }
            // console.log(respJson.data);
            // console.log(respJson);
            return respJson;
        } catch (e) {
            console.log("getAllAchievements failed unexpectedly!");
            console.log(e);
            return null;
        }
    };

    getRealName = async (user) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: null,
            },
            body: JSON.stringify({
                username: user
            }),
        };
        console.log(user);
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/get-name-with-username/",
                data
            );
            if (!fetchResponse.ok) {
                console.log("error finding the user's real name");
                let respJson = await fetchResponse.json();
                console.log('Raw response text:', respJson.response);
            } else {
                let respJson = await fetchResponse.json();
                let realName = respJson.response;
                console.log(realName);
                return realName;
            }
        } catch (e) {
            console.log("finding matching users failed");
            console.log(e);
        }

    }

    updateSuggestedUsers = async (keyWord) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: null,
            },
            body: JSON.stringify({
                from: this.state.username,
                to: keyWord,
            }),
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/get-users-with-search/",
                data
            );
            if (!fetchResponse.ok) {
                let rawResponseText = await fetchResponse.text();
                console.log('Raw response text:', rawResponseText);
                console.log("error finding all users with the keyword");

            } else {
                let respJson = await fetchResponse.json();
                //Debugging purposes
                //console.log(userList);
                return respJson.response;
            }
        } catch (e) {
            console.log("finding matching users failed");
            console.log(e);
        }
    }

    // Returns "sent", "buddies", "already_buddies", "same_user", "no_user" or null (failed).
    // With {quiet: true} the caller shows its own feedback instead of these alerts.
    sendBuddyRequest = async (buddy, {quiet = false} = {}) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                from: this.state.username,
                to: buddy,
            }),
        };
        if (buddy === this.state.username) {
            if (!quiet) this.SameNameAlert();
            return "same_user";
        }
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/send_buddy_request/",
                data
            );
            if (!fetchResponse.ok) {
                console.log(
                    "the response to /api/auth/send_buddy_request/ was not a 200 response"
                );
                return null;
            }
            let respJson = await fetchResponse.json();
            const result = {
                "Buddy request sent!": "sent",
                "Buddy request already sent!": "sent",
                "Same User": "same_user",
                "Already buddy!": "already_buddies",
                "No such user": "no_user",
                // They had already asked you, so the server made you buddies.
                "Buddies!": "buddies",
                "Buddies": "buddies",
            }[respJson.response] || null;
            if (!quiet) {
                if (result === "sent") this.buddyRequestSuccessAlert(buddy);
                else if (result === "same_user") this.SameNameAlert();
                else if (result === "already_buddies") this.alreadyBuddyRequestSuccessAlert();
                else if (result === "no_user") this.noUserAlert();
                else if (result === "buddies") this.nowBuddiesAlert();
            }
            return result;
        } catch (e) {
            console.log("sendBuddyRequest fails");
            console.log(e);
            return null;
        }
    };

    // People for Add buddies, most relevant first, as {users, pending}: pending is who you've asked and who
    // hasn't answered (empty when searching). With a query, users is everyone whose username or name starts
    // with it. Returns null when it fails or the server is too old to have it.
    getSuggestedBuddies = async (query = "") => {
        try {
            const q = query.trim();
            const response = await fetch(
                url + "/api/auth/suggested-buddies/" + (q ? "?q=" + encodeURIComponent(q) : ""), {
                    method: "GET",
                    headers: {
                        Accept: "application/json",
                        Authorization: "Token " + this.state.token,
                    },
                });
            if (!response.ok) return null;
            const respJson = await response.json();
            return {
                users: Array.isArray(respJson.users) ? respJson.users : [],
                pending: Array.isArray(respJson.pending) ? respJson.pending : [],
            };
        } catch (e) {
            console.log("getSuggestedBuddies failed:", e);
            return null;
        }
    };

    // new quest
    newQuest = async (
        name,
        description, // This should be deleted when the description field is deleted.
        user_name,
        email,
        survey_question,
        estimated_time,
        difficulty,
        media,
        for_main,
        numericDescription,
        numericUnit,
        instructions,
        explanation,
        accessibleBy,
        isUserQuest,
    ) => {
        console.log(media);
        const form = new FormData();
        form.append("name", name);
        form.append("description", description) // This should be deleted when the description field is deleted.
        form.append("user_name", user_name);
        form.append("email", email);
        form.append("survey_question", survey_question);
        form.append("estimated_time", estimated_time);
        form.append("difficulty", difficulty);
        form.append("for_main", for_main);
        form.append("instructions", instructions);
        form.append("explanation", explanation);
        form.append("accessibleBy", accessibleBy)
        form.append("isUserQuest", isUserQuest);
        if (media)
            form.append("media", {
                uri: media.uri,
                name: "image.jpg",
                type: "image/jpeg",
            });
        if (numericDescription) {
            console.log(numericDescription);
            form.append("numeric_description", numericDescription);
            form.append("numeric_field", 0);
        }
        if (numericUnit) {
            console.log(numericUnit);
            form.append("numeric_unit", numericUnit);
        }
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "multipart/form-data",
                Authorization: "Token " + this.state.token,
            },
            body: form,
        };
        try {
            console.log("i am here");
            let fetchResponse = await fetch(url + "/api/journeys/new-quest", data);
            console.log("i am here too");
            const respJson = await fetchResponse.json();
            console.log("i am here as well");
            if (!fetchResponse.ok) {
                console.log("newQuest failed with status:", fetchResponse.status);
                console.log(respJson);
                // The quest screen owns failure alerts to avoid duplicate dialogs.
                return [];
            }
            return respJson;
        } catch (e) {
            console.log("newQuest fails");
            console.log(e);
            return [];
        }
    };

    // used to update an existing user quest
    updateQuest = async (
        questId,
        name,
        survey_question,
        estimated_time,
        difficulty,
        media,
        numericDescription,
        numericUnit,
        instructions,
        explanation,
        accessibleBy
    ) => {
        const form = new FormData();
        form.append("name", name);
        form.append("survey_question", survey_question);
        form.append("estimated_time", estimated_time);
        form.append("difficulty", difficulty);
        form.append("instructions", instructions);
        form.append("explanation", explanation);
        form.append("access", accessibleBy);
        if (media && !media.uri.startsWith("http")) {
            form.append("media", {
                uri: media.uri,
                name: "image.jpg",
                type: "image/jpeg",
            });
        }
        if (numericDescription) {
            form.append("numeric_description", numericDescription);
        }
        if (numericUnit) {
            form.append("numeric_unit", numericUnit);
        }

        // changed from PUT to PATCH since we are changing an existing quest (not like newQuest)
        const data = {
            method: "PATCH",
            headers: {
                Accept: "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: form,
        };

        try {
            let fetchResponse = await fetch(
                url + "/api/journeys/submit-quests/" + questId + "/",
                data
            );
            const respJson = await fetchResponse.json();
            if (!fetchResponse.ok) {
                console.log("updateQuest failed:", fetchResponse.status);
                Alert.alert("Error", "updateQuest failed");
                return [];
            } else {
                Alert.alert("Success", "Quest updated");
            }
            return respJson;
        } catch (e) {
            console.log("updateQuest fails");
            console.log(e);
            Alert.alert("Error", "updateQuest failed");
            return [];
        }
    };

    acceptBuddyRequest = async (buddy) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                from: buddy,
                to: this.state.username,
            }),
        };
        try {
            const response = await fetch(
                url + "/api/auth/accept_buddy_request/",
                data
            );
            return response.ok;
        } catch (e) {
            console.log("acceptBuddyRequest fails");
            console.log(e);
            return false;
        }
    };

    rejectBuddyRequest = async (buddy) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                from: buddy,
                to: this.state.username,
            }),
        };
        try {
            await fetch(
                url + "/api/auth/reject_buddy_request/",
                data
            );
        } catch (e) {
            console.log("rejectBuddyRequest fails");
            console.log(e);
        }
    };

    // Backend pushes own the alert; polling and tab refreshes only update the list.
    // Keep authenticated reads and ignore responses from an account that has signed out.
    fetchBuddyRequest = async () => {
        const username = this.state.username;
        try {
            const response = await fetch(url + "/api/auth/fetch_buddy_request/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify({user: username}),
            });
            const responseData = await response.json();
            if (!response.ok || !Array.isArray(responseData?.requests)) return [];
            const newBuddyRequests = responseData.requests;
            if (username !== this.state.username) return newBuddyRequests;
            // Only the current list is consumed; previous-request bookkeeping is no longer needed.
            this.setState({buddy_requests: newBuddyRequests});
            return newBuddyRequests;
        } catch (error) {
            console.log("fetchBuddyRequest fails", error);
            return [];
        }
    };

    fetchBuddy = async () => {
        try {
            const response = await fetch(url + "/api/auth/fetch_buddy/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify({
                    user: this.state.username,
                }),
            });
            const data = await response.json();
            this.setState({buddies: data.requests});
            this.buddies = data.requests;
            return data.requests;
        } catch (e) {
            console.log("fetchBuddy failed:", e);
            return [];
        }
    };

    fetchBuddyByUsername = async (mainUsername, buddyUsername) => {
        try {
            const response = await fetch(url + "/api/auth/fetch_buddy_by_username/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify({
                    username: mainUsername,
                    buddy_username: buddyUsername,
                }),
            });
            const data = await response.json();
            return data.is_buddy;
        } catch (e) {
            console.log("fetchBuddyByUsername failed:", e);
            return false;
        }
    };


    fetchAllUsers = async () => {
        try {
            const response = await fetch(url + "/api/auth/fetch_all_users/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
            });

            const data = await response.json();
            this.setState({allUsers: data.users});
            return data.users;
        } catch (e) {
            console.log("fetchAllUsers failed:", e);
            return [];
        }
    };

    fetchUserByUsername = async (username) => {
        try {
            const response = await fetch(url + "/api/auth/fetch_user_by_username/", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify({username}),
            });
            const data = await response.json();
            return data.user;
        } catch (e) {
            console.log("fetchUserByUsername failed:", e);
            return null;
        }
    };

    getChats = async () => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",

                Authorization: "Token " + this.state.token,
            },
        };
        try {
            const response = await fetch(url + "/api/messages/chats", data);
            const chats = await response.json();
            if (!response.ok) {
                throw new Error(chats?.error || chats?.detail || `Request failed (${response.status})`);
            }
            if (!Array.isArray(chats)) throw new Error("The server returned an invalid chat list.");
            this.setState({chats});
            return chats;
        } catch (e) {
            return e;
        }
    };

    getAllChatMessages = async (chat_id) => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        const response = await fetch(url + "/api/messages/all/" + chat_id, data);
        // Preserve HTTP status so Chat can distinguish lost access from a temporary outage.
        // Check it before decoding: even a non-JSON denial must close the conversation.
        if (!response.ok) {
            if (response.status === 403 || response.status === 404) this.setState({messageThread: []});
            const error = new Error("Could not load messages");
            error.status = response.status;
            throw error;
        }
        const body = await response.json();
        if (!Array.isArray(body.messages)) throw new Error("Invalid message response");
        this.setState({messageThread: body.messages});
        return body.messages;
    };

    getAllAIChatbotMessages = async () => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            return fetch(url + "/api/chatbot/get-history", data)
                .then((response) => response.json())
                .then((data) => {
                    this.setState({
                        messageThread: data.history,
                    });
                    return data.history;
                });
        } catch (e) {
            console.log("getAllAIChatbotMessages fails");
            console.log(e);
            return e;
        }
    };

    clearAIChatbotMessages = async () => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            return fetch(url + "/api/chatbot/clear-chat", data)
                .then((response) => {
                    if (response.status === 204) {
                        this.setState({
                            messageThread: [],
                        });
                        return {success: true};
                    } else {
                        return response.json().then((data) => {
                            console.log("clearAIChatbotMessages failed:", data.error);
                            return {
                                success: false,
                                error: data.error || "Unknown error"
                            };
                        });
                    }
                });
        } catch (e) {
            console.log("clearAIChatbotMessages fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    getNumUnreadMessages = async (chat_id) => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            return fetch(url + "/api/messages/get-num-unread-messages/" + chat_id, data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
        } catch (e) {
            console.log("getNumUnreadMessages failed");
            console.log(e);
            return null;
        }
    }

    getMostRecentMessageTime = async (chat_id) => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            const response = await fetch(url + "/api/messages/" + chat_id, data);
            const responseData = await response.json();
            if (responseData.latest_message_time === -1) {
                return null;
            }

            return new Date(responseData.latest_message_time);
        } catch (e) {
            console.log("getMostRecentMessage fails");
            console.log(e);
            return e;
        }
    };

    getAllChatLastAccessTimes = async () => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            return fetch(url + "/api/messages/get-all-chat-last-access-times", data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
        } catch (e) {
            console.log("getAllChatLastAccessTimes failed");
            console.log(e);
            return null;
        }
    }

    renameChat = async (chat_id, new_name) => {
        const data = {
            method: "PATCH",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                chat_id: chat_id,
                new_name: new_name,
            }),
        };
        try {
            const response = await fetch(url + "/api/messages/rename-chat", data);
            let payload;
            try {
                payload = await response.json();
            } catch (jsonError) {
                payload = {};
            }

            if (!response.ok) {
                return {
                    success: false,
                    error: payload?.details || "Failed to rename chat.",
                    data: payload,
                };
            }

            return {
                success: true,
                details: payload?.details,
                data: payload,
            };
        } catch (e) {
            console.log("renameChat fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    uploadChatProfilePicture = async (chat_id, uri) => {
        if (!uri) {
            return {success: false, error: "No image provided."};
        }

        const filename = uri.split("/").pop() || "chat-photo.jpg";
        const fileExt = filename.split(".").pop();
        const type = fileExt ? `image/${fileExt}` : "image/jpeg";

        const formData = new FormData();
        formData.append("profile_picture", {
            uri,
            name: filename,
            type,
        });

        try {
            const response = await fetch(url + "/api/messages/profile-picture/" + chat_id, {
                method: "POST",
                headers: {
                    Authorization: "Token " + this.state.token,
                },
                body: formData,
            });

            const payload = await response.json();
            if (!response.ok) {
                return {
                    success: false,
                    error: payload?.details || "Failed to upload chat photo.",
                    data: payload,
                };
            }

            return {
                success: true,
                details: payload?.details,
                data: payload,
            };
        } catch (e) {
            console.log("uploadChatProfilePicture fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    removeChatProfilePicture = async (chat_id) => {
        try {
            const response = await fetch(url + "/api/messages/profile-picture/" + chat_id + "/remove", {
                method: "DELETE",
                headers: {
                    Authorization: "Token " + this.state.token,
                },
            });

            const payload = await response.json();
            if (!response.ok) {
                return {
                    success: false,
                    error: payload?.details || "Failed to remove chat photo.",
                    data: payload,
                };
            }

            return {
                success: true,
                details: payload?.details,
                data: payload,
            };
        } catch (e) {
            console.log("removeChatProfilePicture fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    addMemberToChat = async (chat_id, username) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                username: username,
            }),
        };

        try {
            const response = await fetch(url + "/api/messages/add-member/" + chat_id, data);
            let payload;
            try {
                payload = await response.json();
            } catch (jsonError) {
                payload = {};
            }

            if (!response.ok) {
                return {
                    success: false,
                    error: payload?.details || "Failed to add member.",
                    data: payload,
                };
            }

            console.log("Added member to chat:", payload);
            return {
                success: true,
                details: payload?.details,
                data: payload,
            };
        } catch (e) {
            console.log("addMemberToChat fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    removeMemberFromChat = async (chat_id, username) => {
        const data = {
            method: "PATCH",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                chat_id: chat_id,
                to_remove: username,
            }),
        };

        try {
            const response = await fetch(url + "/api/messages/remove-member", data);
            let payload;
            try {
                payload = await response.json();
            } catch (jsonError) {
                payload = {};
            }

            if (!response.ok) {
                return {
                    success: false,
                    error: payload?.details || "Failed to remove member.",
                    data: payload,
                };
            }

            console.log("Removed member from chat:", payload);
            return {
                success: true,
                details: payload?.details,
                data: payload,
            };
        } catch (e) {
            console.log("removeMemberFromChat fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    getChatMembers = async (chat_id) => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };

        try {
            return fetch(url + "/api/messages/get-chat-members/" + chat_id, data)
                .then((response) => response.json())
                .then((data) => {
                    console.log("Fetched chat members:", data);
                    return data;
                });
        } catch (e) {
            console.log("getChatMembers fails");
            console.log(e);
            return e;
        }
    };

    makeChatAdmin = async (chat_id, username) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({username}),
        };

        try {
            const response = await fetch(url + "/api/messages/add-admin/" + chat_id, data);
            let payload;
            try {
                payload = await response.json();
            } catch (jsonError) {
                payload = {};
            }

            if (!response.ok) {
                return {
                    success: false,
                    error: payload?.details || "Failed to promote admin.",
                };
            }

            return {
                success: true,
                details: payload?.details,
            };
        } catch (e) {
            console.log("makeChatAdmin fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    removeChatAdmin = async (chat_id, username) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({username}),
        };

        try {
            const response = await fetch(url + "/api/messages/remove-admin/" + chat_id, data);
            let payload;
            try {
                payload = await response.json();
            } catch (jsonError) {
                payload = {};
            }

            if (!response.ok) {
                return {
                    success: false,
                    error: payload?.details || "Failed to demote admin.",
                };
            }

            return {
                success: true,
                details: payload?.details,
            };
        } catch (e) {
            console.log("removeChatAdmin fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };

    clearChatMessages = async (chat_id) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };

        try {
            const response = await fetch(url + "/api/messages/clear/" + chat_id, data);
            if (response.status === 204) {
                this.setState({
                    messageThread: [],
                });
                return {success: true};
            }

            let payload;
            try {
                payload = await response.json();
            } catch (jsonError) {
                payload = {};
            }
            return {
                success: false,
                error: payload?.details || "Failed to clear chat.",
            };
        } catch (e) {
            console.log("clearChatMessages fails");
            console.log(e);
            return {success: false, error: e.message};
        }
    };


    getUserProfileByUsername = async (username) => {
        try {
            const response = await fetch(url + "/api/auth/get-user-profile/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify({
                    username: username,
                }),
            });

            if (response.ok) {
                return await response.json();
            } else {
                console.log("Error fetching user profile:", response.status);
                return null;
            }
        } catch (error) {
            console.log("Network error fetching user profile:", error);
            return null;
        }
    };

    removeBuddy = async (friendUsername) => {
        try {
            const response = await fetch(url + "/api/auth/remove-buddy/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: "Token " + this.state.token,
                },
                body: JSON.stringify({
                    to_remove: friendUsername,
                }),
            });

            if (response.ok) {
                const data = await response.json();
                console.log("Successfully removed buddy:", friendUsername);
                return {success: true, data: data};
            } else {
                console.log("Error removing buddy:", response.status);
                return {success: false, error: "Failed to remove buddy"};
            }
        } catch (error) {
            console.log("Network error removing buddy:", error);
            return {success: false, error: "Network error"};
        }
    };

    updateChatLastAccessTime = async (chat_id) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                chat_id: chat_id,
            }),
        };

        try {
            return fetch(url + "/api/messages/update-chat-last-access-time", data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
        } catch (e) {
            console.log("updateChatLastAccessTime failed");
            console.log(e);
            return null;
        }
    };

    sendMessage = async (chat_id, msg_content) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                chat_id: chat_id,
                content: msg_content,
            }),
        };

        try {
            return fetch(url + "/api/messages/send", data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
        } catch (e) {
            console.log("sendMessage fails");
            console.log(e);
            return e;
        }
    };

    sendAIChatbotMessage = async (msg_content) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                role: "user",
                content: msg_content,
            }),
        };

        try {
            return fetch(url + "/api/chatbot/get-response", data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
            // const response = await fetch(url + "/get-response/", data);
            // const json = await response.json();
            // return json.response;
        } catch (e) {
            console.log("sendAIChatbotMessage fails");
            console.log(e);
            return e;
        }
    };

    // Default to notifying for existing callers; membership flows explicitly opt out
    // because their mutation endpoint already sends the recipient's notification.
    sendSystemMessage = async (chat_id, msg_content, {notifyMembers = true} = {}) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                chat_id: chat_id,
                content: msg_content,
                message_type: "system",
                // Membership endpoints already send the push; retain their history entry silently.
                ...(notifyMembers === false ? {notify_members: false} : {}),
            }),
        };

        try {
            return fetch(url + "/api/messages/send", data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
        } catch (e) {
            console.log("sendSystemMessage fails");
            console.log(e);
            return e;
        }
    };

    sendQuestShareMessage = async (chat_id, quest_id, quest_source, content, share_purpose, reflection = "") => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                chat_id: chat_id,
                content,
                quest_id: quest_id,
                quest_source,
                share_purpose,
                reflection,
                message_type: quest_source === "submitted" ? "share submitted quest"
                    : quest_source === "ai_generated" ? "share ai generated quest" : "share quest",
            }),
        };

        // A consistent result lets the share screen retry failed recipients without resending successful shares.
        try {
            const response = await fetch(url + "/api/messages/send", data);
            // An HTML error page (e.g. a 500) isn't JSON; report it as a server error, not a connection problem.
            const result = await response.json().catch(() => ({}));
            if (response.ok && !result.error && !result.error_message) return {ok: true};
            return {ok: false, error: result.error || result.details || result.error_message
                || `Request failed (${response.status})`};
        } catch {
            return {ok: false, error: "Could not reach the server. Check your connection and try again."};
        }
    };

    sendSharedQuestMessage = async (chat_id, quest_id, content = "Check out this quest!") =>
        this.sendQuestShareMessage(chat_id, quest_id, "built_in", content, "invite");

    sendSharedSubmittedQuestMessage = async (chat_id, quest_id, content = "Check out this quest!") =>
        this.sendQuestShareMessage(chat_id, quest_id, "submitted", content, "invite");

    sendSharedAIGeneratedUserQuestMessage = async (chat_id, quest_id, content = "Check out this quest!") => {
        return this.sendQuestShareMessage(chat_id, quest_id, "ai_generated", content, "invite");
    };

    sendQuestSuccessMessage = async (chatId, questId) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                quest_id: questId,
                chat_id: chatId,
            }),
        };

        try {
            fetch(url + "/api/messages/send-quest-message", data)
                .then((response) => response.json())
                .then((data) => console.log(data))
                .catch((error) => console.error(error));
        } catch (error) {
            console.error(error);
        }
    };

    sendSubmittedQuestSuccessMessage = async (chatId, questId) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                quest_id: questId,
                chat_id: chatId,
            }),
        };

        try {
            fetch(url + "/api/messages/send-submitted-quest-message", data)
                .then((response) => response.json())
                .then((data) => console.log(data))
                .catch((error) => console.error(error));
        } catch (error) {
            console.error(error);
        }
    };

    sendAIGeneratedUserQuestSuccessMessage = async (chatId, questId) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                quest_id: questId,
                chat_id: chatId,
            }),
        };

        try {
            fetch(url + "/api/messages/send-ai-generated-user-quest-completion-message/", data)
                .then((response) => response.json())
                .then((data) => console.log(data))
                .catch((error) => console.error(error));
        } catch (error) {
            console.error(error);
        }
    };

    sendQuestResponseMessage = async (chatId, questId, questResponse) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                quest_id: questId,
                chat_id: chatId,
                response: questResponse,
            }),
        };

        try {
            fetch(url + "/api/messages/send-quest-message", data)
                .then((response) => response.json())
                .then((data) => console.log(data))
                .catch((error) => console.error(error));
        } catch (error) {
            console.error(error);
        }
    };

    sendSubmittedQuestResponseMessage = async (
        chatId,
        questId,
        questResponse
    ) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                quest_id: questId,
                chat_id: chatId,
                response: questResponse,
            }),
        };

        try {
            fetch(url + "/api/messages/send-submitted-quest-message", data)
                .then((response) => response.json())
                .then((data) => console.log(data))
                .catch((error) => console.error(error));
        } catch (error) {
            console.error(error);
        }
    };

    sendAIGeneratedUserQuestResponseMessage = async (
        chatId,
        questId,
        questResponse
    ) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token, // thrive app user token
            },
            body: JSON.stringify({
                quest_id: questId,
                chat_id: chatId,
                response: questResponse,
            }),
        };

        try {
            fetch(url + "/api/messages/send-ai-generated-user-quest-message/", data)
                .then((response) => response.json())
                .then((data) => console.log(data))
                .catch((error) => console.error(error));
        } catch (error) {
            console.error(error);
        }
    };

    createChat = async (chatName, members) => {
        const data = {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
            body: JSON.stringify({
                name: chatName,
                members: members,
            }),
        };

        try {
            return fetch(url + "/api/messages/create-chat/", data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
        } catch (e) {
            console.log("createChat fails");
            console.log(e);
            return e;
        }
    };

    deleteChat = async (chat_id) => {
        const data = {
            method: "DELETE",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let response = await fetch(url + "/api/messages/leave/" + chat_id, data);
            if (!response.ok) {
                console.log(
                    "Delete chat gave unexpected response:",
                    response.status
                );
                return null;
            }
            return await response.json();
        } catch (exception) {
            console.log("deleteChat fails");
            console.log(exception);
            return null;
        }
    };

    getAllChatMetadata = async () => {
        const data = {
            method: "GET",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            return fetch(url + "/api/messages/get-all-chat-metadata", data)
                .then((response) => response.json())
                .then((data) => {
                    return data;
                });
        } catch (e) {
            console.log("getAllChatMetadata fails");
            console.log(e);
            return null;
        }
    };

    // Someone who isn't your buddy yet (and you haven't asked), for "Meet someone new".
    // Returns {username}, {none: true} when there's no one left, or null when it fails.
    getRandomNonBuddy = async () => {
        try {
            const response = await fetch(url + "/api/auth/sample-non-buddy/", {
                method: "GET",
                headers: {Authorization: "Token " + this.state.token},
            });
            if (!response.ok) return null;
            const respJson = await response.json();
            return respJson?.username ? {username: respJson.username} : {none: true};
        } catch (e) {
            console.log("getRandomNonBuddy failed:", e);
            return null;
        }
    };

    sendRandomNonBuddyRequest = async () => {
        // sample-non-buddy/
        const data = {
            method: "GET",
            headers: {
                Authorization: "Token " + this.state.token,
            },
        };
        try {
            let fetchResponse = await fetch(
                url + "/api/auth/sample-non-buddy/",
                data
            );
            const respJson = await fetchResponse.json();
            if (Object.keys(respJson).includes("username")) {
                console.log("sending a random buddy request to", respJson["username"]);
                await this.sendBuddyRequest(respJson["username"]);
            } else {
                this.noAvailableNonBuddyAlert(respJson["details"]);
            }
            return respJson;
        } catch (e) {
            console.log("sendRandomNonBuddyRequest fails");
            console.log(e);
            this.displayNoConnectionAlert(e);
            return null;
        }
    };
    // Alerts
    displayNoConnectionAlert = (e) => {
        Alert.alert("Error", String(e), [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    displayInvalidInfoAlert = () => {
        Alert.alert("Error", "Provided information incorrect, please try again", [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    phoneFailAlert = (response) => {
        Alert.alert("Error", response, [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    displayGetJourneyAlert = () => {
        Alert.alert("Connection Error", "Failed to get journeys", [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    WrongPasswordAlert = () => {
        Alert.alert("Login Unsuccessful", "Wrong Username and/or Password", [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    displayNoDailyQuestAlert = () => {
        Alert.alert("No Daily Quests", "Please start a new journey", [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    displayThirdJourneyAlert = () => {
        Alert.alert(
            "Third Journey",
            "You've already had two journeys in progress. Please finish them before you start a new one",
            [
                {
                    text: "Close",
                    style: "cancel",
                },
                {text: "Drop a journey"},
            ]
        );
    };

    registerSuccessAlert = () => {
        Alert.alert(
            "Registration Successful",
            "Please check your email inbox to complete registration",
            [
                {
                    text: "Okay",
                    style: "cancel",
                },
            ]
        );
    };

    registerFailAlert = (respJson) => {
        Alert.alert(
            "Registration Unsuccessful",
            respJson["response"],
            [
                {
                    text: "Close",
                    style: "cancel",
                },
            ]
        );
    };

    notActivatedAlert = () => {
        Alert.alert(
            "Account not activated",
            "Please check your email inbox and spam folders for the activation email",
            [
                {
                    text: "Okay",
                    style: "cancel",
                },
            ]
        );
    };

    forgotFailAlert = () => {
        Alert.alert(
            "Unsuccessful",
            "There is no account associated with this email address",
            [
                {
                    text: "Close",
                    style: "cancel",
                },
            ]
        );
    };

    forgotSuccessAlert = () => {
        Alert.alert("Successful",
            "Please check your email to reset your password", [
                {
                    text: "Close",
                    style: "cancel",
                },
            ]);
    };

    buddyRequestSuccessAlert = (buddyName = null) => {
        if (buddyName == null) {
            Alert.alert(
                "Friend Request Successful",
                "An accountability friend request has been sent!",
                [
                    {
                        text: "Close",
                        style: "cancel",
                    },
                ]
            );
        } else {
            Alert.alert(
                "Friend Request Successful",
                `A friend request to the user "${buddyName}" has been sent!`,
                [
                    {
                        text: "Close",
                        style: "cancel",
                    },
                ]
            );
        }
    };

    noAvailableNonBuddyAlert = (errorMessage) => {
        Alert.alert(`${errorMessage}`, [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    alreadyBuddyRequestSuccessAlert = () => {
        Alert.alert("Already Friends", "You two are already friends!", [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    noUserAlert = () => {
        Alert.alert("Friend Request Unsuccessful", "The user does not exist", [
            {
                text: "Close",
                style: "cancel",
            },
        ]);
    };

    nowBuddiesAlert = () => {
        Alert.alert(
            "Friend Request Successful",
            "Your friend also sent you a friend request so you two are officially friends!",
            [
                {
                    text: "Close",
                    style: "cancel",
                },
            ]
        );
    };

    SameNameAlert = () => {
        Alert.alert(
            "Friend Request Unsuccessful",
            "You can't send a friend request to yourself",
            [
                {
                    text: "Close",
                    style: "cancel",
                },
            ]
        );
    };

    render() {
        return (
            <NetworkContext.Provider
                value={{
                    // User auth and info
                    token: this.state.token,
                    isAuthenticated: this.state.isAuthenticated,
                    isLoading: this.state.isLoading,
                    isAdmin: this.state.isAdmin,
                    username: this.state.username,
                    checkEmailAvailability: this.checkEmailAvailability,
                    signUp: this.signUp,
                    signIn: this.signIn,
                    googleSignIn: this.googleSignIn,
                    appleSignIn: this.appleSignIn,
                    signOut: this.signOut,
                    getUserMeta: this.getUserMeta,
                    getUserEmail: this.getUserEmail,
                    getRealName: this.getRealName,
                    updateSuggestedUsers: this.updateSuggestedUsers,
                    sendBuddyRequest: this.sendBuddyRequest,
                    getSuggestedBuddies: this.getSuggestedBuddies,
                    getRandomNonBuddy: this.getRandomNonBuddy,
                    acceptBuddyRequest: this.acceptBuddyRequest,
                    rejectBuddyRequest: this.rejectBuddyRequest,
                    loadToken: this.loadToken,
                    forgotPassword: this.ForgotPassword,
                    setUserNumber: this.setUserNumber,
                    numberIsConnected: this.numberIsConnected,
                    // Cached data and methods to retrieve them
                    journeys: this.state.journeys,
                    allQuests: this.state.allQuests,
                    userInfo: this.state.userInfo,
                    streak: this.state.streak,
                    interests: this.state.interests,

                    coins: this.state.coins,

                    getFeaturedJourneys: this.getFeaturedJourneys,
                    getIncompleteJourney: this.getIncompleteJourney,

                    registerSuccess: this.state.registerSuccess,

                    buddies: this.state.buddies,
                    buddy_requests: this.state.buddy_requests,

                    messageThread: this.state.messageThread,
                    chats: this.state.chats,
                    curr_chat_id: this.state.curr_chat_id,

                    // Methods to retrieve non-cached data
                    getJourneyInfo: this.getJourneyInfo,
                    getJourneyProgress: this.getJourneyProgress,
                    getStreak: this.getStreak,

                    getLockedQuests: this.getLockedQuests,
                    unlockQuest: this.unlockQuest,

                    getCoins: this.getCoins,

                    // Methods to update user data
                    setUsername: this.setUsername,
                    setDisplayName: this.setDisplayName,
                    setPronouns: this.setPronouns,
                    setBio: this.setBio,
                    setProfilePrivacy: this.setProfilePrivacy,
                    uploadProfilePicture: this.uploadProfilePicture,
                    requestEmailChange: this.requestEmailChange,


                    // Methods for setting and retrieving user interest data
                    getUserInterests: this.getUserInterests,

                    // Methods for recommendation algorithm
                    getRecommendedQuests: this.getRecommendedQuests,
                    setUserInterests: this.setUserInterests,
                    getStreakReminderSettings: this.getStreakReminderSettings,
                    setStreakReminderSettings: this.setStreakReminderSettings,

                    // Methods for surveys
                    getSurveyInfo: this.getSurveyInfo,
                    setQuestionData: this.setQuestionData,

                    deleteUser: this.deleteUser,

                    // Method to complete a quest
                    getActiveJourneys: this.getActiveJourneys,
                    activateJourney: this.activateJourney,
                    completeQuest: this.completeQuest,
                    completeSubmittedQuest: this.completeSubmittedQuest,
                    completeAIGeneratedUserQuest: this.completeAIGeneratedUserQuest,
                    checkThirdJourney: this.checkThirdJourney,
                    getFeaturedQuests: this.getFeaturedQuests,
                    getHiddenQuests: this.getHiddenQuests,
                    hideQuest: this.hideQuest,
                    unhideQuest: this.unhideQuest,
                    insertHiddenQuestInPlace: this.insertHiddenQuestInPlace,
                    getUserQuests: this.getUserQuests,
                    getAIGeneratedQuests: this.getAIGeneratedQuests,
                    generateNewAIQuests: this.generateNewAIQuests, 
                    getPlaylistQuests: this.getPlaylistQuests,
                    getSharedQuests: this.getSharedQuests,

                    getCreatedJourneys: this.getCreatedJourneys,
                    getFavouriteJourneys: this.getFavouriteJourneys,


                    getActiveQuests: this.getActiveQuests,
                    activateQuest: this.activateQuest,

                    addToPlaylist: this.addToPlaylist,
                    removeFromPlaylist: this.removeFromPlaylist,
                    dropJourney: this.dropJourney,
                    checkCompleteJourney: this.checkCompleteJourney,
                    finishJourney: this.finishJourney,
                    addUserSubmittedQuest: this.addUserSubmittedQuest,
                    deleteUserSubmittedQuest: this.deleteUserSubmittedQuest,
                    deleteUserSubmittedJourney: this.deleteUserSubmittedJourney,
                    addSharedQuest: this.addSharedQuest,

                    addToFavouriteJourneys: this.addToFavouriteJourneys,
                    removeFromFavouriteJourneys: this.removeFromFavouriteJourneys,

                    // methods to submit user-defined quest / journey
                    uploadJourney: this.uploadJourney,
                    newQuest: this.newQuest,
                    updateJourney: this.updateJourney,
                    updateQuest: this.updateQuest,

                    // Alerts
                    displayNoConnectionAlert: this.displayNoConnectionAlert,
                    displayInvalidInfoAlert: this.displayInvalidInfoAlert,
                    WrongPasswordAlert: this.WrongPasswordAlert,
                    registerFailAlert: this.registerFailAlert,
                    registerSuccessAlert: this.registerSuccessAlert,
                    buddyRequestSuccessAlert: this.buddyRequestSuccessAlert,
                    SameNameAlert: this.SameNameAlert,
                    nowBuddiesAlert: this.nowBuddiesAlert,
                    noUserAlert: this.noUserAlert,
                    alreadyBuddyRequestSuccessAlert: this.alreadyBuddyRequestSuccessAlert,

                    fetchBuddyRequest: this.fetchBuddyRequest,
                    fetchBuddy: this.fetchBuddy,
                    fetchBuddyByUsername: this.fetchBuddyByUsername,
                    fetchAllUsers: this.fetchAllUsers,
                    fetchUserByUsername: this.fetchUserByUsername,

                    //Messages
                    getChats: this.getChats,
                    getAllChatMessages: this.getAllChatMessages,
                    getAllChatLastAccessTimes: this.getAllChatLastAccessTimes,
                    updateChatLastAccessTime: this.updateChatLastAccessTime,
                    getAllChatMetadata: this.getAllChatMetadata,
                    getNumUnreadMessages: this.getNumUnreadMessages,
                    getMostRecentMessageTime: this.getMostRecentMessageTime,
                    sendMessage: this.sendMessage,
                    sendSystemMessage: this.sendSystemMessage,
                    sendQuestShareMessage: this.sendQuestShareMessage,
                    sendSharedQuestMessage: this.sendSharedQuestMessage,
                    sendQuestSuccessMessage: this.sendQuestSuccessMessage,
                    sendQuestResponseMessage: this.sendQuestResponseMessage,
                    sendSharedSubmittedQuestMessage: this.sendSharedSubmittedQuestMessage,
                    sendSubmittedQuestSuccessMessage:
                    this.sendSubmittedQuestSuccessMessage,
                    sendSubmittedQuestResponseMessage:
                    this.sendSubmittedQuestResponseMessage,
                    sendSharedAIGeneratedUserQuestMessage:
                    this.sendSharedAIGeneratedUserQuestMessage,
                    sendAIGeneratedUserQuestSuccessMessage:
                    this.sendAIGeneratedUserQuestSuccessMessage,
                    sendAIGeneratedUserQuestResponseMessage:
                    this.sendAIGeneratedUserQuestResponseMessage,
                    createChat: this.createChat,
                    deleteChat: this.deleteChat,
                    renameChat: this.renameChat,
                    uploadChatProfilePicture: this.uploadChatProfilePicture,
                    removeChatProfilePicture: this.removeChatProfilePicture,
                    addMemberToChat: this.addMemberToChat,
                    removeMemberFromChat: this.removeMemberFromChat,
                    getChatMembers: this.getChatMembers,
                    makeChatAdmin: this.makeChatAdmin,
                    removeChatAdmin: this.removeChatAdmin,
                    clearChatMessages: this.clearChatMessages,

                    // Chatbot
                    getAllAIChatbotMessages: this.getAllAIChatbotMessages,
                    sendAIChatbotMessage: this.sendAIChatbotMessage,
                    clearAIChatbotMessages: this.clearAIChatbotMessages,


                    //Quest history
                    fetchQuestHistory: this.fetchQuestHistory,

                    //Send random buddy requests
                    sendRandomNonBuddyRequest: this.sendRandomNonBuddyRequest,

                    // Methods for User Statistics
                    getMostCompletedQuests: this.getMostCompletedQuests,
                    getAvgRating: this.getAvgRating,

                    // Methods for Achievements
                    getAllAchievements: this.getAllAchievements,

                    getUserProfileByUsername: this.getUserProfileByUsername,
                    removeBuddy: this.removeBuddy,
                }}
            >
                {this.props.children}
            </NetworkContext.Provider>
        );
    }
}
