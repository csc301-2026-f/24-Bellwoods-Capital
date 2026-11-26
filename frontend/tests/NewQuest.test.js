import {fireEvent, waitFor} from "@testing-library/react-native";
import QuestFormScreen from "../screens/you/QuestFormScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), MediaTypeOptions: {All: "All"}}));
jest.useRealTimers();

const fill = (getByPlaceholderText) => {
    fireEvent.changeText(getByPlaceholderText("What will you call this quest?"), "Morning stretch");
    fireEvent.changeText(getByPlaceholderText("How does this quest help?"), "Wakes you up");
    fireEvent.changeText(getByPlaceholderText("How to complete this quest"), "Stretch for 5 minutes");
    fireEvent.changeText(getByPlaceholderText("Minutes"), "5");
};

it("shows what is missing instead of submitting an empty quest", async () => {
    const newQuest = jest.fn();
    const {getByText, findByText} = renderScreen(QuestFormScreen, {network: {newQuest}});
    fireEvent.press(getByText("Create quest"));
    expect(await findByText("Give your quest a title.")).toBeTruthy();
    expect(getByText("Say how to do this quest.")).toBeTruthy();
    expect(getByText("Say why this quest is worth doing.")).toBeTruthy();
    expect(newQuest).not.toHaveBeenCalled();
});

it("rejects a non-numeric time", async () => {
    const {getByText, getByPlaceholderText, findByText} = renderScreen(QuestFormScreen, {network: {newQuest: jest.fn()}});
    fill(getByPlaceholderText);
    fireEvent.changeText(getByPlaceholderText("Minutes"), "soon");
    fireEvent.press(getByText("Create quest"));
    expect(await findByText("Use a number of minutes.")).toBeTruthy();
});

it("creates a quest with the filled-in fields, shows Quest created, then goes back", async () => {
    const newQuest = jest.fn().mockResolvedValue({id: 9});
    const {getByText, getByPlaceholderText, navigation} = renderScreen(QuestFormScreen, {
        network: {newQuest, getUserEmail: jest.fn().mockResolvedValue("me@example.com")},
    });
    fill(getByPlaceholderText);
    fireEvent.press(getByText("Create quest"));
    // The "Quest created" card plays for about two seconds before the screen closes.
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalled(), {timeout: 4000});
    const args = newQuest.mock.calls[0];
    expect(args[0]).toBe("Morning stretch");
    expect(args[5]).toBe("5");
    expect(args[11]).toBe("Stretch for 5 minutes");
    expect(args[12]).toBe("Wakes you up");
    expect(args[13]).toBe(3); // only you, by default
});

it("edits an existing quest with updateQuest", async () => {
    const updateQuest = jest.fn().mockResolvedValue({id: 4});
    const quest = {id: 4, name: "Old", explanation: "Why", instructions: "How", estimated_time: 3, access: 1};
    const {getByText, getByDisplayValue, navigation} = renderScreen(QuestFormScreen, {network: {updateQuest}, params: {quest}});
    expect(getByText("Edit quest")).toBeTruthy();
    fireEvent.changeText(getByDisplayValue("Old"), "New name");
    fireEvent.changeText(getByDisplayValue("Why"), "Helps you recharge");
    fireEvent.press(getByText("Save changes"));
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalled());
    expect(updateQuest.mock.calls[0][0]).toBe(4);
    expect(updateQuest.mock.calls[0][1]).toBe("New name");
    expect(updateQuest.mock.calls[0][9]).toBe("Helps you recharge");
    expect(updateQuest.mock.calls[0][10]).toBe(1);
});
