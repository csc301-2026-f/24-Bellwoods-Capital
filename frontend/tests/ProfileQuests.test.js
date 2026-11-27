import {fireEvent, screen, waitFor} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.useRealTimers();

// The quests someone made, on their profile (issue #91). The backend only sends the ones you're allowed to see.
const walk = {id: 7, name: "Morning walk", estimated_time: 20, difficulty: 2, instructions: "Walk around the block", access: 1};
const stretch = {id: 8, name: "Buddy stretch", estimated_time: 5, difficulty: null, instructions: "", access: 2};

const renderProfile = (publicQuests, network = {}) => renderScreen(ProfileScreen, {
    params: {username: "hiker"},
    network: {
        username: "me", buddies: [],
        fetchUserByUsername: jest.fn().mockResolvedValue({
            username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null, profile_visibility: "public",
            level: 3, xp_carryover: 20, bio: "", pronouns: [], achievements: [], public_quests: publicQuests,
        }),
        fetchBuddyByUsername: jest.fn().mockResolvedValue(null),
        ...network,
    },
});

// Quests are in their own tab (#134).
const openQuestsTab = async () => fireEvent.press(await screen.findByText("Quests"));

it("lists their quests with time and difficulty", async () => {
    renderProfile([walk]);
    await openQuestsTab();
    expect(await screen.findByText("Morning walk")).toBeTruthy();
    expect(screen.getByText("20 min · Easy")).toBeTruthy();
    expect(screen.getByText("Walk around the block")).toBeTruthy();
});

it("says which quests only their buddies can see", async () => {
    renderProfile([stretch]);
    await openQuestsTab();
    expect(await screen.findByText("5 min · Buddies only")).toBeTruthy();
});

it("adds a quest to your library", async () => {
    const addSharedQuest = jest.fn().mockResolvedValue({success: "successfully added"});
    renderProfile([walk], {addSharedQuest});
    await openQuestsTab();
    fireEvent.press(await screen.findByText("Add to my library"));
    await waitFor(() => expect(addSharedQuest).toHaveBeenCalledWith(7));
    expect(await screen.findByText("Added to your library. You can find it in You → Shared quests.")).toBeTruthy();
});

it("says so when they have no quests you can see", async () => {
    renderProfile([]);
    await openQuestsTab();
    expect(await screen.findByText("No public quests yet.")).toBeTruthy();
});