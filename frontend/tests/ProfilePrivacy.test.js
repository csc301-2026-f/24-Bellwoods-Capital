import React from "react";
import {Alert} from "react-native";
import {render, fireEvent} from "@testing-library/react-native";
import {Provider as PaperProvider} from "react-native-paper";
import Profile from "../screens/Profile";
import Settings from "../screens/reminders/Settings";
import {NetworkContextProvider} from "../contexts/Networking";

jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.mock("expo-notifications", () => ({
    addPushTokenListener: jest.fn(),
    scheduleNotificationAsync: jest.fn(),
    cancelScheduledNotificationAsync: jest.fn(),
    getPermissionsAsync: jest.fn(async () => ({status: "granted"})),
    requestPermissionsAsync: jest.fn(async () => ({status: "granted"})),
}));
jest.mock("expo-device", () => ({isDevice: false}));
jest.mock("@expo/vector-icons", () => ({
    MaterialIcons: "MaterialIcons",
    Ionicons: "Ionicons",
    FontAwesome: "FontAwesome",
}));
jest.mock("react-native-vector-icons/FontAwesome5", () => ({__esModule: true, default: "Icon"}));
jest.mock("react-native-vector-icons/MaterialCommunityIcons", () => ({__esModule: true, default: "Icon"}));

// Lets us call a component's methods without rendering it: setState just merges into this.state
function fakeSetState(component) {
    component.setState = (update) => {
        const changes = typeof update === "function" ? update(component.state, component.props) : update;
        component.state = {...component.state, ...changes};
    };
}

describe("setProfilePrivacy", () => {
    let provider;
    const originalFetch = global.fetch;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        fakeSetState(provider);
        provider.state = {...provider.state, token: "abc123", userInfo: {firstname: "Pat", is_private: false}};
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("sends the new setting and stores what the server saved", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({is_private: true})});
        await provider.setProfilePrivacy(true);
        expect(global.fetch.mock.calls[0][0]).toBe("http://backend.test/api/auth/set-profile-privacy/");
        expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({is_private: true});
        expect(provider.state.userInfo.is_private).toBe(true);
        expect(provider.state.userInfo.firstname).toBe("Pat");
    });

    it("keeps the old setting when the server rejects the change", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: false, json: async () => ({error: "is_private must be bool."})});
        const result = await provider.setProfilePrivacy(true);
        expect(result.error).toBe("is_private must be bool.");
        expect(provider.state.userInfo.is_private).toBe(false);
    });

    it("returns null when the request can't reach the server", async () => {
        global.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
        const result = await provider.setProfilePrivacy(true);
        expect(result).toBeNull();
        expect(provider.state.userInfo.is_private).toBe(false);
    });
});

describe("getUserMeta privacy", () => {
    let provider;
    const originalFetch = global.fetch;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        fakeSetState(provider);
        provider.state = {...provider.state, token: "abc123"};
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("stores whether the profile is private", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({firstname: "Pat", is_private: true})});
        await provider.getUserMeta();
        expect(provider.state.userInfo.is_private).toBe(true);
    });

    it("treats a profile as public when the server doesn't say", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({firstname: "Pat"})});
        await provider.getUserMeta();
        expect(provider.state.userInfo.is_private).toBe(false);
    });
});

