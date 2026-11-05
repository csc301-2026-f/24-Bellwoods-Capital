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

describe("Edit Profile bio input", () => {
    function renderEditModal(profile) {
        return render(<PaperProvider>{profile.renderEditModal(purpleLightTheme)}</PaperProvider>);
    }

    it("shows how many characters the bio has out of 150", () => {
        const profile = createProfile({userInfo: {}}, {isEmailModalVisible: true, bioInput: "I love hiking"});
        const {getByText} = renderEditModal(profile);
        expect(getByText("13/150")).toBeTruthy();
    });

    it("stops the user from typing more than 150 characters", () => {
        const profile = createProfile({userInfo: {}}, {isEmailModalVisible: true, bioInput: ""});
        const {getByLabelText} = renderEditModal(profile);
        expect(getByLabelText("Bio").props.maxLength).toBe(150);
    });

    it("typing in the bio box updates the bio being edited", () => {
        const profile = createProfile({userInfo: {}}, {isEmailModalVisible: true, bioInput: ""});
        const {getByLabelText} = renderEditModal(profile);
        fireEvent.changeText(getByLabelText("Bio"), "hello");
        expect(profile.state.bioInput).toBe("hello");
    });
});

describe("saveBio", () => {
    let context;

    beforeEach(() => {
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
        context = {
            setBio: jest.fn().mockResolvedValue({bio: "I love hiking"}),
            getUserMeta: jest.fn(),
        };
    });

    afterEach(() => {
        Alert.alert.mockRestore();
    });

    it("saves the bio and refreshes the profile", async () => {
        const profile = createProfile(context, {bioInput: "I love hiking"});
        await profile.saveBio();
        expect(context.setBio).toHaveBeenCalledWith("I love hiking");
        expect(context.getUserMeta).toHaveBeenCalled();
        expect(Alert.alert).not.toHaveBeenCalled();
    });

    it("shows the server's error message when the bio is rejected", async () => {
        context.setBio.mockResolvedValue({error: "Bio must be 150 characters or fewer."});
        const profile = createProfile(context, {bioInput: "too long"});
        await profile.saveBio();
        expect(Alert.alert).toHaveBeenCalledWith("Error", "Bio must be 150 characters or fewer.");
        expect(context.getUserMeta).not.toHaveBeenCalled();
    });

    it("shows a connection error instead of failing silently", async () => {
        context.setBio.mockResolvedValue(null);
        const profile = createProfile(context, {bioInput: "I love hiking"});
        await profile.saveBio();
        expect(Alert.alert).toHaveBeenCalledWith("Error", expect.stringContaining("Couldn't save your bio"));
        expect(context.getUserMeta).not.toHaveBeenCalled();
    });
});

describe("setBio", () => {
    let provider;
    const originalFetch = global.fetch;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        useFakeSetState(provider);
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

describe("Friend profile bio", () => {
    const friend = {username: "hiker", firstname: "Ann", lastname: "Lee", level: 3, xp_carryover: 20};

    function renderFriendProfile(friendProfile) {
        const profile = createProfile({username: "me"}, {isFriendProfile: true, loading: false, friendProfile});
        return render(<PaperProvider>{profile.render()}</PaperProvider>);
    }

    it("shows a friend's bio on their profile", () => {
        const {getByText} = renderFriendProfile({...friend, bio: "I love hiking"});
        expect(getByText("I love hiking")).toBeTruthy();
    });

    it("shows no bio when the friend hasn't written one", () => {
        const {getByText, queryByText} = renderFriendProfile({...friend, bio: ""});
        expect(getByText("@hiker")).toBeTruthy();
        expect(queryByText("I love hiking")).toBeNull();
    });
});