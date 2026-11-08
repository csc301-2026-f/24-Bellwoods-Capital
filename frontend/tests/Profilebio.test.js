import React from "react";
import {Alert} from "react-native";
import {act, fireEvent, screen, waitFor} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import {NetworkContextProvider} from "../contexts/Networking";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.useRealTimers();

// Lets us call the provider's methods without rendering it: setState just merges into this.state.
function fakeSetState(component) {
    component.setState = (update) => {
        const changes = typeof update === "function" ? update(component.state, component.props) : update;
        component.state = {...component.state, ...changes};
    };
}

// Edit profile is the Profile screen for yourself (no username param).
const editProfile = (userInfo = {}, extra = {}) => {
    const network = {
        username: "me", userInfo: {firstname: "Pat", lastname: "Lee", ...userInfo},
        getUserEmail: jest.fn().mockResolvedValue("me@example.com"),
        getUserMeta: jest.fn().mockResolvedValue({}),
        setBio: jest.fn().mockResolvedValue({bio: "x"}), setPronouns: jest.fn().mockResolvedValue({pronouns: []}),
        ...extra,
    };
    return {...renderScreen(ProfileScreen, {network}), network};
};
const save = async () => {
    await act(async () => { fireEvent.press(screen.getByText("Save changes")); });
};

// Someone else's profile.
const friendProfile = (person) => renderScreen(ProfileScreen, {
    params: {username: "sam"},
    network: {
        username: "me", buddies: [],
        fetchUserByUsername: jest.fn().mockResolvedValue({username: "sam", firstname: "Sam", lastname: "Ray", ...person}),
        getUserAchievements: jest.fn().mockResolvedValue([]), getAllAchievements: jest.fn().mockResolvedValue([]),
        fetchBuddy: jest.fn().mockResolvedValue([]), fetchBuddyByUsername: jest.fn().mockResolvedValue(null),
        fetchUserQuestHistory: jest.fn().mockResolvedValue([]),
    },
});

// Bio (PR #78), on the redesigned Edit profile and buddy profile.
describe("Edit profile bio", () => {
    it("shows how many characters the bio has out of 150, and stops at 150", () => {
        editProfile({bio: "hello"});
        expect(screen.getByText("5 / 150")).toBeTruthy();
        expect(screen.getByDisplayValue("hello").props.maxLength).toBe(150);
        fireEvent.changeText(screen.getByDisplayValue("hello"), "hello there");
        expect(screen.getByText("11 / 150")).toBeTruthy();
    });

    it("saves the bio and refreshes the profile", async () => {
        const {network} = editProfile({bio: "old"});
        fireEvent.changeText(screen.getByDisplayValue("old"), "new bio");
        await save();
        expect(network.setBio).toHaveBeenCalledWith("new bio");
        expect(network.getUserMeta).toHaveBeenCalled();
    });

    it("shows the server's error, or a connection error, instead of failing silently", async () => {
        const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
        editProfile({bio: "old"}, {setBio: jest.fn().mockResolvedValue({error: "Bio must be 150 characters or fewer."})});
        fireEvent.changeText(screen.getByDisplayValue("old"), "new");
        await save();
        expect(alert).toHaveBeenCalledWith("Some changes weren’t saved", "Bio must be 150 characters or fewer.");
        screen.unmount();
        alert.mockClear();
        editProfile({bio: "old"}, {setBio: jest.fn().mockResolvedValue(null)});
        fireEvent.changeText(screen.getByDisplayValue("old"), "new");
        await save();
        expect(alert).toHaveBeenCalledWith("Some changes weren’t saved",
            "Couldn’t save your bio. Check your connection and try again.");
        alert.mockRestore();
    });
});

describe("Buddy profile bio", () => {
    it("shows a buddy's bio on their profile", async () => {
        friendProfile({bio: "I like walks"});
        expect(await screen.findByText("I like walks")).toBeTruthy();
    });

    it("shows no About card when they haven't written one", async () => {
        friendProfile({bio: ""});
        await screen.findByText("@sam");
        expect(screen.queryByText("About")).toBeNull();
    });
});

describe("setBio", () => {
    let provider;
    const originalFetch = global.fetch;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        fakeSetState(provider);
        provider.state = {...provider.state, token: "abc123", userInfo: {firstname: "Bio", bio: "old bio"}};
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("stores the bio the server saved, not the raw input", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({bio: "  hi"})});
        await provider.setBio("  hi   ");
        expect(provider.state.userInfo.bio).toBe("  hi");
        expect(provider.state.userInfo.firstname).toBe("Bio");
    });

    it("keeps the old bio when the server rejects the new one", async () => {
        global.fetch = jest.fn().mockResolvedValue({
            ok: false,
            json: async () => ({error: "Bio must be 150 characters or fewer."}),
        });
        const result = await provider.setBio("a".repeat(151));
        expect(result.error).toBe("Bio must be 150 characters or fewer.");
        expect(provider.state.userInfo.bio).toBe("old bio");
    });

    it("returns null when the request can't reach the server", async () => {
        global.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
        const result = await provider.setBio("hello");
        expect(result).toBeNull();
        expect(provider.state.userInfo.bio).toBe("old bio");
    });
});
