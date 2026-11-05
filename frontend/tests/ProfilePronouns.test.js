import React from "react";
import {Alert} from "react-native";
import {render, fireEvent} from "@testing-library/react-native";
import {Provider as PaperProvider} from "react-native-paper";
import Profile from "../screens/Profile";
import {NetworkContextProvider} from "../contexts/Networking";
import {purpleLightTheme} from "../themes/themes";

jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.mock("expo-notifications", () => ({addPushTokenListener: jest.fn()}));
jest.mock("@expo/vector-icons", () => ({
    MaterialIcons: "MaterialIcons",
    Ionicons: "Ionicons",
}));
jest.mock("react-native-vector-icons/FontAwesome5", () => ({__esModule: true, default: "Icon"}));
jest.mock("react-native-vector-icons/MaterialCommunityIcons", () => ({__esModule: true, default: "Icon"}));

// Lets us call a component's methods without rendering it: setState just merges into this.state
function useFakeSetState(component) {
    component.setState = (update) => {
        const changes = typeof update === "function" ? update(component.state, component.props) : update;
        component.state = {...component.state, ...changes};
    };
}

function createProfile(context, state = {}) {
    const profile = new Profile({navigation: {navigate: jest.fn()}, route: {params: {}}});
    useFakeSetState(profile);
    profile.context = context;
    profile.state = {...profile.state, ...state};
    return profile;
}

function renderEditModal(profile) {
    return render(<PaperProvider>{profile.renderEditModal(purpleLightTheme)}</PaperProvider>);
}

describe("Edit Profile pronouns input", () => {
    it("shows each pronoun as a chip with a count out of 4", () => {
        const profile = createProfile({userInfo: {}}, {isEmailModalVisible: true, pronounsInput: ["he", "him"]});
        const {getByText} = renderEditModal(profile);
        expect(getByText("he")).toBeTruthy();
        expect(getByText("him")).toBeTruthy();
        expect(getByText("2/4")).toBeTruthy();
    });

    it("stops the user from typing more than 10 characters in a pronoun", () => {
        const profile = createProfile({userInfo: {}}, {isEmailModalVisible: true, pronounsInput: []});
        const {getByLabelText} = renderEditModal(profile);
        expect(getByLabelText("New pronoun").props.maxLength).toBe(10);
    });

    it("typing in the pronoun box updates the pronoun being added", () => {
        const profile = createProfile({userInfo: {}}, {isEmailModalVisible: true, pronounsInput: []});
        const {getByLabelText} = renderEditModal(profile);
        fireEvent.changeText(getByLabelText("New pronoun"), "they");
        expect(profile.state.pronounTagInput).toBe("they");
    });

    it("pressing Add adds the typed pronoun", () => {
        const profile = createProfile({userInfo: {}},
            {isEmailModalVisible: true, pronounsInput: ["they"], pronounTagInput: "them"});
        const {getByLabelText} = renderEditModal(profile);
        fireEvent.press(getByLabelText("Add pronoun"));
        expect(profile.state.pronounsInput).toEqual(["they", "them"]);
    });

    it("pressing a chip's X removes that pronoun", () => {
        const profile = createProfile({userInfo: {}}, {isEmailModalVisible: true, pronounsInput: ["he", "him", "they"]});
        const {getByLabelText} = renderEditModal(profile);
        fireEvent.press(getByLabelText("Remove him"));
        expect(profile.state.pronounsInput).toEqual(["he", "they"]);
    });

    it("locks the pronoun box once there are 4 pronouns", () => {
        const profile = createProfile({userInfo: {}},
            {isEmailModalVisible: true, pronounsInput: ["he", "him", "they", "them"]});
        const {getByLabelText, getByText} = renderEditModal(profile);
        expect(getByLabelText("New pronoun").props.editable).toBe(false);
        expect(getByText("4/4")).toBeTruthy();
    });
});

