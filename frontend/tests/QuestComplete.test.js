import {fireEvent, screen} from "@testing-library/react-native";
import QuestCompleteScreen from "../screens/quest/QuestCompleteScreen";
import {makeNavigation, renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-notifications", () => ({}));
jest.useRealTimers();

// Finishing a quest from the shop also offers a way back to Today, not just the shop or sharing (issue #150).
const network = {
    getUserMeta: jest.fn().mockResolvedValue({level: 1, xp_carryover: 5, level_xp_requirement: 10}),
    getCoins: jest.fn().mockResolvedValue(10), getStreak: jest.fn(),
};
const shopQuest = {id: 4, name: "Shop Quest 1", is_unlocked: true};

const renderComplete = (quest) => renderScreen(QuestCompleteScreen, {
    network, params: {quest, journey: null},
    navigation: makeNavigation({addListener: jest.fn(() => jest.fn()), setParams: jest.fn()}),
});

it("offers a way back to Today after finishing a shop quest", async () => {
    const {navigation} = renderComplete(shopQuest);
    expect(await screen.findByText("Back to Unlock")).toBeTruthy();
    expect(screen.getByText("Share with a buddy")).toBeTruthy();
    fireEvent.press(screen.getByText("Back to Today"));
    expect(navigation.popToTop).toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith("TodayTab", {screen: "Today"});
});

it("still goes back to the shop from Back to Unlock", async () => {
    const {navigation} = renderComplete(shopQuest);
    fireEvent.press(await screen.findByText("Back to Unlock"));
    expect(navigation.navigate).toHaveBeenCalledWith("Shop");
});

it("keeps a single Back to Today for other quests", async () => {
    renderComplete({id: 3, name: "Call a friend"});
    expect(await screen.findAllByText("Back to Today")).toHaveLength(1);
    expect(screen.queryByText("Back to Unlock")).toBeNull();
});