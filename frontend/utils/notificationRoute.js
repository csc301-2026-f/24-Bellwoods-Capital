// Shared destinations for push and local notification taps, as navigation.navigate() arguments.
// Returns null for notifications that don't open anything.

const TODAY = ["Tabs", {screen: "TodayTab", params: {screen: "Today"}}];

export const notificationRoute = (data, notificationIdentifier) => {
    if (!data) return null;
    if (data.type === "buddy_request") {
        // Keep the Buddies root beneath the request screen so Back has somewhere to go.
        return ["Tabs", {screen: "BuddiesTab", params: {
            screen: "SeeBuddyRequest", initial: false,
            // A new tap must refresh the list even when this screen is already focused.
            ...(notificationIdentifier ? {params: {notificationIdentifier}} : {}),
        }}];
    }
    if (data.type === "streak_reminder") return TODAY;
    if (data.type === "quest_reminder") {
        // Reminders set before this change only carry the quest id, so they open Today instead.
        if (!data.quest?.id) return TODAY;
        return ["Tabs", {screen: "TodayTab", params: {screen: "Quest Details", params: {quest: data.quest}, initial: false}}];
    }
    return null;
};