describe("addPronoun", () => {
    beforeEach(() => {
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
    });

    afterEach(() => {
        Alert.alert.mockRestore();
    });

    it("trims spaces and clears the box after adding", () => {
        const profile = createProfile({userInfo: {}}, {pronounsInput: [], pronounTagInput: "  she "});
        profile.addPronoun();
        expect(profile.state.pronounsInput).toEqual(["she"]);
        expect(profile.state.pronounTagInput).toBe("");
    });

    it("ignores an empty or spaces-only pronoun", () => {
        const profile = createProfile({userInfo: {}}, {pronounsInput: ["she"], pronounTagInput: "   "});
        profile.addPronoun();
        expect(profile.state.pronounsInput).toEqual(["she"]);
    });

    it("skips a duplicate pronoun, ignoring case", () => {
        const profile = createProfile({userInfo: {}}, {pronounsInput: ["she"], pronounTagInput: "SHE"});
        profile.addPronoun();
        expect(profile.state.pronounsInput).toEqual(["she"]);
        expect(profile.state.pronounTagInput).toBe("");
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it("rejects a pronoun with a slash and explains why", () => {
        const profile = createProfile({userInfo: {}}, {pronounsInput: [], pronounTagInput: "she/her"});
        profile.addPronoun();
        expect(profile.state.pronounsInput).toEqual([]);
        expect(Alert.alert).toHaveBeenCalledWith("Error", expect.stringContaining("/"));
    });

    it("does not add a 5th pronoun", () => {
        const profile = createProfile({userInfo: {}},
            {pronounsInput: ["he", "him", "they", "them"], pronounTagInput: "xe"});
        profile.addPronoun();
        expect(profile.state.pronounsInput).toEqual(["he", "him", "they", "them"]);
    });
});

describe("Saving pronouns", () => {
    let context;

    beforeEach(() => {
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
        context = {
            userInfo: {pronouns: ["he"]},
            username: "me",
            setPronouns: jest.fn().mockResolvedValue({pronouns: ["they", "them"]}),
            getUserMeta: jest.fn(),
        };
    });

    afterEach(() => {
        Alert.alert.mockRestore();
    });

    it("saves the pronouns and refreshes the profile", async () => {
        const profile = createProfile(context, {pronounsInput: ["they", "them"]});
        await profile.savePronouns();
        expect(context.setPronouns).toHaveBeenCalledWith(["they", "them"]);
        expect(context.getUserMeta).toHaveBeenCalled();
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it("shows the server's error message when the pronouns are rejected", async () => {
        context.setPronouns.mockResolvedValue({error: "You can add up to 4 pronouns."});
        const profile = createProfile(context, {pronounsInput: ["a", "b", "c", "d"]});
        await profile.savePronouns();
        expect(Alert.alert).toHaveBeenCalledWith("Error", "You can add up to 4 pronouns.");
        expect(context.getUserMeta).not.toHaveBeenCalled();
    });

    it("shows a connection error instead of failing silently", async () => {
        context.setPronouns.mockResolvedValue(null);
        const profile = createProfile(context, {pronounsInput: ["they"]});
        await profile.savePronouns();
        expect(Alert.alert).toHaveBeenCalledWith("Error", expect.stringContaining("Couldn't save your pronouns"));
        expect(context.getUserMeta).not.toHaveBeenCalled();
    });

    // Stubs out the other saves so pressing Save only tells us about pronouns
    function pressSave(profile) {
        profile.saveNewEmail = jest.fn();
        profile.saveDisplayName = jest.fn();
        profile.saveNewUsername = jest.fn();
        profile.saveBio = jest.fn();
        profile.addPhoneNumber = jest.fn();
        profile.savePronouns = jest.fn();
        const {getByText} = renderEditModal(profile);
        fireEvent.press(getByText("Save"));
    }

    it("pressing Save saves the pronouns when they changed", () => {
        const profile = createProfile(context, {isEmailModalVisible: true, pronounsInput: ["they"]});
        pressSave(profile);
        expect(profile.savePronouns).toHaveBeenCalled();
    });

    it("pressing Save does not save the pronouns when they didn't change", () => {
        const profile = createProfile(context, {isEmailModalVisible: true, pronounsInput: ["he"]});
        pressSave(profile);
        expect(profile.savePronouns).not.toHaveBeenCalled();
    });
});

describe("setPronouns", () => {
    let provider;
    const originalFetch = global.fetch;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        useFakeSetState(provider);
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

describe("Friend profile pronouns", () => {
    const friend = {username: "hiker", firstname: "Ann", lastname: "Lee", level: 3, xp_carryover: 20};

    function renderFriendProfile(friendProfile) {
        const profile = createProfile({username: "me"}, {isFriendProfile: true, loading: false, friendProfile});
        return render(<PaperProvider>{profile.render()}</PaperProvider>);
    }

    it("shows a friend's pronouns next to their name", () => {
        const {getByText, getByLabelText} = renderFriendProfile({...friend, pronouns: ["she", "her"]});
        expect(getByText("she/her")).toBeTruthy();
        expect(getByLabelText("Pronouns: she, her")).toBeTruthy();
    });

    it("shows no pronouns when the friend hasn't set any", () => {
        const {getByText, queryByLabelText} = renderFriendProfile({...friend, pronouns: []});
        expect(getByText("@hiker")).toBeTruthy();
        expect(queryByLabelText(/Pronouns:/)).toBeNull();
    });

    it("shows no pronouns for an older profile without the field", () => {
        const {queryByLabelText} = renderFriendProfile(friend);
        expect(queryByLabelText(/Pronouns:/)).toBeNull();
    });
});