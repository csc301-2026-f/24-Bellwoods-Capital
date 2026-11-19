import {notificationRoute} from "../utils/notificationRoute";

// Tapping a reminder (PR #49 review): streak reminders open Today, quest reminders open that quest.
describe("notificationRoute", () => {
    // Verify the payload contract shared with backend message senders and cold-start Back behavior.
    it("opens a message's chat with Back navigation to Buddies", () => {
        expect(notificationRoute({type: "chat_message", chat_id: "chat-1"}, "message-1")).toEqual(
            ["Tabs", {screen: "BuddiesTab", params: {screen: "Chat", initial: false,
                params: {chat_id: "chat-1", fromNotification: true, notificationIdentifier: "message-1"}}}]);
    });

    // Missing or malformed IDs must never navigate to an undefined chat.
    it.each([undefined, null, "", "   ", 12, {}])("ignores a message with invalid chat id %p", (chat_id) => {
        expect(notificationRoute({type: "chat_message", chat_id})).toBeNull();
    });

    const today = ["Tabs", {screen: "TodayTab", params: {screen: "Today"}}];

    // Every membership event must use the same chat destination and access fallback as messages.
    describe.each(["chat_created", "chat_member_added", "chat_member_left", "chat_member_removed"])("%s", (type) => {
        it("opens the relevant chat using the existing membership check", () => {
            expect(notificationRoute({type, chat_id: "chat-1"}, "membership-1")).toEqual(
                ["Tabs", {screen: "BuddiesTab", params: {screen: "Chat", initial: false,
                    params: {chat_id: "chat-1", fromNotification: true, notificationIdentifier: "membership-1"}}}]);
        });

        // Old or malformed pushes cannot identify a chat and must not navigate.
        it.each([undefined, null, "", "   ", 12, {}])("ignores invalid chat id %p", (chat_id) => {
            expect(notificationRoute({type, chat_id})).toBeNull();
        });
    });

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

    it.each([undefined, "robbie"])("opens buddy requests with optional sender %p and back navigation", (from) => {
        expect(notificationRoute({type: "buddy_request", from})).toEqual(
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
