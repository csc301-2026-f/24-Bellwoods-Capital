import {screen, waitFor} from "@testing-library/react-native";
import JourneyDetailScreen from "../screens/explore/JourneyDetailScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

// The backend allows the same quest in a journey more than once (JourneyQuests is unique on
// journey + quest + order), e.g. Empathy lists quest 19 on two days.
const ask = {id: 19, name: "Ask Someone How They're Doing", estimated_time: 5, completed: false};
const listen = {id: 20, name: "Listen Without Interrupting", estimated_time: 5, completed: false};
const journey = {id: 3, name: "Empathy", description: "Feel with others.", quests: [ask, listen, ask]};

it("shows a quest that appears on two days as two rows, without duplicate-key warnings", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    renderScreen(JourneyDetailScreen, {
        network: {
            getJourneyProgress: jest.fn().mockResolvedValue([ask, listen, ask]),
            getActiveJourneys: jest.fn().mockResolvedValue([]),
        },
        params: {journey},
    });

    expect(await screen.findByLabelText(`Day 1: ${ask.name}`)).toBeTruthy();
    expect(screen.getByLabelText(`Day 2: ${listen.name}`)).toBeTruthy();
    expect(screen.getByLabelText(`Day 3: ${ask.name}`)).toBeTruthy();
    await waitFor(() => expect(screen.getByText("3 quests")).toBeTruthy());
    expect(error.mock.calls.some((args) => String(args[0]).includes("same key"))).toBe(false);
    error.mockRestore();
});
