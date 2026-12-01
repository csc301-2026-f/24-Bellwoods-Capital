import React from "react";
import {Animated, Keyboard, ScrollView} from "react-native";
import {act, fireEvent, render, waitFor} from "@testing-library/react-native";
import QuestDetailScreen from "../screens/quest/QuestDetailScreen";
import QuestFormScreen from "../screens/you/QuestFormScreen";
import HistoryScreen from "../screens/you/HistoryScreen";
import QuestCreationSuccess from "../components/QuestCreationSuccess";
import {countTotal, historyLoaded, questSteps} from "../utils/questHelpers";
import {renderScreen} from "./helpers/renderScreen";

// Partner's nice-to-haves (Nov 2026): where a shared quest is saved, a units box that adds up,
// and instructions before "Why do this quest?" with the answer box under the steps.

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), MediaTypeOptions: {All: "All"}}));
jest.mock("expo-notifications", () => ({
    getPermissionsAsync: jest.fn().mockResolvedValue({granted: true}),
    requestPermissionsAsync: jest.fn(),
    scheduleNotificationAsync: jest.fn(),
    cancelScheduledNotificationAsync: jest.fn(),
    SchedulableTriggerInputTypes: {DATE: "date"},
}));
jest.useRealTimers();

const pushUps = {
    id: 7, name: "Push-up set", explanation: "Strength helps mood.", instructions: "1. Warm up.\n2. Do push-ups.",
    numeric_description: "Push ups", numeric_unit: "times",
};
const history = [
    {id: 1, quest_name: "Push-up set", quest_numeric_description: "Push ups", numeric_field: 20,
        submit_time: "2026-11-01T10:00:00Z"},
    {id: 2, quest_name: "Push-up set", quest_numeric_description: "Push ups", numeric_field: 25,
        submit_time: "2026-11-08T10:00:00Z"},
    {id: 3, quest_name: "Push-up set", quest_numeric_description: "Push ups", numeric_field: null,
        submit_time: "2026-11-09T10:00:00Z"},
    {id: 4, quest_name: "Plank", quest_numeric_description: "Seconds", numeric_field: 60,
        submit_time: "2026-11-10T10:00:00Z"},
];

// Text in render order, to check what comes before what.
const textOrder = (tree) => {
    const out = [];
    const walk = (node) => {
        if (node === null || node === undefined) return;
        if (typeof node === "string") out.push(node);
        else if (Array.isArray(node)) node.forEach(walk);
        else walk(node.children);
    };
    walk(tree);
    return out.join(" | ");
};

describe("units box adds up", () => {
    it("totals the numbers logged for the same quest only", () => {
        expect(countTotal(history, pushUps)).toEqual({total: 45, times: 2});
        expect(countTotal({error: "no history"}, pushUps)).toEqual({total: 0, times: 0});
        expect(countTotal(history, {name: "Walk", numeric_description: "None"})).toEqual({total: 0, times: 0});
    });

    it("shows the running total while doing the quest and carries the new total forward", async () => {
        const fetchQuestHistory = jest.fn().mockResolvedValue(history);
        const screen = renderScreen(QuestDetailScreen, {network: {fetchQuestHistory}, params: {quest: pushUps}});
        expect(await screen.findByText("Optional · 45 times so far, over 2 times")).toBeTruthy();
        fireEvent.changeText(screen.getByLabelText("Push ups in times"), "30");
        fireEvent.press(screen.getByTestId("finish-quest"));
        await waitFor(() => expect(screen.navigation.navigate).toHaveBeenCalledWith("Feedback", expect.objectContaining({
            numericField: "30", numericTotal: 75,
        })));
    });

    // Review on #145: a failed History request must not look like a total of zero.
    const finishWith = async (history) => {
        const fetchQuestHistory = jest.fn().mockResolvedValue(history);
        const screen = renderScreen(QuestDetailScreen, {network: {fetchQuestHistory}, params: {quest: pushUps}});
        await waitFor(() => expect(fetchQuestHistory).toHaveBeenCalled());
        fireEvent.changeText(screen.getByLabelText("Push ups in times"), "30");
        fireEvent.press(screen.getByTestId("finish-quest"));
        await waitFor(() => expect(screen.navigation.navigate).toHaveBeenCalled());
        return {screen, params: screen.navigation.navigate.mock.calls[0][1]};
    };

    it.each([
        ["a failed request", null],
        ["a sign-in error", {detail: "Invalid token."}],
    ])("shows no total after %s", async (_, history) => {
        expect(historyLoaded(history)).toBe(false);
        const {screen, params} = await finishWith(history);
        expect(screen.getByTestId("count-so-far").props.children).toBe("Optional");
        expect(params.numericField).toBe("30");
        expect(params.numericTotal).toBeUndefined();
    });

    it("counts the backend's empty-history reply as a real zero", async () => {
        expect(historyLoaded({error: "hihihi"})).toBe(true);
        const {screen, params} = await finishWith({error: "hihihi"});
        expect(screen.getByTestId("count-so-far").props.children).toBe("Optional · adds to your running total");
        expect(params.numericTotal).toBe(30);
    });

    it("leaves the number box off quests that count nothing and shop quests", () => {
        const plain = renderScreen(QuestDetailScreen, {params: {quest: {id: 1, name: "Walk", instructions: "Walk."}}});
        expect(plain.queryByTestId("count-so-far")).toBeNull();
        const bought = renderScreen(QuestDetailScreen, {params: {quest: {...pushUps, is_unlocked: true}}});
        expect(bought.queryByTestId("count-so-far")).toBeNull();
    });

    it("shows each logged number in History", async () => {
        const screen = renderScreen(HistoryScreen, {network: {
            fetchQuestHistory: jest.fn().mockResolvedValue(history.slice(0, 1).map((h) => ({...h, quest_numeric_unit: "times"}))),
            getFeaturedQuests: jest.fn().mockResolvedValue([]),
        }});
        expect(await screen.findByText("Push ups: 20 times")).toBeTruthy();
    });
});

