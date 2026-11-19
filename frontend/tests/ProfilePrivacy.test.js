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

const REJECTED = "profile_visibility must be public, buddies or only_me.";

// Profile visibility: public, buddies only (PR #97) or only you (issue #102), on Settings and the buddy profile.
describe("setProfilePrivacy", () => {
    let provider;
    const originalFetch = global.fetch;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        fakeSetState(provider);
        provider.state = {...provider.state, token: "abc123", userInfo: {firstname: "Pat", profile_visibility: "public"}};
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("sends the new setting and stores what the server saved", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({profile_visibility: "only_me"})});
        await provider.setProfilePrivacy("only_me");
        expect(global.fetch.mock.calls[0][0]).toBe("http://backend.test/api/auth/set-profile-privacy/");
        expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({profile_visibility: "only_me"});
        expect(provider.state.userInfo.profile_visibility).toBe("only_me");
        expect(provider.state.userInfo.firstname).toBe("Pat");
    });

    it("keeps the old setting when the server rejects the change", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: false, json: async () => ({error: REJECTED})});
        const result = await provider.setProfilePrivacy("buddies");
        expect(result.error).toBe(REJECTED);
        expect(provider.state.userInfo.profile_visibility).toBe("public");
    });

    it("returns null when the request can't reach the server", async () => {
        global.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
        const result = await provider.setProfilePrivacy("buddies");
        expect(result).toBeNull();
        expect(provider.state.userInfo.profile_visibility).toBe("public");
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

    it("stores who can see the profile", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({firstname: "Pat", profile_visibility: "buddies"})});
        await provider.getUserMeta();
        expect(provider.state.userInfo.profile_visibility).toBe("buddies");
    });

    it("treats a profile as public when the server doesn't say", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({firstname: "Pat"})});
        await provider.getUserMeta();
        expect(provider.state.userInfo.profile_visibility).toBe("public");
    });
});

