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

// Pronouns (PR #92), on the redesigned Edit profile and buddy profile.
describe("Edit profile pronouns", () => {
    const addPronoun = (text) => {
        fireEvent.changeText(screen.getByLabelText("New pronoun"), text);
        fireEvent(screen.getByLabelText("New pronoun"), "submitEditing");
    };

    it("shows each pronoun as a chip that can be removed", async () => {
        editProfile({pronouns: ["they", "them"]});
        expect(screen.getByText("they")).toBeTruthy();
        fireEvent.press(screen.getByLabelText("Remove they"));
        expect(screen.queryByText("they")).toBeNull();
        expect(screen.getByText("them")).toBeTruthy();
    });

    it("limits a pronoun to 10 characters", () => {
        editProfile();
        expect(screen.getByLabelText("New pronoun").props.maxLength).toBe(10);
    });

    it("adds a trimmed pronoun and clears the box, with Add or the keyboard", () => {
        editProfile();
        addPronoun("  they ");
        expect(screen.getByText("they")).toBeTruthy();
        expect(screen.getByLabelText("New pronoun").props.value).toBe("");
        fireEvent.changeText(screen.getByLabelText("New pronoun"), "them");
        fireEvent.press(screen.getByLabelText("Add pronoun"));
        expect(screen.getByText("them")).toBeTruthy();
    });

    it("ignores an empty pronoun and skips a repeat, ignoring case", () => {
        editProfile({pronouns: ["they"]});
        addPronoun("   ");
        addPronoun("THEY");
        expect(screen.queryByText("THEY")).toBeNull();
        expect(screen.getAllByText("they")).toHaveLength(1);
    });

    it("rejects a pronoun with a slash and explains why", () => {
        editProfile();
        addPronoun("he/him");
        expect(screen.queryByText("he/him")).toBeNull();
        expect(screen.getByText("Add each pronoun on its own, without “/”.")).toBeTruthy();
    });

    it("locks the box at 4 pronouns", () => {
        editProfile({pronouns: ["a", "b", "c", "d"]});
        expect(screen.getByLabelText("New pronoun").props.editable).toBe(false);
        expect(screen.getByLabelText("New pronoun").props.placeholder).toBe("That’s the most you can add (4)");
    });

    it("saves the pronouns when they changed", async () => {
        const {network} = editProfile({pronouns: ["he"]});
        addPronoun("him");
        await save();
        expect(network.setPronouns).toHaveBeenCalledWith(["he", "him"]);
        expect(network.getUserMeta).toHaveBeenCalled();
    });

    it("doesn't save the pronouns when they didn't change", async () => {
        const {network} = editProfile({pronouns: ["he"]});
        await save();
        expect(network.setPronouns).not.toHaveBeenCalled();
    });

    it("shows the server's error, or a connection error, instead of failing silently", async () => {
        const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
        editProfile({}, {setPronouns: jest.fn().mockResolvedValue({error: "You can add up to 4 pronouns."})});
        addPronoun("they");
        await save();
        expect(alert).toHaveBeenCalledWith("Some changes weren’t saved", "You can add up to 4 pronouns.");
        screen.unmount();
        alert.mockClear();
        editProfile({}, {setPronouns: jest.fn().mockResolvedValue(null)});
        addPronoun("they");
        await save();
        expect(alert).toHaveBeenCalledWith("Some changes weren’t saved",
            "Couldn’t save your pronouns. Check your connection and try again.");
        alert.mockRestore();
    });
});

describe("Buddy profile pronouns", () => {
    it("shows a buddy's pronouns next to their username", async () => {
        friendProfile({pronouns: ["they", "them"]});
        expect(await screen.findByText(/@sam · they\/them/)).toBeTruthy();
        expect(screen.getByLabelText("@sam, Pronouns: they, them")).toBeTruthy();
    });

    it("shows no pronouns when there are none, or on an older profile without the field", async () => {
        friendProfile({pronouns: []});
        expect(await screen.findByText("@sam")).toBeTruthy();
        screen.unmount();
        friendProfile({});
        expect(await screen.findByText("@sam")).toBeTruthy();
    });
});

describe("setPronouns", () => {
    let provider;
    const originalFetch = global.fetch;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        fakeSetState(provider);
        provider.state = {...provider.state, token: "abc123", userInfo: {firstname: "Pat", pronouns: ["he"]}};
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("sends the list and stores the pronouns the server saved", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({pronouns: ["they", "them"]})});
        await provider.setPronouns(["  they ", "them", "THEM"]);
        const body = JSON.parse(global.fetch.mock.calls[0][1].body);
        expect(body.pronouns).toEqual(["  they ", "them", "THEM"]);
        expect(provider.state.userInfo.pronouns).toEqual(["they", "them"]);
        expect(provider.state.userInfo.firstname).toBe("Pat");
    });

    it("keeps the old pronouns when the server rejects the new ones", async () => {
        global.fetch = jest.fn().mockResolvedValue({
            ok: false,
            json: async () => ({error: "You can add up to 4 pronouns."}),
        });
        const result = await provider.setPronouns(["a", "b", "c", "d", "e"]);
        expect(result.error).toBe("You can add up to 4 pronouns.");
        expect(provider.state.userInfo.pronouns).toEqual(["he"]);
    });

    it("returns null when the request can't reach the server", async () => {
        global.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
        const result = await provider.setPronouns(["they"]);
        expect(result).toBeNull();
        expect(provider.state.userInfo.pronouns).toEqual(["he"]);
    });
});