describe("Settings Private Profile switch", () => {
    let context;

    function createSettings() {
        const settings = new Settings({});
        fakeSetState(settings);
        settings.context = context;
        return settings;
    }

    function renderSettings(settings) {
        return render(<PaperProvider>{settings.render()}</PaperProvider>);
    }

    beforeEach(() => {
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
        context = {
            userInfo: {is_private: false},
            setProfilePrivacy: jest.fn().mockResolvedValue({is_private: true}),
        };
    });

    afterEach(() => {
        Alert.alert.mockRestore();
    });

    it("shows the saved setting", () => {
        context.userInfo.is_private = true;
        const {getByLabelText} = renderSettings(createSettings());
        expect(getByLabelText("Private profile").props.value).toBe(true);
    });

    it("shows the profile as public when the setting hasn't loaded yet", () => {
        context.userInfo = {};
        const {getByLabelText} = renderSettings(createSettings());
        expect(getByLabelText("Private profile").props.value).toBe(false);
    });

    it("explains what a private profile hides", () => {
        const {getByText} = renderSettings(createSettings());
        expect(getByText("Only your friends can see your level, stats and achievements.")).toBeTruthy();
    });

    it("flipping the switch saves the new setting", () => {
        const settings = createSettings();
        const {getByLabelText} = renderSettings(settings);
        fireEvent(getByLabelText("Private profile"), "valueChange", true);
        expect(context.setProfilePrivacy).toHaveBeenCalledWith(true);
    });

    it("shows the new value and locks the switch while saving", () => {
        context.setProfilePrivacy = jest.fn(() => new Promise(() => {}));
        const settings = createSettings();
        settings.toggleProfilePrivacy(true);
        const {getByLabelText} = renderSettings(settings);
        expect(getByLabelText("Private profile").props.value).toBe(true);
        expect(getByLabelText("Private profile").props.disabled).toBe(true);
    });

    it("ignores another flip while a save is in progress", () => {
        context.setProfilePrivacy = jest.fn(() => new Promise(() => {}));
        const settings = createSettings();
        settings.toggleProfilePrivacy(true);
        settings.toggleProfilePrivacy(false);
        expect(context.setProfilePrivacy).toHaveBeenCalledTimes(1);
    });

    it("goes back to the saved value after a successful save", async () => {
        const settings = createSettings();
        await settings.toggleProfilePrivacy(true);
        expect(settings.state.privacyChangeInProgress).toBeNull();
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it("flips back and shows a connection error when the save fails", async () => {
        context.setProfilePrivacy.mockResolvedValue(null);
        const settings = createSettings();
        await settings.toggleProfilePrivacy(true);
        const {getByLabelText} = renderSettings(settings);
        expect(getByLabelText("Private profile").props.value).toBe(false);
        expect(Alert.alert).toHaveBeenCalledWith("Error", expect.stringContaining("Couldn't update your privacy setting"));
    });

    it("shows the server's error message when the change is rejected", async () => {
        context.setProfilePrivacy.mockResolvedValue({error: "is_private must be bool."});
        const settings = createSettings();
        await settings.toggleProfilePrivacy(true);
        expect(Alert.alert).toHaveBeenCalledWith("Error", "is_private must be bool.");
    });
});

describe("Friend profile privacy", () => {
    function renderFriendProfile(friendProfile, isFriend = false) {
        const profile = new Profile({navigation: {navigate: jest.fn()}, route: {params: {username: friendProfile.username}}});
        fakeSetState(profile);
        profile.context = {username: "me"};
        profile.state = {...profile.state, isFriendProfile: true, loading: false, friendProfile, isFriend};
        return render(<PaperProvider>{profile.render()}</PaperProvider>);
    }

    // What the backend sends a stranger for a private profile
    const lockedProfile = {
        username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null, is_private: true,
        bio: "I love hiking", pronouns: ["she", "her"],
    };
    const fullProfile = {
        username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null,
        level: 3, xp_carryover: 20, bio: "I love hiking", pronouns: ["she", "her"],
    };

    it("shows a locked message on a private profile", () => {
        const {getByText} = renderFriendProfile(lockedProfile);
        expect(getByText("This profile is private")).toBeTruthy();
        expect(getByText("Add Ann as a friend to see their level, stats and achievements.")).toBeTruthy();
    });

    it("still shows who the user is on a private profile", () => {
        const {getByText} = renderFriendProfile(lockedProfile);
        expect(getByText("Ann Lee")).toBeTruthy();
        expect(getByText("@hiker")).toBeTruthy();
    });

    it("still shows the bio and pronouns on a private profile", () => {
        const {getByText} = renderFriendProfile(lockedProfile);
        expect(getByText("I love hiking")).toBeTruthy();
        expect(getByText("she/her")).toBeTruthy();
    });

    it("hides the level, stats and achievements on a private profile", () => {
        const {queryByText} = renderFriendProfile(lockedProfile);
        expect(queryByText(/Level/)).toBeNull();
        expect(queryByText("Stats")).toBeNull();
        expect(queryByText("Achievements")).toBeNull();
        expect(queryByText("Public Quests")).toBeNull();
    });

    it("still lets you send a friend request to a private profile", () => {
        const {getByText} = renderFriendProfile(lockedProfile);
        expect(getByText(/Send Friend/)).toBeTruthy();
    });

    it("shows a friend's private profile in full", () => {
        const {getByText, queryByText} = renderFriendProfile({...fullProfile, is_private: true}, true);
        expect(queryByText("This profile is private")).toBeNull();
        expect(getByText("I love hiking")).toBeTruthy();
        expect(getByText("Level 3")).toBeTruthy();
    });

    it("shows a public profile in full", () => {
        const {getByText, queryByText} = renderFriendProfile({...fullProfile, is_private: false});
        expect(queryByText("This profile is private")).toBeNull();
        expect(getByText("Achievements")).toBeTruthy();
    });
});
