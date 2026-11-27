import {fireEvent, screen} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.useRealTimers();

// The quests someone favourited, on their profile (issue #98). The server only sends them to the person and their
// buddies, and only the ones you're allowed to see. A built-in quest and a quest someone made can share an id.
const water = {id: 7, name: "Drink water", estimated_time: 5, difficulty: 2, is_user_quest: false, is_playlist: true};
const walk = {id: 7, name: "Morning walk", estimated_time: 20, difficulty: 2, is_user_quest: true, is_playlist: false};

const renderProfile = (favourites) => renderScreen(ProfileScreen, {
    params: {username: "hiker"},
    network: {
        username: "me", buddies: [],
        fetchUserByUsername: jest.fn().mockResolvedValue({
            username: "hiker", firstname: "Ann", lastname: "Lee", profile_picture: null, profile_visibility: "public",
            level: 3, xp_carryover: 20, bio: "", pronouns: [], achievements: [], public_quests: [],
            favourite_quests: favourites,
        }),
        fetchBuddyByUsername: jest.fn().mockResolvedValue(null),
    },
});
const openFavourites = async () => fireEvent.press(await screen.findByText("Favourites"));

it("lists their favourites and opens one", async () => {
    const {navigation} = renderProfile([water, walk]);
    await openFavourites();
    expect(await screen.findByText("Drink water")).toBeTruthy();
    expect(screen.getByText("Other · 20 min · Easy")).toBeTruthy();
    fireEvent.press(screen.getByText("Morning walk"));
    expect(navigation.navigate).toHaveBeenCalledWith("Quest Details", {quest: walk, journey: null});
});

it("tells everyone else that only their buddies can see them", async () => {
    renderProfile(null);
    await openFavourites();
    expect(await screen.findByText("Only Ann’s buddies can see their favourites.")).toBeTruthy();
});

it("says so when they have no favourites", async () => {
    renderProfile([]);
    await openFavourites();
    expect(await screen.findByText("No favourites yet.")).toBeTruthy();
});