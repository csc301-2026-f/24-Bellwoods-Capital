import {act, fireEvent, waitFor} from "@testing-library/react-native";
import JourneyFormScreen from "../screens/you/JourneyFormScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), MediaTypeOptions: {All: "All"}}));
jest.useRealTimers();

it("needs a title, description and at least one quest", async () => {
    const {getByText, findByText} = renderScreen(JourneyFormScreen, {network: {uploadJourney: jest.fn()}});
    fireEvent.press(getByText("Create journey"));
    expect(await findByText("Add at least one quest.")).toBeTruthy();
});

it("picks quests on the Quest Selection screen and creates the journey", async () => {
    const uploadJourney = jest.fn().mockResolvedValue({id: 1});
    const {getByText, getByPlaceholderText, navigation, findByText} = renderScreen(JourneyFormScreen, {
        network: {uploadJourney, getUserEmail: jest.fn().mockResolvedValue("me@example.com")},
    });
    fireEvent.changeText(getByPlaceholderText("What will you call this journey?"), "Calm");
    fireEvent.changeText(getByPlaceholderText("What is this journey about?"), "Slow down");
    fireEvent.press(getByText("Add quests"));
    const [route, params] = navigation.navigate.mock.calls[0];
    expect(route).toBe("Quest Selection");
    act(() => params.onQuestsSelected([{id: 1, name: "Breathe"}, {id: 2, name: "Walk"}]));
    expect(await findByText("Walk")).toBeTruthy();
    fireEvent.press(getByText("Create journey"));
    await waitFor(() => expect(uploadJourney).toHaveBeenCalledWith(
        "Calm", "Slow down", null, ["Breathe", "Walk"], "me@example.com", "me", 3, true));
});

it("starts an edit with the journey's quests and saves with updateJourney", async () => {
    const updateJourney = jest.fn().mockResolvedValue({id: 7});
    const journey = {id: 7, name: "J", description: "D", access: 2, quests: [{name: "A"}]};
    const {getByText, navigation} = renderScreen(JourneyFormScreen, {network: {updateJourney}, params: {journey}});
    expect(getByText("A")).toBeTruthy();
    fireEvent.press(getByText("Save changes"));
    await waitFor(() => expect(updateJourney).toHaveBeenCalledWith(7, "J", "D", null, ["A"], 2));
    expect(navigation.goBack).toHaveBeenCalled();
});
