import {notificationRoute} from "../utils/notificationRoute";

// Tapping a reminder (PR #49 review): streak reminders open Today, quest reminders open that quest.
describe("notificationRoute", () => {
    const today = ["Tabs", {screen: "TodayTab", params: {screen: "Today"}}];

    it("opens Today for a streak reminder", () => {
        expect(notificationRoute({type: "streak_reminder"})).toEqual(today);
    });

    it("opens the quest for a quest reminder", () => {
        const quest = {id: 7, name: "Walk outside"};
        expect(notificationRoute({type: "quest_reminder", questId: 7, quest})).toEqual(
            ["Tabs", {screen: "TodayTab", params: {screen: "Quest Details", params: {quest}, initial: false}}]);
    });

    it("opens Today for an older quest reminder that only has the id", () => {
        expect(notificationRoute({type: "quest_reminder", questId: 7})).toEqual(today);
    });

    it("opens buddy requests with back navigation to Buddies", () => {
        expect(notificationRoute({type: "buddy_request"})).toEqual(
            ["Tabs", {screen: "BuddiesTab", params: {screen: "SeeBuddyRequest", initial: false}}]);
    });

    it("opens nothing for other notifications", () => {
        expect(notificationRoute({type: "unrelated"})).toBeNull();
        expect(notificationRoute(undefined)).toBeNull();
    });

    it("passes the buddy notification identifier to the request screen", () => {
        expect(notificationRoute({type: "buddy_request"}, "request-2")).toEqual(
            ["Tabs", {screen: "BuddiesTab", params: {
                screen: "SeeBuddyRequest", initial: false,
                params: {notificationIdentifier: "request-2"},
            }}]);
    });
});
