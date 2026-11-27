import {fireEvent, screen} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import YouScreen from "../screens/you/YouScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.useRealTimers();

// Tapping yourself shows your profile the way your buddies see it, instead of the edit page (issue #143).
const walk = {id: 7, name: "Morning walk", estimated_time: 20, difficulty: 2, instructions: "", access: 1};

const renderOwnProfile = (extra = {}) => renderScreen(ProfileScreen, {
    params: {username: "me"},
    network: {
        username: "me", buddies: [],
        fetchUserByUsername: jest.fn().mockResolvedValue({
            username: "me", firstname: "Sam", lastname: "Lee", profile_picture: null, profile_visibility: "buddies",
            level: 3, xp_carryover: 0, num_quests_completed: 4, monthly_xp: 30, bio: "", pronouns: [],
            achievements: [], public_quests: [walk], favourite_quests: [], ...extra,
        }),
        fetchBuddyByUsername: jest.fn().mockResolvedValue(null),
    },
});

it("shows your own profile the way your buddies see it", async () => {
    renderOwnProfile();
    expect(await screen.findByText("This is how your buddies see your profile.")).toBeTruthy();
    expect(screen.getByRole("tab", {name: "Achievements"})).toBeTruthy();
    expect(screen.queryByText("Add buddy")).toBeNull();
    expect(screen.queryByText("Message")).toBeNull();
});

it("says when only you can see your profile", async () => {
    renderOwnProfile({profile_visibility: "only_me"});
    expect(await screen.findByText("Your profile is set to Only me, so others only see your name and bio.")).toBeTruthy();
});

it("opens the edit page from Edit profile", async () => {
    const {navigation} = renderOwnProfile();
    fireEvent.press(await screen.findByText("Edit profile"));
    expect(navigation.replace).toHaveBeenCalledWith("Profile");
});

it("doesn't offer to add your own quests to your library", async () => {
    renderOwnProfile();
    fireEvent.press(await screen.findByText("Quests"));
    expect(await screen.findByText("Morning walk")).toBeTruthy();
    expect(screen.queryByText("Add to my library")).toBeNull();
});

it("opens your own profile from your name on the You tab", async () => {
    const {navigation} = renderScreen(YouScreen, {
        network: {
            username: "me", fetchQuestHistory: jest.fn().mockResolvedValue([]),
            getAllAchievements: jest.fn().mockResolvedValue([]), getPlaylistQuests: jest.fn().mockResolvedValue([]),
            getUserQuests: jest.fn().mockResolvedValue([]), getHiddenQuests: jest.fn().mockResolvedValue([]),
            getUserMeta: jest.fn(), getStreak: jest.fn(), getCoins: jest.fn(),
            getSharedQuests: jest.fn().mockResolvedValue([]),
        },
    });
    fireEvent.press(await screen.findByText("@me · View profile"));
    expect(navigation.navigate).toHaveBeenCalledWith("Profile", {username: "me"});
});