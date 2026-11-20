import {fireEvent, screen} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.useRealTimers();

// The profile's sections are tabs, so it doesn't turn into one long scroll (issue #134).
const badge = {id: 1, title: "First steps", description: "Finish your first quest"};
const walk = {id: 7, name: "Morning walk", estimated_time: 20, difficulty: 2, instructions: "Walk around the block", access: 1};

const renderProfile = (person) => {
    const fetchUserByUsername = jest.fn().mockResolvedValue({
        username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null, profile_visibility: "public",
        level: 3, xp_carryover: 20, bio: "", pronouns: [], achievements: [badge], public_quests: [walk], ...person,
    });
    renderScreen(ProfileScreen, {
        params: {username: "hiker"},
        network: {username: "me", buddies: [], fetchUserByUsername, fetchBuddyByUsername: jest.fn().mockResolvedValue(null)},
    });
    return fetchUserByUsername;
};
const tab = (name) => screen.getByRole("tab", {name});

it("opens on the Achievements tab and shows only that tab", async () => {
    renderProfile();
    expect(await screen.findByText("First steps")).toBeTruthy();
    expect(tab("Achievements").props.accessibilityState.selected).toBe(true);
    expect(screen.queryByText("Morning walk")).toBeNull();
});

it("switches to the Quests tab without loading the profile again", async () => {
    const fetchUserByUsername = renderProfile();
    await screen.findByText("First steps");
    fireEvent.press(tab("Quests"));
    expect(await screen.findByText("Morning walk")).toBeTruthy();
    expect(tab("Quests").props.accessibilityState.selected).toBe(true);
    expect(screen.queryByText("First steps")).toBeNull();
    expect(fetchUserByUsername).toHaveBeenCalledTimes(1);
});

it("keeps each tab's empty message", async () => {
    renderProfile({achievements: [], public_quests: []});
    expect(await screen.findByText("No achievements yet.")).toBeTruthy();
    fireEvent.press(tab("Quests"));
    expect(await screen.findByText("No public quests yet.")).toBeTruthy();
});

it("shows no tabs on a profile that's locked for you", async () => {
    renderProfile({profile_visibility: "buddies", level: undefined, xp_carryover: undefined,
        achievements: undefined, public_quests: undefined});
    expect(await screen.findByText("This profile is private")).toBeTruthy();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
});