describe("Settings private profile", () => {
    const renderSettings = (extra = {}) => {
        const network = {
            userInfo: {profile_visibility: "public"},
            getStreakReminderSettings: jest.fn().mockResolvedValue({enabled: true, time: "09:00:00"}),
            getUserEmail: jest.fn().mockResolvedValue("me@example.com"),
            getUserMeta: jest.fn().mockResolvedValue({}),
            setProfilePrivacy: jest.fn().mockResolvedValue({profile_visibility: "buddies"}),
            ...extra,
        };
        renderScreen(SettingsScreen, {network});
        return network;
    };
    const toggle = () => screen.getByRole("switch", {name: "Private profile"});
    const picker = () => screen.queryByRole("button", {name: /^Who can see your profile: /});

    it("shows the saved setting and loads it on open", async () => {
        const network = renderSettings({userInfo: {profile_visibility: "buddies"}});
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

    it("turns private on as buddies only, showing it and locking the switch while saving", async () => {
        const network = renderSettings({setProfilePrivacy: jest.fn(() => new Promise(() => {}))});
        await act(async () => {});
        fireEvent.press(toggle());
        expect(network.setProfilePrivacy).toHaveBeenCalledWith("buddies");
        expect(toggle().props.accessibilityState).toEqual({checked: true, disabled: true});
        fireEvent.press(toggle());
        expect(network.setProfilePrivacy).toHaveBeenCalledTimes(1);
    });

    it("turns private off as public, even from only you", async () => {
        const network = renderSettings({userInfo: {profile_visibility: "only_me"}});
        await act(async () => {});
        await act(async () => { fireEvent.press(toggle()); });
        expect(network.setProfilePrivacy).toHaveBeenCalledWith("public");
    });

    it("flips back and explains when the save fails", async () => {
        renderSettings({setProfilePrivacy: jest.fn().mockResolvedValue(null)});
        await act(async () => {});
        await act(async () => { fireEvent.press(toggle()); });
        expect(toggle().props.accessibilityState.checked).toBe(false);
        expect(screen.getByText(/Couldn’t update your privacy setting/)).toBeTruthy();
    });

    it("shows the server's error when the change is rejected", async () => {
        renderSettings({setProfilePrivacy: jest.fn().mockResolvedValue({error: REJECTED})});
        await act(async () => {});
        await act(async () => { fireEvent.press(toggle()); });
        expect(screen.getByText(REJECTED)).toBeTruthy();
    });

    it("only offers who can see your profile once it's private", async () => {
        renderSettings();
        await act(async () => {});
        expect(picker()).toBeNull();
    });

    it("lets you choose only you, and says so", async () => {
        const network = renderSettings({userInfo: {profile_visibility: "buddies"},
            setProfilePrivacy: jest.fn(() => new Promise(() => {}))});
        await act(async () => {});
        expect(picker().props.accessibilityLabel).toBe("Who can see your profile: Buddies only");
        fireEvent.press(picker());
        fireEvent.press(await screen.findByRole("radio", {name: /Only you/}));
        expect(network.setProfilePrivacy).toHaveBeenCalledWith("only_me");
        expect(screen.getByText("Only you can see your level, stats and achievements.")).toBeTruthy();
    });

    it("doesn't save again when you pick the option that's already chosen", async () => {
        const network = renderSettings({userInfo: {profile_visibility: "buddies"}});
        await act(async () => {});
        fireEvent.press(picker());
        fireEvent.press(await screen.findByRole("radio", {name: /Buddies only/}));
        expect(network.setProfilePrivacy).not.toHaveBeenCalled();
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
    // What the backend sends when you can't see the full profile.
    const lockedProfile = (visibility) => ({
        username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null, profile_visibility: visibility,
        bio: "I love hiking", pronouns: ["she", "her"],
    });
    const fullProfile = {
        username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null,
        level: 3, xp_carryover: 20, bio: "I love hiking", pronouns: ["she", "her"], achievements: [], public_quests: [],
    };

    it("shows who they are, and a locked message, on a buddies-only profile", async () => {
        renderProfile(lockedProfile("buddies"));
        expect(await screen.findByText("This profile is private")).toBeTruthy();
        expect(screen.getByText("Add Ann as a buddy to see their level, stats and achievements.")).toBeTruthy();
        expect(screen.getByText("Ann Lee")).toBeTruthy();
        expect(screen.getByText("@hiker · she/her")).toBeTruthy();
        expect(screen.getByText("I love hiking")).toBeTruthy();
    });

    it("hides the level, stats, achievements and public quests on a private profile", async () => {
        renderProfile(lockedProfile("buddies"));
        await screen.findByText("This profile is private");
        expect(screen.queryByText("Level")).toBeNull();
        expect(screen.queryByText("Achievements")).toBeNull();
        expect(screen.queryByText("Public quests")).toBeNull();
    });

    it("still lets you add a private profile as a buddy", async () => {
        renderProfile(lockedProfile("buddies"));
        expect(await screen.findByText("Add buddy")).toBeTruthy();
    });

    it("says an only-you profile is kept to themselves, without suggesting adding them", async () => {
        renderProfile(lockedProfile("only_me"));
        expect(await screen.findByText("This profile is private")).toBeTruthy();
        expect(screen.getByText("Ann keeps their level, stats and achievements to themselves.")).toBeTruthy();
        expect(screen.queryByText(/as a buddy to see/)).toBeNull();
    });

    it("shows a buddy the same locked view on an only-you profile", async () => {
        renderProfile(lockedProfile("only_me"), true);
        expect(await screen.findByText("Ann keeps their level, stats and achievements to themselves.")).toBeTruthy();
        expect(screen.getByText("Message")).toBeTruthy();
        expect(screen.queryByText("Achievements")).toBeNull();
    });

    it("shows a buddy's buddies-only profile in full", async () => {
        renderProfile({...fullProfile, profile_visibility: "buddies"}, true);
        expect(await screen.findByText("Achievements")).toBeTruthy();
        expect(screen.queryByText("This profile is private")).toBeNull();
        expect(screen.getByText("Level")).toBeTruthy();
    });

    it("shows a public profile in full", async () => {
        renderProfile({...fullProfile, profile_visibility: "public"});
        expect(await screen.findByText("Achievements")).toBeTruthy();
        expect(screen.queryByText("This profile is private")).toBeNull();
    });
});