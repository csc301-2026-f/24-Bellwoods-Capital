import React from "react";
import {act, fireEvent, screen} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import SettingsScreen from "../screens/you/SettingsScreen";
import {NetworkContextProvider} from "../contexts/Networking";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.useRealTimers();

// Lets us call the provider's methods without rendering it: setState just merges into this.state.
function fakeSetState(component) {
    component.setState = (update) => {
        const changes = typeof update === "function" ? update(component.state, component.props) : update;
        component.state = {...component.state, ...changes};
    };
}

// Private profiles (PR #97), on the redesigned Settings and buddy profile.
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

describe("Settings private profile switch", () => {
    const renderSettings = (extra = {}) => {
        const network = {
            userInfo: {is_private: false},
            getStreakReminderSettings: jest.fn().mockResolvedValue({enabled: true, time: "09:00:00"}),
            getUserEmail: jest.fn().mockResolvedValue("me@example.com"),
            getUserMeta: jest.fn().mockResolvedValue({}),
            setProfilePrivacy: jest.fn().mockResolvedValue({is_private: true}),
            ...extra,
        };
        renderScreen(SettingsScreen, {network});
        return network;
    };
    const toggle = () => screen.getByRole("switch", {name: "Private profile"});

    it("shows the saved setting and loads it on open", async () => {
        const network = renderSettings({userInfo: {is_private: true}});
        await act(async () => {});
        expect(toggle().props.accessibilityState.checked).toBe(true);
        expect(network.getUserMeta).toHaveBeenCalled();
    });

    it("shows the profile as public when the setting hasn't loaded yet", async () => {
        renderSettings({userInfo: {}});
        await act(async () => {});
        expect(toggle().props.accessibilityState.checked).toBe(false);
    });

    it("explains what a private profile hides", async () => {
        renderSettings();
        await act(async () => {});
        expect(screen.getByText("Only your buddies can see your level, stats and achievements.")).toBeTruthy();
    });

    it("saves the new setting, showing it and locking the switch while saving", async () => {
        const network = renderSettings({setProfilePrivacy: jest.fn(() => new Promise(() => {}))});
        await act(async () => {});
        fireEvent.press(toggle());
        expect(network.setProfilePrivacy).toHaveBeenCalledWith(true);
        expect(toggle().props.accessibilityState).toEqual({checked: true, disabled: true});
        fireEvent.press(toggle());
        expect(network.setProfilePrivacy).toHaveBeenCalledTimes(1);
    });

    it("flips back and explains when the save fails", async () => {
        renderSettings({setProfilePrivacy: jest.fn().mockResolvedValue(null)});
        await act(async () => {});
        await act(async () => { fireEvent.press(toggle()); });
        expect(toggle().props.accessibilityState.checked).toBe(false);
        expect(screen.getByText(/Couldn’t update your privacy setting/)).toBeTruthy();
    });

    it("shows the server's error when the change is rejected", async () => {
        renderSettings({setProfilePrivacy: jest.fn().mockResolvedValue({error: "is_private must be bool."})});
        await act(async () => {});
        await act(async () => { fireEvent.press(toggle()); });
        expect(screen.getByText("is_private must be bool.")).toBeTruthy();
    });
});

describe("Buddy profile privacy", () => {
    const renderProfile = (person, isBuddy = false) => renderScreen(ProfileScreen, {
        params: {username: "hiker"},
        network: {
            username: "me", buddies: [],
            fetchUserByUsername: jest.fn().mockResolvedValue(person),
            fetchBuddyByUsername: jest.fn().mockResolvedValue(isBuddy ? {username: "hiker"} : null),
        },
    });
    // What the backend sends a stranger for a private profile.
    const lockedProfile = {
        username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null, is_private: true,
        bio: "I love hiking", pronouns: ["she", "her"],
    };
    const fullProfile = {
        username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null,
        level: 3, xp_carryover: 20, bio: "I love hiking", pronouns: ["she", "her"], achievements: [], public_quests: [],
    };

    it("shows who they are, and a locked message, on a private profile", async () => {
        renderProfile(lockedProfile);
        expect(await screen.findByText("This profile is private")).toBeTruthy();
        expect(screen.getByText("Add Ann as a buddy to see their level, stats and achievements.")).toBeTruthy();
        expect(screen.getByText("Ann Lee")).toBeTruthy();
        expect(screen.getByText("@hiker · she/her")).toBeTruthy();
        expect(screen.getByText("I love hiking")).toBeTruthy();
    });

    it("hides the level, stats, achievements and public quests on a private profile", async () => {
        renderProfile(lockedProfile);
        await screen.findByText("This profile is private");
        expect(screen.queryByText("Level")).toBeNull();
        expect(screen.queryByText("Achievements")).toBeNull();
        expect(screen.queryByText("Public quests")).toBeNull();
    });

    it("still lets you add a private profile as a buddy", async () => {
        renderProfile(lockedProfile);
        expect(await screen.findByText("Add buddy")).toBeTruthy();
    });

    it("shows a buddy's private profile in full", async () => {
        renderProfile({...fullProfile, is_private: true}, true);
        expect(await screen.findByText("Achievements")).toBeTruthy();
        expect(screen.queryByText("This profile is private")).toBeNull();
        expect(screen.getByText("Level")).toBeTruthy();
    });

    it("shows a public profile in full", async () => {
        renderProfile({...fullProfile, is_private: false});
        expect(await screen.findByText("Achievements")).toBeTruthy();
        expect(screen.queryByText("This profile is private")).toBeNull();
    });
});
