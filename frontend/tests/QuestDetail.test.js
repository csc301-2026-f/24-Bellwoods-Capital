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

it("shows why to do the quest alongside its instructions", () => {
    const {getByText} = renderScreen(QuestDetailScreen, {params: {quest}});
    expect(getByText("Why do this quest?").props.accessibilityRole).toBe("header");
    expect(getByText("Connection helps.")).toBeTruthy();
    expect(getByText("How to do it")).toBeTruthy();
    expect(getByText("Pick someone. Call them.")).toBeTruthy();
});

it("uses the description for older quests without an explanation", () => {
    const legacyQuest = {...quest, explanation: "explanation", description: "Spending time together helps."};
    const {getByText, queryByText} = renderScreen(QuestDetailScreen, {params: {quest: legacyQuest}});
    expect(getByText("Why do this quest?")).toBeTruthy();
    expect(getByText(legacyQuest.description)).toBeTruthy();
    expect(queryByText("explanation")).toBeNull();
});

it("omits the why section when no meaningful explanation or description exists", () => {
    const {queryByText, getByText} = renderScreen(QuestDetailScreen, {
        params: {quest: {...quest, explanation: "explanation"}},
    });
    expect(queryByText("Why do this quest?")).toBeNull();
    expect(getByText("How to do it")).toBeTruthy();
});

it("favourites a quest and can remove it again", async () => {
    const network = {addToPlaylist: jest.fn().mockResolvedValue(true), removeFromPlaylist: jest.fn().mockResolvedValue(true)};
    const {getByLabelText, findByLabelText} = renderScreen(QuestDetailScreen, {network, params: {quest}});
    fireEvent.press(getByLabelText("Add Call a friend to favourites"));
    await waitFor(() => expect(network.addToPlaylist).toHaveBeenCalledWith(3));
    fireEvent.press(await findByLabelText("Remove Call a friend from favourites"));
    await waitFor(() => expect(network.removeFromPlaylist).toHaveBeenCalledWith(3, false));
});

it.each([["an AI pick", {is_ai_generated: true}], ["a bought quest", {is_unlocked: true}]])(
    "has no heart on %s, since those can't go in favourites", (_, extra) => {
        const {queryByLabelText} = renderScreen(QuestDetailScreen, {params: {quest: {...quest, ...extra}}});
        expect(queryByLabelText("Add Call a friend to favourites")).toBeNull();
    });

it("tags an AI pick with no journey as AI picks", () => {
    const {getByText, queryByText, queryByLabelText} = renderScreen(QuestDetailScreen,
        {params: {quest: {...quest, is_ai_generated: true}}});
    expect(getByText("AI picks")).toBeTruthy();
    expect(queryByText("For you")).toBeNull();
    expect(getByText("AI quests are personal and can’t be shared.")).toBeTruthy();
    expect(queryByLabelText(`Share ${quest.name}`)).toBeNull();
});

it("finishes the quest from the same page, with the answer typed under Why do this quest?", async () => {
    const {getByTestId, getByLabelText, navigation} = renderScreen(QuestDetailScreen, {params: {quest}});
    fireEvent.changeText(getByLabelText(`Response to ${quest.name}`), "Felt calmer");
    fireEvent.press(getByTestId("finish-quest"));
    await waitFor(() => expect(navigation.navigate).toHaveBeenCalledWith("Feedback",
        expect.objectContaining({quest, journey: null, answer: "Felt calmer"})));
});

it("sets a reminder from Remind me later", async () => {
    const {getByLabelText, findByText, getByText, findByLabelText} = renderScreen(QuestDetailScreen, {params: {quest}});
    fireEvent.press(getByLabelText("Remind me later"));
    fireEvent.press(await findByText("Tomorrow morning"));
    fireEvent.press(getByText("Set reminder"));
    await waitFor(() => expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled());
    expect(await findByLabelText("Reminder set for tomorrow at 8:00 am")).toBeTruthy();
});

it("sends a bought quest straight to XP with no number box", async () => {
    const bought = {...quest, is_unlocked: true, numeric_description: "Push ups", numeric_unit: "times"};
    const getUserMeta = jest.fn().mockResolvedValue({xp_carryover: 10, level: 1, level_xp_requirement: 100});
    const {getByTestId, queryByTestId, navigation} = renderScreen(QuestDetailScreen,
        {network: {getUserMeta}, params: {quest: bought}});
    expect(queryByTestId("count-so-far")).toBeNull();
    fireEvent.press(getByTestId("finish-quest"));
    await waitFor(() => expect(navigation.navigate).toHaveBeenCalledWith("XP", expect.objectContaining({quest: bought})));
});

it("says so when a bought quest can't be finished", async () => {
    const {Alert} = require("react-native");
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const bought = {...quest, is_unlocked: true};
    const getUserMeta = jest.fn().mockRejectedValue(new Error("offline"));
    const {getByTestId, navigation} = renderScreen(QuestDetailScreen, {network: {getUserMeta}, params: {quest: bought}});
    fireEvent.press(getByTestId("finish-quest"));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("Couldn’t finish the quest", expect.any(String)));
    expect(navigation.navigate).not.toHaveBeenCalled();
    alert.mockRestore();
});
