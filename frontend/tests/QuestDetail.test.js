import {fireEvent, waitFor} from "@testing-library/react-native";
import * as Notifications from "expo-notifications";
import QuestDetailScreen from "../screens/quest/QuestDetailScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.mock("expo-notifications", () => ({
    getPermissionsAsync: jest.fn().mockResolvedValue({granted: true}),
    requestPermissionsAsync: jest.fn(),
    scheduleNotificationAsync: jest.fn().mockResolvedValue("n1"),
    cancelScheduledNotificationAsync: jest.fn(),
    SchedulableTriggerInputTypes: {DATE: "date"},
}));
jest.useRealTimers();

const quest = {id: 3, name: "Call a friend", explanation: "Connection helps.", instructions: "Pick someone. Call them."};

it("favourites a quest and can remove it again", async () => {
    const network = {addToPlaylist: jest.fn().mockResolvedValue(true), removeFromPlaylist: jest.fn().mockResolvedValue(true)};
    const {getByLabelText, findByLabelText} = renderScreen(QuestDetailScreen, {network, params: {quest}});
    fireEvent.press(getByLabelText("Add Call a friend to favourites"));
    await waitFor(() => expect(network.addToPlaylist).toHaveBeenCalledWith(3));
    fireEvent.press(await findByLabelText("Remove Call a friend from favourites"));
    await waitFor(() => expect(network.removeFromPlaylist).toHaveBeenCalledWith(3, false));
});

it("begins the quest", () => {
    const {getByTestId, navigation} = renderScreen(QuestDetailScreen, {params: {quest}});
    fireEvent.press(getByTestId("begin-quest"));
    expect(navigation.navigate).toHaveBeenCalledWith("Quest Response", {quest, journey: null});
});

it("sets a reminder from Remind me later", async () => {
    const {getByLabelText, findByText, getByText, findByLabelText} = renderScreen(QuestDetailScreen, {params: {quest}});
    fireEvent.press(getByLabelText("Remind me later"));
    fireEvent.press(await findByText("Tomorrow morning"));
    fireEvent.press(getByText("Set reminder"));
    await waitFor(() => expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled());
    expect(await findByLabelText("Reminder set for tomorrow at 8:00 am")).toBeTruthy();
});
