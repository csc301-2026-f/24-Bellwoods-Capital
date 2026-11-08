import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

// "Remind me later" for a quest: a one-off notification scheduled on the phone itself (no server involved).
// One reminder per quest per user; finishing the quest cancels it.

const MIN_LEAD_MS = 10 * 60 * 1000; // reminders less than 10 minutes away aren't offered
const keyFor = (username, questId) => `questReminder:${username || "me"}:${questId}`;

export const clockLabel = (date) => date.toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"}).toLowerCase();

export const timeLabel = (date) => {
    const time = clockLabel(date);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return time;
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return date.toDateString() === tomorrow.toDateString() ? `tomorrow at ${time}` : `${date.toDateString()} ${time}`;
};

/** The choices offered in the sheet, skipping any that are too close or already past. */
export const reminderOptions = (now = new Date()) => {
    const at = (days, h, m = 0) => {
        const d = new Date(now);
        d.setDate(d.getDate() + days);
        d.setHours(h, m, 0, 0);
        return d;
    };
    const options = [
        {key: "hour", title: "In an hour", at: new Date(now.getTime() + 60 * 60 * 1000), icon: "clock"},
        {key: "evening", title: "This evening", at: at(0, 19, 30), icon: "sun"},
        {key: "morning", title: "Tomorrow morning", at: at(1, 8), icon: "calendar-blank"},
    ];
    return options.filter((o) => o.at - now > MIN_LEAD_MS && !(o.key === "hour" && o.at.getHours() >= 23));
};

/** A picked clock time as the next moment it happens: later today, or tomorrow if it has passed. */
export const nextAt = (time, now = new Date()) => {
    const d = new Date(now);
    d.setHours(time.getHours(), time.getMinutes(), 0, 0);
    if (d - now < MIN_LEAD_MS) d.setDate(d.getDate() + 1);
    return d;
};

/** The saved reminder for this quest, or null (expired ones are dropped). */
export const loadReminder = async (username, questId) => {
    try {
        const raw = await AsyncStorage.getItem(keyFor(username, questId));
        if (!raw) return null;
        const saved = JSON.parse(raw);
        if (new Date(saved.at) <= new Date()) {
            await AsyncStorage.removeItem(keyFor(username, questId));
            return null;
        }
        return saved;
    } catch {
        return null;
    }
};

/** Asks for permission if needed. Returns "ok", "denied" or "error". */
const ensurePermission = async () => {
    try {
        const current = await Notifications.getPermissionsAsync();
        if (current.granted) return "ok";
        if (!current.canAskAgain) return "denied";
        const asked = await Notifications.requestPermissionsAsync();
        return asked.granted ? "ok" : "denied";
    } catch {
        return "error";
    }
};

/** Schedules (or replaces) the reminder. Returns {status: "ok", reminder} or {status: "denied" | "error"}. */
export const scheduleReminder = async (username, quest, at) => {
    const permission = await ensurePermission();
    if (permission !== "ok") return {status: permission};
    try {
        await cancelReminder(username, quest.id);
        const id = await Notifications.scheduleNotificationAsync({
            content: {
                title: "Your quest is waiting",
                body: quest?.name ? `${quest.name}. A few minutes is all it takes.` : "A few minutes is all it takes.",
                data: {type: "quest_reminder", questId: quest.id, quest},
            },
            trigger: {type: Notifications.SchedulableTriggerInputTypes.DATE, date: at},
        });
        const reminder = {id, at: at.toISOString()};
        await AsyncStorage.setItem(keyFor(username, quest.id), JSON.stringify(reminder));
        return {status: "ok", reminder};
    } catch {
        return {status: "error"};
    }
};

/** Cancels this quest's reminder, if any. Safe to call when there is none. */
export const cancelReminder = async (username, questId) => {
    try {
        const raw = await AsyncStorage.getItem(keyFor(username, questId));
        if (raw) {
            const {id} = JSON.parse(raw);
            if (id) await Notifications.cancelScheduledNotificationAsync(id);
            await AsyncStorage.removeItem(keyFor(username, questId));
        }
    } catch {
        // nothing to cancel
    }
};
