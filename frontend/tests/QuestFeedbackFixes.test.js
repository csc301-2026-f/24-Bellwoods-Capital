import React from "react";
import {fireEvent, render, screen} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import TodayScreen, {activeJourneyQuests} from "../screens/today/TodayScreen";
import {upNextInJourney, wantMoreToday} from "../screens/today/wantMoreToday";
import Illustration from "../ui/Illustration";
import {journeyPhoto, questPhoto} from "../utils/questHelpers";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.useRealTimers();

// Partner feedback, Nov 2026: photos people attach to their quests, public quests on profiles, and
// "Want more today?" suggesting the next quest in your active journeys.

describe("quest photos", () => {
    const photo = "https://res.cloudinary.com/demo/image/upload/v1/media/assets/walk";

    it("uses the photo someone attached to their own quest", () => {
        expect(questPhoto({media: photo, is_user_quest: true})).toBe(photo);
        expect(questPhoto({media: photo, is_user_quest: "True"})).toBe(photo);
        expect(questPhoto({media: photo, user_name: "robbie"})).toBe(photo);
    });

    // Partner feedback, Nov 27 2026: built-in quests and journeys show their own photos again, not category art.
    it("uses the photo of a built-in quest or journey", () => {
        expect(questPhoto({media: photo})).toBe(photo);
        expect(questPhoto({media: photo, user_name: null})).toBe(photo);
        expect(journeyPhoto({media: photo})).toBe(photo);
        expect(journeyPhoto({media: photo, user_name: ""})).toBe(photo);
        expect(journeyPhoto({media: photo, is_user_journey: true})).toBe(photo);
    });

    it("keeps the category art when there is no usable photo", () => {
        expect(questPhoto({media: null, is_user_quest: true})).toBeNull();
        expect(questPhoto({media: "  "})).toBeNull();
        expect(questPhoto({media: "media/assets/walk", is_user_quest: true})).toBeNull();
        expect(questPhoto(null)).toBeNull();
        expect(journeyPhoto({media: null})).toBeNull();
        expect(journeyPhoto(undefined)).toBeNull();
    });

    it("draws the photo over the art, and drops it if it can't load", () => {
        const {getByTestId, queryByTestId} = render(<Illustration name="kindness" uri={photo}/>);
        expect(getByTestId("quest-photo").props.source).toEqual({uri: photo});
        fireEvent(getByTestId("quest-photo"), "error");
        expect(queryByTestId("quest-photo")).toBeNull();
    });

    it("draws only the art without a photo", () => {
        const {queryByTestId} = render(<Illustration name="kindness"/>);
        expect(queryByTestId("quest-photo")).toBeNull();
    });
});

