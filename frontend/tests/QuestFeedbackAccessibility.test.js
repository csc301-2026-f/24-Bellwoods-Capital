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
    expect(screen.queryByRole("button", {name: "Skip check-in"})).toBeNull();
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeTruthy();
});

it("shows only Skip until a rating or answer changes, with share and favourite icon actions", () => {
    renderScreen(CheckInScreen, {params});
    expect(screen.getByRole("button", {name: "Skip check-in"})).toBeTruthy();
    expect(screen.queryByRole("button", {name: "Save and finish"})).toBeNull();
    expect(screen.getByRole("button", {name: `Share ${quest.name}`})).toBeTruthy();
    expect(screen.getByRole("button", {name: `Add ${quest.name} to favourites`})).toBeTruthy();

    fireEvent(screen.getByRole("adjustable", {name: "Rate your feeling after completing the quest"}), "onRNCSliderValueChange", {nativeEvent: {value: 8}});
    expect(screen.queryByRole("button", {name: "Skip check-in"})).toBeNull();
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeTruthy();
});

it.each([
    ["a feeling rating", (view) => fireEvent(view.getByRole("adjustable", {name: "Rate your feeling after completing the quest"}), "onRNCSliderValueChange", {nativeEvent: {value: 8}})],
    ["a quest rating", (view) => fireEvent(view.getByRole("adjustable", {name: "Rate how much you liked the quest"}), "onRNCSliderValueChange", {nativeEvent: {value: 3}})],
    ["a non-blank note", (view) => fireEvent.changeText(view.getByLabelText(quest.survey_question), "Noticed birds")],
])("switches from Skip to Save and finish after entering %s", (_change, changeForm) => {
    const view = renderScreen(CheckInScreen, {params});
    expect(view.getByRole("button", {name: "Skip check-in"})).toBeTruthy();
    expect(view.queryByRole("button", {name: "Save and finish"})).toBeNull();

    changeForm(view);

    expect(view.queryByRole("button", {name: "Skip check-in"})).toBeNull();
    expect(view.getByRole("button", {name: "Save and finish"})).toBeTruthy();
});

it("loads the current favourite state from the playlist even when route data is stale", async () => {
    const savedQuest = {...quest, is_playlist: true};
    const network = {getPlaylistQuests: jest.fn().mockResolvedValue([savedQuest])};
    renderScreen(CheckInScreen, {network, params});

    expect(await screen.findByRole("button", {name: `Remove ${quest.name} from favourites`, selected: true}))
        .toBeTruthy();
    expect(network.getPlaylistQuests).toHaveBeenCalledTimes(1);
});

it("does not let a late playlist refresh overwrite a favourite tap", async () => {
    let finishPlaylist;
    const network = {
        getPlaylistQuests: jest.fn(() => new Promise((resolve) => { finishPlaylist = resolve; })),
        addToPlaylist: jest.fn().mockResolvedValue({Sucess: "sucessfully added"}),
    };
    renderScreen(CheckInScreen, {network, params});

    await act(async () => { fireEvent.press(screen.getByRole("button", {name: `Add ${quest.name} to favourites`})); });
    expect(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`, selected: true})).toBeTruthy();
    await act(async () => finishPlaylist([]));

    expect(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`, selected: true})).toBeTruthy();
    expect(network.addToPlaylist).toHaveBeenCalledWith(quest.id);
});

it("uses submitted-quest favourite APIs for a submitted quest", async () => {
    const submittedQuest = {...quest, is_user_quest: true};
    const network = {
        addUserSubmittedQuest: jest.fn().mockResolvedValue({Success: "successfully added"}),
        removeFromPlaylist: jest.fn().mockResolvedValue({Success: "successfully removed"}),
        getPlaylistQuests: jest.fn().mockResolvedValue([]),
    };
    renderScreen(CheckInScreen, {network, params: {...params, quest: submittedQuest}});

    await act(async () => { fireEvent.press(screen.getByRole("button", {name: `Add ${quest.name} to favourites`})); });
    expect(network.addUserSubmittedQuest).toHaveBeenCalledWith(quest.id);
    await act(async () => { fireEvent.press(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`})); });
    expect(network.removeFromPlaylist).toHaveBeenCalledWith(quest.id, true);
});

it("rolls back a failed favourite change and does not overlap repeated taps", async () => {
    let finishAdd;
    const network = {
        addToPlaylist: jest.fn(() => new Promise((resolve) => { finishAdd = resolve; })),
        getPlaylistQuests: jest.fn().mockResolvedValue([]),
    };
    renderScreen(CheckInScreen, {network, params});
    const favourite = await screen.findByRole("button", {name: `Add ${quest.name} to favourites`});

    await act(async () => { fireEvent.press(favourite); });
    expect(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`, selected: true})).toBeTruthy();
    await act(async () => { fireEvent.press(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`})); });
    expect(network.addToPlaylist).toHaveBeenCalledTimes(1);

    await act(async () => finishAdd(null));
    expect(screen.getByRole("button", {name: `Add ${quest.name} to favourites`, selected: false})).toBeTruthy();
    expect(screen.getByText("Couldn't update favourites")).toBeTruthy();
});

it.each([
    ["a detail response", {detail: "Not found."}],
    ["a failed request", null],
])("rolls back favourite removal and shows an error toast for %s", async (_case, result) => {
    const network = {
        removeFromPlaylist: jest.fn().mockResolvedValue(result),
        getPlaylistQuests: jest.fn().mockResolvedValue([{...quest, is_user_quest: false}]),
    };
    renderScreen(CheckInScreen, {network, params: {...params, quest: {...quest, is_playlist: true}}});
    await screen.findByRole("button", {name: `Remove ${quest.name} from favourites`, selected: true});

    await act(async () => {
        fireEvent.press(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`}));
    });

    expect(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`, selected: true})).toBeTruthy();
    expect(screen.getByText("Couldn't update favourites")).toBeTruthy();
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
    fireEvent(screen.getByRole("adjustable", {name: "Rate your feeling after completing the quest"}), "onRNCSliderValueChange", {nativeEvent: {value: 8}});
    await press(screen.getByRole("button", {name: "Save and finish"}));
    const saving = screen.getByRole("button", {name: "Submitting quest feedback"});
    expect(saving).toBeDisabled();
    expect(screen.getByLabelText("Rate your feeling after completing the quest")).toBeDisabled();
    expect(screen.getByLabelText("Rate how much you liked the quest")).toBeDisabled();
    await press(saving);
    await press(saving);
    expect(network.completeQuest).toHaveBeenCalledTimes(1);

    await act(async () => finish({Success: "Success"}));
    expect(navigation.navigate).toHaveBeenCalledWith("XP", expect.objectContaining({quest}));
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeEnabled();
});

// Favourites moved from Share Quest to the check-in, so AI picks and bought quests are hidden here instead.
it.each([["an AI pick", {is_ai_generated: true}], ["a bought quest", {is_unlocked: true}]])(
    "doesn't offer favourites for %s", (_, extra) => {
        renderScreen(CheckInScreen, {params: {...params, quest: {...quest, ...extra}}});
        expect(screen.queryByRole("button", {name: `Add ${quest.name} to favourites`})).toBeNull();
    });
