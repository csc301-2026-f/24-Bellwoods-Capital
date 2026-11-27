import {screen} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.useRealTimers();

// A profile's stats and achievements come from the server, worked out the same way as your own You screen (issue #138).
// The server sends all 12 achievements in the same shape as the Achievements screen gets them.
const firstStep = {title: "The First Step", description: "Complete 1 quest", progress: 1, threshold: 1};
const questTaker = {title: "Quest Taker", description: "Complete 5 quests", progress: 2, threshold: 5};

const renderProfile = () => renderScreen(ProfileScreen, {
    params: {username: "hiker"},
    network: {
        username: "me", buddies: [],
        fetchUserByUsername: jest.fn().mockResolvedValue({
            username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null, profile_visibility: "public",
            level: 3, xp_carryover: 7, num_quests_completed: 12, monthly_xp: 45, bio: "", pronouns: [],
            achievements: [firstStep, questTaker], public_quests: [],
        }),
        fetchBuddyByUsername: jest.fn().mockResolvedValue(null),
    },
});

it("shows how many quests they've done and their XP this month", async () => {
    renderProfile();
    expect(await screen.findByText("12")).toBeTruthy();
    expect(screen.getByText("45")).toBeTruthy();
    // xp_carryover is XP toward their next level, so it isn't shown as either stat
    expect(screen.queryByText("7")).toBeNull();
});

it("shows every achievement, with progress on the ones they haven't earned yet", async () => {
    renderProfile();
    expect(await screen.findByText("The First Step")).toBeTruthy();
    expect(screen.getByText("Quest Taker")).toBeTruthy();
    expect(screen.getByText("2 / 5")).toBeTruthy();
});