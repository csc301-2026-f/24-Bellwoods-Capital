import {createNotificationNavigation} from "../utils/notificationNavigation";

const response = (type, identifier = "request-1") => ({
    notification: {request: {identifier, content: {data: {type}}}},
});

describe("notification tap navigation", () => {
    let navigation;
    let handler;
    beforeEach(() => {
        navigation = {
            isReady: jest.fn(() => true),
            getRootState: jest.fn(() => ({routeNames: ["Tabs"]})),
            navigate: jest.fn(),
        };
        handler = createNotificationNavigation(() => navigation);
    });

    it("opens buddy requests and preserves the Buddies root for back navigation", () => {
        handler.receive(response("buddy_request"));
        expect(navigation.navigate).toHaveBeenCalledWith("Tabs", {
            screen: "BuddiesTab", params: {screen: "SeeBuddyRequest", initial: false},
        });
    });

    it("waits for cold-start navigation and login before opening requests", () => {
        navigation.isReady.mockReturnValue(false);
        handler.receive(response("buddy_request"));
        expect(navigation.navigate).not.toHaveBeenCalled();
        navigation.isReady.mockReturnValue(true);
        navigation.getRootState.mockReturnValue({routeNames: ["Welcome"]});
        handler.flush();
        expect(navigation.navigate).not.toHaveBeenCalled();
        navigation.getRootState.mockReturnValue({routeNames: ["Tabs"]});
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