describe("keyboard keeps the answer box in view", () => {
    afterEach(() => jest.restoreAllMocks());

    it("scrolls down for the answer box but not for the number box", async () => {
        const shown = [];
        jest.spyOn(Keyboard, "addListener").mockImplementation((event, cb) => {
            if (event === "keyboardDidShow") shown.push(cb);
            return {remove: () => {}};
        });
        jest.spyOn(Keyboard, "isVisible").mockReturnValue(false);
        const scrollToEnd = jest.spyOn(ScrollView.prototype, "scrollToEnd").mockImplementation(() => {});
        const screen = renderScreen(QuestDetailScreen, {
            network: {fetchQuestHistory: jest.fn().mockResolvedValue([])}, params: {quest: pushUps},
        });
        const keyboardShows = () => act(() => shown.forEach((cb) => cb()));

        fireEvent(screen.getByLabelText("Push ups in times"), "focus");
        keyboardShows();
        expect(scrollToEnd).not.toHaveBeenCalled();

        fireEvent(screen.getByLabelText("Response to Push-up set"), "focus");
        keyboardShows();
        expect(scrollToEnd).toHaveBeenCalledTimes(1);

        // Switching from the number box while the keyboard is already up scrolls straight away.
        fireEvent(screen.getByLabelText("Response to Push-up set"), "blur");
        Keyboard.isVisible.mockReturnValue(true);
        fireEvent(screen.getByLabelText("Response to Push-up set"), "focus");
        expect(scrollToEnd).toHaveBeenCalledTimes(2);
    });
});

describe("instructions come first", () => {
    it("quest page shows How to do it before Why do this quest?", () => {
        const screen = renderScreen(QuestDetailScreen, {params: {quest: pushUps, viewOnly: true}});
        const order = textOrder(screen.toJSON());
        // Someone else's shared quest opened view-only has nothing to fill in.
        expect(order.indexOf("How did it go?")).toBe(-1);
        expect(screen.queryByTestId("finish-quest")).toBeNull();
        expect(order.indexOf("How to do it")).toBeGreaterThan(-1);
        expect(order.indexOf("How to do it")).toBeLessThan(order.indexOf("Why do this quest?"));
        // The steps are one block of text with no numbers, and the why is a closed dropdown.
        expect(order).toContain("Warm up.\n\nDo push-ups.");
        expect(order.indexOf("Warm up.")).toBeLessThan(order.indexOf("Why do this quest?"));
        expect(order).not.toContain("Strength helps mood.");
    });

    it("the answer box is on the quest page, under the Why do this quest? dropdown", () => {
        const screen = renderScreen(QuestDetailScreen, {
            network: {fetchQuestHistory: jest.fn().mockResolvedValue([])}, params: {quest: pushUps},
        });
        const order = textOrder(screen.toJSON());
        expect(order.indexOf("Warm up.")).toBeLessThan(order.indexOf("How did it go?"));
        expect(order.indexOf("Why do this quest?")).toBeLessThan(order.indexOf("How did it go?"));
        expect(order.indexOf("Push ups")).toBeLessThan(order.indexOf("How did it go?"));
        expect(questSteps(pushUps)).toEqual(["Warm up.", "Do push-ups."]);
    });

    it("Create a quest asks for instructions before why", () => {
        const screen = renderScreen(QuestFormScreen);
        const order = textOrder(screen.toJSON());
        expect(order.indexOf("Instructions")).toBeLessThan(order.indexOf("Why do this quest?"));
    });
});

