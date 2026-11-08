import {fireEvent, waitFor} from "@testing-library/react-native";
import HiddenQuestsScreen from "../screens/explore/HiddenQuestsScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

const quest = {id: 1, name: "Take a walk", instructions: "Go outside."};
let network;

beforeEach(() => {
    network = {
        getHiddenQuests: jest.fn().mockResolvedValue([quest]),
        unhideQuest: jest.fn().mockResolvedValue({quest_id: 1, hidden: false}),
        getFeaturedQuests: jest.fn().mockResolvedValue([quest]),
    };
});

it("shows hidden quests returned by the getter", async () => {
    const {findByText} = renderScreen(HiddenQuestsScreen, {network});
    expect(await findByText("Take a walk")).toBeTruthy();
    expect(network.getHiddenQuests).toHaveBeenCalledTimes(1);
});

it("shows an empty state when there are no hidden quests", async () => {
    network.getHiddenQuests.mockResolvedValue([]);
    const {findByText} = renderScreen(HiddenQuestsScreen, {network});
    expect(await findByText("No hidden quests")).toBeTruthy();
});

it("removes a restored quest and refreshes the main quest list", async () => {
    const {findByText, queryByText} = renderScreen(HiddenQuestsScreen, {network});
    fireEvent.press(await findByText("Restore"));
    await waitFor(() => {
        expect(network.unhideQuest).toHaveBeenCalledWith(1);
        expect(network.getFeaturedQuests).toHaveBeenCalledWith(true);
        expect(queryByText("Take a walk")).toBeNull();
        expect(queryByText("No hidden quests")).toBeTruthy();
    });
});
