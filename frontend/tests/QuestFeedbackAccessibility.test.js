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
    expect(screen.getByLabelText("Rate your feeling after completing the quest").props.accessibilityRole)
        .toBe("radiogroup");
    expect(screen.getByLabelText("Would you do it again?").props.accessibilityRole).toBe("radiogroup");

    const great = screen.getByRole("radio", {name: "Great"});
    expect(great.props.accessibilityState).toMatchObject({selected: false});
    fireEvent.press(great);
    expect(screen.getByRole("radio", {name: "Great"}).props.accessibilityState).toMatchObject({selected: true});
    expect(screen.getByLabelText(quest.survey_question)).toBeTruthy();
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
    await press(saving);
    await press(screen.getByRole("button", {name: "Skip check-in"}));
    expect(network.completeQuest).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    expect(navigation.navigate).toHaveBeenCalledWith("XP", expect.objectContaining({quest}));
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeEnabled();
});
