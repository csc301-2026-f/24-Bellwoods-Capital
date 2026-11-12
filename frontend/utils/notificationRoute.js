// Where tapping a notification should take you, as arguments for navigation.navigate().
// Returns null for notifications that don't open anything.

const TODAY = ["Tabs", {screen: "TodayTab", params: {screen: "Today"}}];

export const notificationRoute = (data) => {
    if (!data) return null;
    if (data.type === "streak_reminder") return TODAY;
    if (data.type === "quest_reminder") {
        // Reminders set before this change only carry the quest id, so they open Today instead.
        if (!data.quest?.id) return TODAY;
        return ["Tabs", {screen: "TodayTab", params: {screen: "Quest Details", params: {quest: data.quest}, initial: false}}];
    }
    if (data.type === "buddy_request") {
        return ["Tabs", {screen: "BuddiesTab", params: {screen: "SeeBuddyRequest", initial: false}}];
    }
    return null;
};