describe("Want more today?", () => {
    const kindness = {id: 14, name: "Kindness"};
    const sleep = {id: 18, name: "Sleep"};
    const focus = {id: 21, name: "Focus"};
    const recommended = [{id: 1, name: "Stretch"}, {id: 2, name: "Call a friend"}, {id: 3, name: "Journal"}];
    const names = (items) => items.map((i) => i.quest.name);

    it("suggests the next quest in the other active journeys, skipping the one Today leads with", () => {
        const journeys = [
            {journey: kindness, next: {id: 5, name: "Give a compliment"}, after: {id: 6, name: "Hold a door"}},
            {journey: sleep, next: {id: 9, name: "No screens"}, after: null},
        ];
        const items = wantMoreToday(journeys, recommended, [{quest_name: "Something else"}]);
        expect(names(items)).toEqual(["No screens"]);
        expect(items[0].journey).toBe(sleep);
        expect(items[0].kind).toBe("journey");
    });

    it("skips every journey quest you already did today, not just the next one", () => {
        const remaining = [{id: 5, name: "Give a compliment"}, {id: 6, name: "Hold a door"}, {id: 7, name: "Thank someone"}];
        const journeys = [
            {journey: focus, next: {id: 1, name: "Breathe"}, remaining: [{id: 1, name: "Breathe"}]},
            {journey: kindness, next: remaining[0], after: remaining[1], remaining},
        ];
        const today = [{quest_name: "Give a compliment"}, {quest_name: "Hold a door"}];
        const items = wantMoreToday(journeys, recommended, today);
        expect(names(items)).toEqual(["Thank someone"]);
        expect(items[0].journey).toBe(kindness);
        expect(upNextInJourney(journeys[1], today).name).toBe("Thank someone");
    });

    it("falls back to the following quest without a full remaining list", () => {
        const journey = {journey: kindness, next: {id: 5, name: "Give a compliment"}, after: {id: 6, name: "Hold a door"}};
        expect(upNextInJourney(journey, [{quest_name: "Give a compliment"}]).name).toBe("Hold a door");
    });

    it("has no journey suggestion once you did all of its remaining quests today", () => {
        const remaining = [{id: 5, name: "Give a compliment"}, {id: 6, name: "Hold a door"}];
        const journeys = [
            {journey: focus, next: {id: 1, name: "Breathe"}},
            {journey: kindness, next: remaining[0], after: remaining[1], remaining},
        ];
        const today = [{quest_name: "Give a compliment"}, {quest_name: "Hold a door"}];
        expect(upNextInJourney(journeys[1], today)).toBeNull();
        const items = wantMoreToday(journeys, recommended, today);
        expect(names(items)).toEqual(["Stretch", "Call a friend"]);
        expect(items.every((i) => i.kind === "recommendation")).toBe(true);
    });

    it("falls back to recommendations with no other active journey, leaving out today's quest", () => {
        const items = wantMoreToday([], recommended, [{quest_name: "Stretch"}]);
        expect(names(items)).toEqual(["Call a friend", "Journal"]);
        expect(items.every((i) => i.journey === null)).toBe(true);
    });

    it("loads every active journey but only alerts once when offline", async () => {
        const context = {
            getActiveJourneys: jest.fn(async () => [{id: 14, name: "Kindness"}, {id: 18, name: "Sleep"}]),
            getJourneyProgress: jest.fn(async () => [{id: 5, name: "Give a compliment", completed: true},
                {id: 6, name: "Hold a door", completed: false}]),
        };
        const journeys = await activeJourneyQuests(context);
        expect(journeys.map((j) => j.next.name)).toEqual(["Hold a door", "Hold a door"]);
        expect(journeys[0].remaining.map((q) => q.name)).toEqual(["Hold a door"]);
        expect(context.getJourneyProgress.mock.calls).toEqual([[14, {quiet: false}], [18, {quiet: true}]]);
    });

    it("shows at most two journey quests", () => {
        const journeys = [1, 2, 3, 4].map((n) => ({journey: {id: n, name: `J${n}`}, next: {id: 10 + n, name: `Q${n}`}}));
        expect(names(wantMoreToday(journeys, recommended, []))).toEqual(["Q2", "Q3"]);
    });
});

describe("Today's journey card", () => {
    const quests = [{id: 5, name: "Give a compliment"}, {id: 6, name: "Hold a door"}, {id: 7, name: "Thank someone"}];
    const doneToday = (...names) => names.map((quest_name) => ({quest_name, submit_time: new Date().toISOString()}));
    // Journey progress counts none of these as done: the quests were done from outside the journey.
    const network = (history, list = quests) => ({
        journeys: [{id: 14, name: "Kindness"}],
        fetchQuestHistory: jest.fn(async () => history),
        getActiveJourneys: jest.fn(async () => [{id: 14, name: "Kindness"}]),
        getJourneyProgress: jest.fn(async () => list.map((q) => ({...q, completed: false}))),
        getFeaturedQuests: jest.fn(async () => []),
        getStreak: jest.fn(async () => null),
    });

    it("shows the next quest you haven't done today", async () => {
        renderScreen(TodayScreen, {network: network(doneToday("Give a compliment", "Hold a door"))});
        expect(await screen.findByText("Next: Thank someone")).toBeTruthy();
    });

    it("says you're caught up instead of naming a quest you already did today", async () => {
        renderScreen(TodayScreen, {network: network(doneToday("Give a compliment", "Hold a door"), quests.slice(0, 2))});
        expect(await screen.findByText("All caught up today")).toBeTruthy();
        expect(screen.queryByText(/^Next:/)).toBeNull();
    });
});

describe("public quests on a profile", () => {
    const profile = (extra = {}) => ({
        username: "robbie", firstname: "Robbie", lastname: "R", level: 3, xp_carryover: 40, is_private: false,
        public_quests: [{id: 588, name: "Testing on Nov 9", estimated_time: 5, is_user_quest: true,
            media: "https://res.cloudinary.com/demo/image/upload/v1/media/assets/x"}],
        ...extra,
    });
    const network = (extra = {}) => ({
        fetchBuddyByUsername: jest.fn(async () => false),
        fetchUserByUsername: jest.fn(async () => profile()),
        ...extra,
    });

    it("shows their public quests with the photo they attached", async () => {
        renderScreen(ProfileScreen, {network: network(), params: {username: "robbie"}});
        // They're on the profile's Quests tab (#134)
        fireEvent.press(await screen.findByText("Quests"));
        expect(await screen.findByText("Testing on Nov 9")).toBeTruthy();
        expect(screen.getByTestId("quest-photo")).toBeTruthy();
    });

});
