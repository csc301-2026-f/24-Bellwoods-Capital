import HistoryScreen from "../screens/you/HistoryScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

const network = () => ({
    fetchQuestHistory: jest.fn().mockResolvedValue([
        {id: 1, quest_name: "Gratitude snapshot", journey: "Gratitude", submit_time: new Date().toISOString(),
            response: "The barista remembered my order."},
        {id: 2, quest_name: "Take a walk", journey: "", submit_time: new Date(Date.now() - 86400000).toISOString()},
    ]),
    getFeaturedQuests: jest.fn().mockResolvedValue([]),
});

it("shows completed quests once loaded", async () => {
    const {findByText} = renderScreen(HistoryScreen, {network: network()});
    expect(await findByText("Gratitude snapshot")).toBeTruthy();
    expect(await findByText("Take a walk")).toBeTruthy();
});

it("shows an empty state with no history", async () => {
    const n = network();
    n.fetchQuestHistory.mockResolvedValue([]);
    const {findByText} = renderScreen(HistoryScreen, {network: n});
    expect(await findByText("No quests yet")).toBeTruthy();
});
