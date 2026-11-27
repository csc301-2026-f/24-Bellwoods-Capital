import {fireEvent, screen} from "@testing-library/react-native";
import YouScreen from "../screens/you/YouScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

// Quests you added from someone else's share get their own row on the You tab, under Created by you (issue #141).
const renderYou = () => renderScreen(YouScreen, {
    network: {
        username: "me", fetchQuestHistory: jest.fn().mockResolvedValue([]),
        getAllAchievements: jest.fn().mockResolvedValue([]), getPlaylistQuests: jest.fn().mockResolvedValue([]),
        getUserQuests: jest.fn().mockResolvedValue([]), getHiddenQuests: jest.fn().mockResolvedValue([]),
        getSharedQuests: jest.fn().mockResolvedValue([{id: 1}, {id: 2}]),
        getUserMeta: jest.fn(), getStreak: jest.fn(), getCoins: jest.fn(),
    },
});

it("shows how many shared quests you have", async () => {
    renderYou();
    expect(await screen.findByRole("button", {name: "Shared quests, 2"})).toBeTruthy();
});

it("opens the Shared tab of your library", async () => {
    const {navigation} = renderYou();
    fireEvent.press(await screen.findByRole("button", {name: "Shared quests, 2"}));
    expect(navigation.navigate).toHaveBeenCalledWith("Library", {tab: "Shared"});
});