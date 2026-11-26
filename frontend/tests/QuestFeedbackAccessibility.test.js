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
    expect(screen.queryByRole("button", {name: "Skip check-in"})).toBeNull();
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeTruthy();
});

it("shows only Skip until a rating or answer changes, with share and favourite icon actions", () => {
    renderScreen(CheckInScreen, {params});
    expect(screen.getByRole("button", {name: "Skip check-in"})).toBeTruthy();
    expect(screen.queryByRole("button", {name: "Save and finish"})).toBeNull();
    expect(screen.getByRole("button", {name: `Share ${quest.name}`})).toBeTruthy();
    expect(screen.getByRole("button", {name: `Add ${quest.name} to favourites`})).toBeTruthy();

    fireEvent.press(screen.getByRole("radio", {name: "Great"}));
    expect(screen.queryByRole("button", {name: "Skip check-in"})).toBeNull();
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeTruthy();
});

it.each([
    ["a mood", (view) => fireEvent.press(view.getByRole("radio", {name: "Great"}))],
    ["a repeat answer", (view) => fireEvent.press(view.getByRole("radio", {name: "Yes"}))],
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
    await press(screen.getByRole("radio", {name: "Great"}));
    await press(screen.getByRole("button", {name: "Save and finish"}));
    const saving = screen.getByRole("button", {name: "Submitting quest feedback"});
    expect(saving).toBeDisabled();
    await press(saving);
    await press(saving);
    expect(network.completeQuest).toHaveBeenCalledTimes(1);

    await act(async () => finish({Success: "Success"}));
    expect(navigation.navigate).toHaveBeenCalledWith("XP", expect.objectContaining({quest}));
    expect(screen.getByRole("button", {name: "Save and finish"})).toBeEnabled();
});
