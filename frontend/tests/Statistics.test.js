import {fireEvent} from "@testing-library/react-native";
import StatisticsScreen from "../screens/you/StatisticsScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

const network = (overrides = {}) => ({
    getMostCompletedQuests: jest.fn((n, days) => Promise.resolve(days ? [] : [{name: "Call a Good Friend", count: 4}])),
    getAvgRating: jest.fn().mockResolvedValue({avg: 6.66, cnt: 3}),
    getStreak: jest.fn().mockResolvedValue({streak: 2, longest_streak: 5}),
    fetchQuestHistory: jest.fn().mockResolvedValue([
        {id: 1, quest_name: "Call a Good Friend", journey: "Relationships", submit_time: new Date().toISOString()},
    ]),
    getFeaturedQuests: jest.fn().mockResolvedValue([]),
    ...overrides,
});

it("shows streaks, totals and the rating", async () => {
    const {findByText, getByText} = renderScreen(StatisticsScreen, {network: network()});
    expect(await findByText("Best streak")).toBeTruthy();
    expect(getByText("5")).toBeTruthy();
    expect(getByText("6.7")).toBeTruthy();
    expect(getByText("Relationships")).toBeTruthy();
    expect(getByText("Call a Good Friend")).toBeTruthy();
});

it("switches the most completed list to this week", async () => {
    const {findByRole, getByText} = renderScreen(StatisticsScreen, {network: network()});
    fireEvent.press(await findByRole("tab", {name: "This week"}));
    expect(getByText("Nothing finished in the last 7 days yet.")).toBeTruthy();
});

it("handles no ratings", async () => {
    const {findByText} = renderScreen(StatisticsScreen, {network: network({getAvgRating: jest.fn().mockResolvedValue(null)})});
    expect(await findByText("No ratings yet")).toBeTruthy();
});
