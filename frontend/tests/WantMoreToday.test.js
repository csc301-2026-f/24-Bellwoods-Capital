import React from "react";
import {screen} from "@testing-library/react-native";
import TodayScreen from "../screens/today/TodayScreen";
import {summarizeJourney, wantMoreToday} from "../screens/today/wantMoreToday";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

const kindness = {
    id: 1,
    name: "Kindness",
    quests: [
        {id: 10, name: "Be kind", completed: true},
        {id: 11, name: "Write a note", completed: false},
    ],
};
const sleep = {
    id: 2,
    name: "Sleep",
    quests: [
        {id: 20, name: "Lights out", completed: false, estimated_time: 10, difficulty: 2},
        {id: 21, name: "No screens", completed: false},
    ],
};
const randomQuest = {id: 99, name: "Random Featured", estimated_time: 4, difficulty: 1};
const recommended = {id: 50, name: "Stretch", estimated_time: 5, difficulty: 2};

describe("want more today selection", () => {
    it("summarizes the next unfinished quest in a journey", () => {
        const summary = summarizeJourney(kindness, kindness.quests);

        expect(summary.next.name).toBe("Write a note");
        expect(summary.done).toBe(1);
        expect(summary.total).toBe(2);
        expect(summary.after).toBeNull();
    });

    it("offers the next quest from another active journey and skips the featured one", () => {
        const summaries = [summarizeJourney(kindness, kindness.quests), summarizeJourney(sleep, sleep.quests)];
        const items = wantMoreToday(summaries, [recommended]);

        expect(items).toEqual([
            {quest: sleep.quests[0], journey: sleep, kind: "journey"},
        ]);
    });

    it("uses labelled recommendations only when no other journey has a quest left", () => {
        const items = wantMoreToday([summarizeJourney(kindness, kindness.quests)], [recommended, null]);

        expect(items).toEqual([{quest: recommended, journey: null, kind: "recommendation"}]);
        expect(wantMoreToday([], {error: "nope"})).toEqual([]);
    });
});

const renderToday = (network) => renderScreen(TodayScreen, {
    network: {
        journeys: [kindness, sleep],
        streak: {streak: 1, longest_streak: 3},
        fetchQuestHistory: jest.fn().mockResolvedValue([
            {quest_name: "Be kind", submit_time: new Date().toISOString()},
        ]),
        getActiveJourneys: jest.fn().mockResolvedValue([kindness, sleep]),
        getJourneyProgress: jest.fn((id) => Promise.resolve(id === 1 ? kindness.quests : sleep.quests)),
        getFeaturedQuests: jest.fn().mockResolvedValue([randomQuest]),
        getStreak: jest.fn().mockResolvedValue({}),
        getRecommendedQuests: jest.fn().mockResolvedValue([recommended]),
        ...network,
    },
});

describe("<TodayScreen /> Want more today", () => {
    it("shows the next quest from the other active journey", async () => {
        const getRecommendedQuests = jest.fn().mockResolvedValue([recommended]);
        renderToday({getRecommendedQuests});

        expect(await screen.findByText("Lights out")).toBeTruthy();
        expect(screen.getByTestId("want-more-today")).toBeTruthy();
        expect(screen.queryByText("Picked for you")).toBeNull();
        expect(screen.queryByText("Random Featured")).toBeNull();
        expect(getRecommendedQuests).not.toHaveBeenCalled();
    });

    it("labels a recommendation when the user has no other active journey", async () => {
        renderToday({
            journeys: [kindness],
            getActiveJourneys: jest.fn().mockResolvedValue([kindness]),
        });

        expect(await screen.findByText("Picked for you")).toBeTruthy();
        expect(screen.getByText("Stretch")).toBeTruthy();
        expect(screen.getByText("Recommended · 5 min · Easy")).toBeTruthy();
        expect(screen.queryByText("Random Featured")).toBeNull();
    });
});
