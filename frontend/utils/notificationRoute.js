// Shared destinations for push and local notification taps, as navigation.navigate() arguments.
// Returns null for notifications that don't open anything.

const TODAY = ["Tabs", {screen: "TodayTab", params: {screen: "Today"}}];

export const notificationRoute = (data, notificationIdentifier) => {
    if (!data) return null;
    // Regular, system, and shared-quest pushes use the same chat destination.
    // Older pushes have no chat ID, so there is no reliable chat to open.
    if (data.type === "chat_message") {
        if (typeof data.chat_id !== "string" || !data.chat_id.trim()) return null;
        // Keep the Buddies root below Chat for Back navigation on cold starts.
        return ["Tabs", {screen: "BuddiesTab", params: {
            screen: "Chat", initial: false,
            params: {chat_id: data.chat_id, fromNotification: true,
                ...(notificationIdentifier ? {notificationIdentifier} : {})},
        }}];
    }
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
