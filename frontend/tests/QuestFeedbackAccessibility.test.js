import "@testing-library/react-native/extend-expect";
import {act, fireEvent, screen} from "@testing-library/react-native";
import CheckInScreen from "../screens/quest/CheckInScreen";
import {makeNavigation, renderScreen} from "./helpers/renderScreen";

// Screen-reader labels for the post-quest check-in (from the quest accessibility work on main).

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../screens/Achievements", () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));
jest.useRealTimers();

const quest = {id: 1, name: "Take a walk", survey_question: "What did you notice?"};
const params = {quest, journey: null, answer: "Done", numericField: ""};

it("groups and labels the ratings and the survey question", () => {
    renderScreen(CheckInScreen, {params});
    expect(screen.getByRole("header", {name: "How did that feel?"})).toBeTruthy();
    const feeling = screen.getByRole("adjustable", {name: "Rate your feeling after completing the quest"});
    const liking = screen.getByRole("adjustable", {name: "Rate how much you liked the quest"});
    expect(feeling.props.accessibilityValue).toEqual({min: 1, max: 10, now: 5, text: "5 out of 10"});
    expect(liking.props.accessibilityValue).toEqual({min: 1, max: 10, now: 5, text: "5 out of 10"});

    fireEvent(feeling, "onRNCSliderValueChange", {nativeEvent: {value: 7}});
    expect(screen.getByLabelText("Rate your feeling after completing the quest").props.accessibilityValue.now).toBe(7);
    expect(screen.getByLabelText("Rate how much you liked the quest").props.accessibilityValue.now).toBe(5);
    expect(screen.getByText("7 / 10")).toBeTruthy();
    expect(screen.getByLabelText(quest.survey_question)).toBeTruthy();
});

it.each([
    ["featured", {}, null, "completeQuest", 1, 10],
    ["journey", {}, {id: 12}, "completeQuest", 10, 1],
    ["user-created", {is_user_quest: true}, null, "completeSubmittedQuest", 7, 3],
    ["AI-generated", {is_ai_generated: true}, null, "completeAIGeneratedUserQuest", 3, 9],
])("saves the exact ratings for a %s quest", async (_kind, questFields, journey, method, feeling, liking) => {
    const complete = jest.fn().mockResolvedValue({Success: "Success"});
    const network = {
        getUserMeta: jest.fn().mockResolvedValue({level: 1}),
        getAllAchievements: jest.fn().mockResolvedValue([]),
        getCoins: jest.fn().mockResolvedValue(10),
        getStreak: jest.fn(),
        [method]: complete,
    };
    const {navigation} = renderScreen(CheckInScreen, {
        network,
        params: {...params, quest: {...quest, ...questFields}, journey, numericField: "4"},
    });
    fireEvent(screen.getByLabelText("Rate your feeling after completing the quest"), "onRNCSliderValueChange",
        {nativeEvent: {value: feeling}});
    fireEvent(screen.getByLabelText("Rate how much you liked the quest"), "onRNCSliderValueChange",
        {nativeEvent: {value: liking}});
    fireEvent.changeText(screen.getByLabelText(quest.survey_question), "A quiet moment");
    await act(async () => fireEvent.press(screen.getByRole("button", {name: "Save and finish"})));
    const args = [quest.id, "Done", feeling, liking, "A quiet moment", "4"];
    if (method === "completeQuest") args.unshift(journey?.id ?? "FeaturedQuests");
    expect(complete).toHaveBeenCalledWith(...args);
    expect(navigation.navigate).toHaveBeenCalledWith("XP", expect.objectContaining({quest: expect.objectContaining({id: 1})}));
});

it("keeps the default ratings when skipping an untouched check-in", async () => {
    const network = {
        getUserMeta: jest.fn().mockResolvedValue({level: 1}),
        getAllAchievements: jest.fn().mockResolvedValue([]),
        getCoins: jest.fn().mockResolvedValue(10),
        getStreak: jest.fn(),
        completeQuest: jest.fn().mockResolvedValue({Success: "Success"}),
    };
    renderScreen(CheckInScreen, {network, params});
    await act(async () => fireEvent.press(screen.getByRole("button", {name: "Skip check-in"})));
    expect(network.completeQuest).toHaveBeenCalledWith("FeaturedQuests", 1, "Done", 5, 5, "", "");
});

it("announces saving and ignores repeat taps while the check-in is sent", async () => {
    let finish;
    const pending = new Promise((resolve) => { finish = resolve; });
    const network = {
        getUserMeta: jest.fn().mockResolvedValue({level: 1, xp_carryover: 5, level_xp_requirement: 100}),
        getAllAchievements: jest.fn().mockResolvedValue([]),
        getCoins: jest.fn().mockResolvedValue(10),
        completeQuest: jest.fn(() => pending),
        getStreak: jest.fn(),
    };
    const navigation = makeNavigation();
    renderScreen(CheckInScreen, {network, params, navigation});

    // Press without awaiting the handler: it only resolves once the (pending) save finishes.
    const press = async (element) => act(async () => { fireEvent.press(element); });
    await press(screen.getByRole("button", {name: "Save and finish"}));
    const saving = screen.getByRole("button", {name: "Submitting quest feedback"});
    expect(saving).toBeDisabled();
    expect(screen.getByLabelText("Rate your feeling after completing the quest")).toBeDisabled();
    expect(screen.getByLabelText("Rate how much you liked the quest")).toBeDisabled();
    await press(saving);
    await press(screen.getByRole("button", {name: "Skip check-in"}));
    expect(network.completeQuest).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    expect(navigation.navigate).toHaveBeenCalledWith("XP", expect.objectContaining({quest}));
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeEnabled();
});
