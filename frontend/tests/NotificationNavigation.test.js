import {createNotificationNavigation, readSavedNotificationResponse, clearSavedNotificationResponse} from "../utils/notificationNavigation";

const response = (type, identifier = "request-1") => ({
    notification: {request: {identifier, content: {data: {type}}}},
});

describe("notification tap navigation", () => {
    let navigation;
    let handler;
    beforeEach(() => {
        navigation = {
            isReady: jest.fn(() => true),
            getRootState: jest.fn(() => ({index: 0, routes: [{name: "Tabs"}], routeNames: ["Welcome", "Setup", "Tabs"]})),
            navigate: jest.fn(),
        };
        handler = createNotificationNavigation(() => navigation);
    });

    it("opens buddy requests and preserves the Buddies root for back navigation", () => {
        handler.receive(response("buddy_request"));
        expect(navigation.navigate).toHaveBeenCalledWith("Tabs", {
            screen: "BuddiesTab", params: {
                screen: "SeeBuddyRequest", initial: false,
                params: {notificationIdentifier: "request-1"},
            },
        });
    });

    it("waits for cold-start navigation and login before opening requests", () => {
        navigation.isReady.mockReturnValue(false);
        handler.receive(response("buddy_request"));
        expect(navigation.navigate).not.toHaveBeenCalled();
        navigation.isReady.mockReturnValue(true);
        navigation.getRootState.mockReturnValue({index: 0, routes: [{name: "Welcome"}], routeNames: ["Welcome", "Setup", "Tabs"]});
        handler.flush();
        expect(navigation.navigate).not.toHaveBeenCalled();
        navigation.getRootState.mockReturnValue({index: 1, routes: [{name: "Welcome"}, {name: "Setup"}], routeNames: ["Welcome", "Setup", "Tabs"]});
        handler.flush();
        expect(navigation.navigate).not.toHaveBeenCalled();
        navigation.getRootState.mockReturnValue({index: 1, routes: [{name: "Setup"}, {name: "Tabs"}], routeNames: ["Welcome", "Setup", "Tabs"]});
        handler.flush();
        expect(navigation.navigate).toHaveBeenCalledTimes(1);
    });

    it("handles a tap only once when delivered by both startup and listener APIs", () => {
        handler.receive(response("buddy_request"));
        handler.receive(response("buddy_request"));
        handler.flush();
        expect(navigation.navigate).toHaveBeenCalledTimes(1);
    });

    it("keeps streak reminders pointing at Today", () => {
        handler.receive(response("streak_reminder"));
        expect(navigation.navigate).toHaveBeenCalledWith("Tabs", {
            screen: "TodayTab", params: {screen: "Today"},
        });
    });

    // Cover deferred delivery, duplicate suppression, and a later tap for a different chat.
    it("queues a message on cold start and opens subsequent chats independently", () => {
        const message = (chat_id, identifier) => ({notification: {request: {identifier,
            content: {data: {type: "chat_message", chat_id}}}}});
        navigation.isReady.mockReturnValue(false);
        handler.receive(message("chat-1", "message-1"));
        expect(navigation.navigate).not.toHaveBeenCalled();
        navigation.isReady.mockReturnValue(true);
        handler.flush();
        handler.receive(message("chat-1", "message-1"));
        expect(navigation.navigate).toHaveBeenCalledTimes(1);
        handler.receive(message("chat-2", "message-2"));
        expect(navigation.navigate).toHaveBeenLastCalledWith("Tabs", {
            screen: "BuddiesTab", params: {screen: "Chat", initial: false,
                params: {chat_id: "chat-2", fromNotification: true, notificationIdentifier: "message-2"}},
        });
        expect(navigation.navigate).toHaveBeenCalledTimes(2);
    });

    // Expo can deliver the same tap at startup and through its listener; defer and deduplicate it.
    it.each(["chat_created", "chat_member_added", "chat_member_left", "chat_member_removed"])(
        "queues %s until navigation is ready and handles duplicate delivery once", (type) => {
            const tap = {notification: {request: {identifier: "membership-1",
                content: {data: {type, chat_id: "chat-1"}}}}};
            navigation.isReady.mockReturnValue(false);
            handler.receive(tap);
            expect(navigation.navigate).not.toHaveBeenCalled();
            navigation.isReady.mockReturnValue(true);
            handler.flush();
            handler.receive(tap);
            expect(navigation.navigate).toHaveBeenCalledTimes(1);
            expect(navigation.navigate).toHaveBeenCalledWith("Tabs", {
                screen: "BuddiesTab", params: {screen: "Chat", initial: false,
                    params: {chat_id: "chat-1", fromNotification: true, notificationIdentifier: "membership-1"}},
            });
        });

    it("clears the saved tap only after the destination can open", () => {
        const clearSavedTap = jest.fn();
        handler = createNotificationNavigation(() => navigation, clearSavedTap);
        navigation.isReady.mockReturnValue(false);
        handler.receive(response("buddy_request"));
        expect(clearSavedTap).not.toHaveBeenCalled();
        navigation.isReady.mockReturnValue(true);
        handler.flush();
        expect(navigation.navigate).toHaveBeenCalledTimes(1);
        expect(clearSavedTap).toHaveBeenCalledTimes(1);
        handler.receive(response("buddy_request"));
        handler.flush();
        expect(clearSavedTap).toHaveBeenCalledTimes(1);
    });

    it("ignores missing or unrelated notification data", () => {
        handler.receive(null);
        handler.receive(response("unrelated"));
        expect(navigation.navigate).not.toHaveBeenCalled();
    });

    it("preserves navigation to quest reminders from main", () => {
        const quest = {id: 7, name: "Walk outside"};
        handler.receive({notification: {request: {identifier: "quest-7", content: {
            data: {type: "quest_reminder", quest},
        }}}});
        expect(navigation.navigate).toHaveBeenCalledWith("Tabs", {
            screen: "TodayTab", params: {screen: "Quest Details", params: {quest}, initial: false},
        });
    });
});

describe("saved notification response compatibility", () => {
    it("supports runtimes without either optional API", async () => {
        await expect(readSavedNotificationResponse({})).resolves.toBeUndefined();
        await expect(clearSavedNotificationResponse({})).resolves.toBeUndefined();
    });

    it("reads and clears through available APIs", async () => {
        const saved = response("buddy_request");
        const notifications = {
            getLastNotificationResponseAsync: jest.fn().mockResolvedValue(saved),
            clearLastNotificationResponseAsync: jest.fn().mockResolvedValue(undefined),
        };
        await expect(readSavedNotificationResponse(notifications)).resolves.toBe(saved);
        await clearSavedNotificationResponse(notifications);
        expect(notifications.clearLastNotificationResponseAsync).toHaveBeenCalledTimes(1);
    });

    it("makes synchronous native errors catchable", async () => {
        const unavailable = () => { throw new Error("Native API unavailable"); };
        await expect(readSavedNotificationResponse({getLastNotificationResponseAsync: unavailable}))
            .rejects.toThrow("Native API unavailable");
        await expect(clearSavedNotificationResponse({clearLastNotificationResponseAsync: unavailable}))
            .rejects.toThrow("Native API unavailable");
    });
});
