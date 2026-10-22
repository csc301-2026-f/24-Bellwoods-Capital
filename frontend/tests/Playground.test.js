import React from "react";
import {render, fireEvent, waitFor, act} from "@testing-library/react-native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeProvider} from "../contexts/ThemeContext";
import FeaturedQuests from "../screens/FeaturedQuests";
import {Provider as PaperProvider} from "react-native-paper";

// setup.js enables fake timers, which hang React Native Testing Library cleanup.
jest.useRealTimers();

// The Jest JSDOM environment does not provide setImmediate, which Snackbar's
// animation uses through InteractionManager.
global.setImmediate = (callback, ...args) => setTimeout(callback, 0, ...args);
global.clearImmediate = (id) => clearTimeout(id);

jest.mock("react-native-vector-icons/MaterialCommunityIcons", () => "Icon");

jest.mock("expo-font", () => ({
    useFonts: () => [true],
    isLoaded: jest.fn(() => true),
}));

const mockNavigation = {
    navigate: jest.fn(),
    addListener: jest.fn(() => jest.fn()),
};

const kindnessGiving = {
    id: 2,
    name: "Kindness: Through Giving",
    estimated_time: 15,
    difficulty: 8,
};
const askSomeone = {
    id: 19,
    name: "Ask Someone How They're Doing and Really Mean it",
    estimated_time: 5,
    difficulty: 5,
};
const organizeDinner = {
    id: 5,
    name: "Organize a Dinner",
    estimated_time: 4,
    difficulty: 6,
};
const reminder = {
    id: 61,
    name: "Reminder to be Kind in your Daily Interactions",
    estimated_time: 8,
    difficulty: 6,
};
// These four are not listed on any journey.
const jarOfAwesome = {id: 24, name: "Jar of Awesome", estimated_time: 20, difficulty: 2};
const makeYourBed = {id: 8, name: "Make Your Bed", estimated_time: 3, difficulty: 1};
const meditate = {id: 85, name: "Meditate for 5 minutes", estimated_time: 5, difficulty: 3};
const organizeTidy = {id: 23, name: "Organize and Tidy up", estimated_time: null, difficulty: null};

const allQuests = [
    reminder,
    askSomeone,
    kindnessGiving,
    organizeDinner,
    jarOfAwesome,
    makeYourBed,
    meditate,
    organizeTidy,
];

const journeys = [
    {
        id: 6,
        name: "Kindness",
        quests: [kindnessGiving, askSomeone],
    },
    {
        id: 1,
        name: "Relationships and Social Interaction",
        quests: [kindnessGiving, organizeDinner, askSomeone],
    },
];

const ORPHANS = [
    reminder.name,
    jarOfAwesome.name,
    makeYourBed.name,
    meditate.name,
    organizeTidy.name,
];

const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

// Completion time comes from quest history (submit_time), matched by quest name.
const questHistory = () => [
    {quest_name: jarOfAwesome.name, submit_time: hoursAgo(24 * 40)},
    {quest_name: jarOfAwesome.name, submit_time: hoursAgo(1)},
    {quest_name: organizeDinner.name, submit_time: hoursAgo(2)},
    {quest_name: kindnessGiving.name, submit_time: hoursAgo(24 * 3)},
    {quest_name: askSomeone.name, submit_time: hoursAgo(24 * 20)},
    {quest_name: makeYourBed.name, submit_time: hoursAgo(24 * 40)},
];

const expectNames = (screen, visible, hidden = []) => {
    visible.forEach((name) => {
        expect(screen.getByText(name)).toBeTruthy();
    });
    hidden.forEach((name) => {
        expect(screen.queryByText(name)).toBeNull();
    });
};