describe("shared quest pop-up says where the quest went", () => {
    beforeEach(() => {
        jest.spyOn(Animated, "sequence").mockImplementation(() => ({start: () => {}, stop: () => {}}));
    });
    afterEach(() => jest.restoreAllMocks());

    it.each([
        [1, "Anyone on Thrive can see it on your profile."],
        [2, "Your buddies can see it on your profile."],
    ])("access %i says where it's saved and who can see it", (access, audience) => {
        const screen = render(<QuestCreationSuccess questName="Walk" access={access} onFinish={() => {}}/>);
        const where = textOrder(screen.getByTestId("quest-saved-where"));
        expect(where).toContain("You → Created by you");
        expect(where).toContain(audience);
    });

    it("an only-you quest just says where it's saved", () => {
        const screen = render(<QuestCreationSuccess questName="Walk" access={3} onFinish={() => {}}/>);
        expect(textOrder(screen.getByTestId("quest-saved-where"))).not.toContain("can see it");
    });

    it("making an existing quest public shows the card too", async () => {
        const updateQuest = jest.fn().mockResolvedValue({id: 3});
        const screen = renderScreen(QuestFormScreen, {
            network: {updateQuest},
            params: {quest: {id: 3, name: "Walk", instructions: "Go", explanation: "Air", access: 3}},
        });
        fireEvent.press(screen.getByLabelText("Who can see this: Only you"));
        fireEvent.press(await screen.findByText("Everyone"));
        await act(async () => { fireEvent.press(screen.getByText("Save changes")); });
        expect(screen.getByText("Quest updated")).toBeTruthy();
        expect(screen.navigation.goBack).not.toHaveBeenCalled();
    });
});

// Review on the single-page PR: a reminder can open another quest on the same Quest details screen.
describe("switching quests on the same screen", () => {
    const plank = {id: 8, name: "Plank", instructions: "Hold a plank.", numeric_description: "Seconds", numeric_unit: "seconds"};

    it("starts the new quest with an empty form and no carried-over total", async () => {
        const {NetworkContext} = require("../contexts/Networking");
        // History loads for the first quest, then fails for the second.
        const fetchQuestHistory = jest.fn().mockResolvedValueOnce(history).mockResolvedValue(null);
        const screen = renderScreen(QuestDetailScreen, {network: {fetchQuestHistory}, params: {quest: pushUps}});
        expect(await screen.findByText("Optional · 45 times so far, over 2 times")).toBeTruthy();
        fireEvent.changeText(screen.getByLabelText("Push ups in times"), "30");
        fireEvent.changeText(screen.getByLabelText("Response to Push-up set"), "Felt strong");

        // Same screen instance, new params: what navigate() does when the screen is already open.
        screen.rerender(
            <NetworkContext.Provider value={{username: "me", journeys: [], token: "t", fetchQuestHistory}}>
                <QuestDetailScreen navigation={screen.navigation} route={{params: {quest: plank}}}/>
            </NetworkContext.Provider>
        );
        await waitFor(() => expect(fetchQuestHistory).toHaveBeenCalledTimes(2));
        expect(screen.getByLabelText("Seconds in seconds").props.value).toBe("");
        expect(screen.getByLabelText("Response to Plank").props.value).toBe("");
        expect(screen.getByTestId("count-so-far").props.children).toBe("Optional");

        fireEvent.press(screen.getByTestId("finish-quest"));
        await waitFor(() => expect(screen.navigation.navigate).toHaveBeenCalled());
        const [route, params] = screen.navigation.navigate.mock.calls.at(-1);
        expect(route).toBe("Feedback");
        expect(params).toMatchObject({quest: plank, answer: ""});
        expect(params.numericField).toBeUndefined();
        expect(params.numericTotal).toBeUndefined();
    });

    it("looks up the running total quietly, with no connection alert", async () => {
        const fetchQuestHistory = jest.fn().mockResolvedValue(history);
        renderScreen(QuestDetailScreen, {network: {fetchQuestHistory}, params: {quest: pushUps}});
        await waitFor(() => expect(fetchQuestHistory).toHaveBeenCalledWith({quiet: true}));
    });
});