describe("<FeaturedQuests />", () => {
    let fetchQuestHistory;

    beforeEach(() => {
        fetchQuestHistory = jest.fn(() => Promise.resolve(questHistory()));
    });

    const renderScreen = () =>
        render(
            <PaperProvider>
                <ThemeProvider>
                    <NetworkContext.Provider
                        value={{
                            fetchQuestHistory,
                            getChats: jest.fn(() => Promise.resolve([])),
                            getAllChatMetadata: jest.fn(() => Promise.resolve({})),
                            journeys,
                        }}
                    >
                        <FeaturedQuests
                            navigation={mockNavigation}
                            allQuests={allQuests}
                            allJourneys={journeys}
                            snackbarVisible={false}
                            snackbarText=""
                            setSnackbarVisible={jest.fn()}
                            setSnackbarText={jest.fn()}
                        />
                    </NetworkContext.Provider>
                </ThemeProvider>
            </PaperProvider>
        );

    const openFilter = async (screen) => {
        fireEvent.press(screen.getByTestId("filter-icon"));
        expect(await screen.findByText("Filter Quests")).toBeTruthy();
    };

    const waitForHistory = async () => {
        await waitFor(() => expect(fetchQuestHistory).toHaveBeenCalled());
        await act(async () => {
            await fetchQuestHistory.mock.results[0].value;
        });
    };

    it("displays every quest before a filter is applied", async () => {
        const screen = renderScreen();

        expectNames(screen, allQuests.map((quest) => quest.name));
    });

    it("searches for quests containing Dinner", async () => {
        const screen = renderScreen();

        fireEvent.changeText(screen.getByPlaceholderText("Search Quests"), "Dinner");

        expectNames(screen, [organizeDinner.name], [organizeTidy.name, kindnessGiving.name]);
    });

    it("shows only quests with no listed journey when Others is selected", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByText("Others"));
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            ORPHANS,
            [kindnessGiving.name, askSomeone.name, organizeDinner.name]
        );
    });

    it("shows Kindness quests and orphans together when both are selected", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByText("Kindness"));
        fireEvent.press(screen.getByText("Others"));
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            [kindnessGiving.name, askSomeone.name, ...ORPHANS],
            [organizeDinner.name]
        );
    });

    it("shows every quest when every journey and Others are selected", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByText("Kindness"));
        fireEvent.press(screen.getByText("Relationships and Social Interaction"));
        fireEvent.press(screen.getByText("Others"));
        fireEvent.press(screen.getByText("Filter"));

        expectNames(screen, allQuests.map((quest) => quest.name));
    });

    it("hides orphans when every named journey is selected without Others", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByText("Kindness"));
        fireEvent.press(screen.getByText("Relationships and Social Interaction"));
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            [kindnessGiving.name, askSomeone.name, organizeDinner.name],
            ORPHANS
        );
    });

    it("keeps the search query when a journey filter is applied", async () => {
        const screen = renderScreen();

        fireEvent.changeText(screen.getByPlaceholderText("Search Quests"), "organize");
        await openFilter(screen);
        fireEvent.press(screen.getByText("Relationships and Social Interaction"));
        fireEvent.press(screen.getByText("Filter"));

        expect(screen.getByDisplayValue("organize")).toBeTruthy();
        expectNames(screen, [organizeDinner.name], [organizeTidy.name, kindnessGiving.name]);
    });

    it("keeps the journey filter when a search is typed afterwards", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByText("Kindness"));
        fireEvent.press(screen.getByText("Filter"));
        fireEvent.changeText(screen.getByPlaceholderText("Search Quests"), "giving");

        expectNames(
            screen,
            [kindnessGiving.name],
            [askSomeone.name, reminder.name, organizeDinner.name]
        );
    });

    it("leaves the journey filter in place when the search is cleared", async () => {
        const screen = renderScreen();
        await openFilter(screen);
        fireEvent.press(screen.getByText("Kindness"));
        fireEvent.press(screen.getByText("Filter"));
        fireEvent.changeText(screen.getByPlaceholderText("Search Quests"), "giving");

        fireEvent.press(screen.getByTestId("clear-search"));

        expect(screen.queryByDisplayValue("giving")).toBeNull();
        expectNames(
            screen,
            [kindnessGiving.name, askSomeone.name],
            [organizeDinner.name, ...ORPHANS]
        );
    });

    it("keeps journey selections when the filter popup is reopened", async () => {
        const screen = renderScreen();
        await openFilter(screen);
        fireEvent.press(screen.getByText("Kindness"));
        fireEvent.press(screen.getByText("Filter"));

        await openFilter(screen);

        expect(screen.getByRole("checkbox", {name: "Kindness", checked: true})).toBeTruthy();
        expect(
            screen.getByRole("checkbox", {
                name: "Relationships and Social Interaction",
                checked: false,
            })
        ).toBeTruthy();
        expect(screen.getByText("Reset")).toBeTruthy();
        expect(screen.getByText("Filter")).toBeTruthy();
        expect(screen.queryByText("Close")).toBeNull();
    });

    it("clears filter selections with Reset and leaves the search query", async () => {
        const screen = renderScreen();
        fireEvent.changeText(screen.getByPlaceholderText("Search Quests"), "organize");
        await openFilter(screen);
        fireEvent.press(screen.getByText("Kindness"));
        fireEvent.press(screen.getByText("Reset"));

        expect(screen.getByText("Close")).toBeTruthy();
        expect(screen.queryByText("Reset")).toBeNull();
        fireEvent.press(screen.getByText("Close"));

        expect(screen.getByDisplayValue("organize")).toBeTruthy();
        expectNames(screen, [organizeDinner.name, organizeTidy.name], [kindnessGiving.name]);
    });

    it("filters by a time range and excludes quests with no estimated time", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        expect(screen.getAllByText("0 selected")).toHaveLength(3);
        fireEvent.press(screen.getByTestId("filter-time-under5"));
        expect(screen.getByText("1 selected")).toBeTruthy();
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            [makeYourBed.name, organizeDinner.name],
            [meditate.name, kindnessGiving.name, organizeTidy.name, jarOfAwesome.name]
        );
    });

    it("treats selected time ranges as a union", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByTestId("filter-time-under5"));
        fireEvent.press(screen.getByTestId("filter-time-15plus"));
        expect(screen.getByText("2 selected")).toBeTruthy();
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            [makeYourBed.name, organizeDinner.name, kindnessGiving.name, jarOfAwesome.name],
            [askSomeone.name, reminder.name, meditate.name, organizeTidy.name]
        );
    });

    it("filters by difficulty and excludes quests with no difficulty", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByTestId("filter-difficulty-easy"));
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            [jarOfAwesome.name, makeYourBed.name, meditate.name],
            [kindnessGiving.name, askSomeone.name, organizeDinner.name, organizeTidy.name, reminder.name]
        );
    });

    it("requires a quest to match every active section", async () => {
        const screen = renderScreen();
        await openFilter(screen);

        fireEvent.press(screen.getByTestId("filter-time-under5"));
        fireEvent.press(screen.getByTestId("filter-difficulty-easy"));
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            [makeYourBed.name],
            [jarOfAwesome.name, meditate.name, organizeDinner.name, kindnessGiving.name]
        );
    });

    it("shows quests completed inside the selected recent window", async () => {
        const screen = renderScreen();
        await waitForHistory();
        await openFilter(screen);

        fireEvent.press(screen.getByTestId("filter-recent-24h"));
        fireEvent.press(screen.getByText("Filter"));

        expectNames(
            screen,
            [jarOfAwesome.name, organizeDinner.name],
            [kindnessGiving.name, askSomeone.name, makeYourBed.name, reminder.name, meditate.name]
        );
    });

    it("uses the widest selected window and ignores quests that were never submitted", async () => {
        const screen = renderScreen();
        await waitForHistory();
        await openFilter(screen);

        fireEvent.press(screen.getByTestId("filter-recent-7d"));
        fireEvent.press(screen.getByText("Filter"));
        expectNames(
            screen,
            [jarOfAwesome.name, organizeDinner.name, kindnessGiving.name],
            [askSomeone.name, makeYourBed.name, reminder.name]
        );

        await openFilter(screen);
        fireEvent.press(screen.getByTestId("filter-recent-30d"));
        fireEvent.press(screen.getByText("Filter"));
        expectNames(
            screen,
            [jarOfAwesome.name, organizeDinner.name, kindnessGiving.name, askSomeone.name],
            [makeYourBed.name, reminder.name, meditate.name, organizeTidy.name]
        );
    });

    it("keeps a recent-completion filter when a search is applied", async () => {
        const screen = renderScreen();
        await waitForHistory();
        await openFilter(screen);
        fireEvent.press(screen.getByTestId("filter-recent-24h"));
        fireEvent.press(screen.getByText("Filter"));

        fireEvent.changeText(screen.getByPlaceholderText("Search Quests"), "organize");

        expectNames(screen, [organizeDinner.name], [organizeTidy.name, jarOfAwesome.name]);
    });

    it("turns the recent filter off when the same option is selected again", async () => {
        const screen = renderScreen();
        await waitForHistory();
        await openFilter(screen);

        fireEvent.press(screen.getByTestId("filter-recent-24h"));
        fireEvent.press(screen.getByTestId("filter-recent-24h"));
        expect(screen.getByText("Close")).toBeTruthy();
        fireEvent.press(screen.getByText("Close"));

        expectNames(screen, allQuests.map((quest) => quest.name));
    });
});
