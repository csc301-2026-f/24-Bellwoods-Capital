import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

// A one-off "remind me later" for today's quest, scheduled on the phone itself (no server involved).
// The scheduled reminder is remembered per user and per day, so Today can show it and cancel it.

const DEFAULT_TIME = "19:30:00";
const MIN_LEAD_MS = 10 * 60 * 1000; // a reminder less than 10 minutes away isn't worth setting
const LATEST_HOUR = 23;             // never remind after 11 pm

const keyFor = (username) => `questReminder:${username || "me"}`;
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export const timeLabel = (date) =>
    date.toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"}).toLowerCase();

/**
 * When a reminder would fire: the user's streak reminder time if it is still ahead today,
 * otherwise two hours from now, or null when it is too late in the day.
 */
export const reminderPlan = (hms, now = new Date()) => {
    const [h, m] = (hms || DEFAULT_TIME).split(":").map(Number);
    const atTime = new Date(now);
    atTime.setHours(h || 0, m || 0, 0, 0);
    if (atTime - now > MIN_LEAD_MS) {
        return {at: atTime, label: `Remind me at ${timeLabel(atTime)}`};
    }
    const later = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    if (dayKey(later) === dayKey(now) && later.getHours() < LATEST_HOUR) {
        return {at: later, label: "Remind me in 2 hours"};
    }
    return null;
};

/** Today's saved reminder for this user, or null. Drops reminders from earlier days. */
export const loadReminder = async (username) => {
    try {
        const raw = await AsyncStorage.getItem(keyFor(username));
        if (!raw) return null;
        const saved = JSON.parse(raw);
        if (saved.day !== dayKey(new Date()) || new Date(saved.at) <= new Date()) {
            await AsyncStorage.removeItem(keyFor(username));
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

/** Schedules the reminder. Returns {status: "ok", reminder} or {status: "denied" | "error"}. */
export const scheduleReminder = async (username, quest, at) => {
    const permission = await ensurePermission();
    if (permission !== "ok") return {status: permission};
    try {
        const id = await Notifications.scheduleNotificationAsync({
            content: {
                title: "Today’s quest is waiting",
                body: quest?.name ? `${quest.name}. A few minutes is all it takes.` : "A few minutes is all it takes.",
                data: {type: "quest_reminder"},
            },
            trigger: {type: Notifications.SchedulableTriggerInputTypes.DATE, date: at},
        });
        const reminder = {id, day: dayKey(at), at: at.toISOString()};
        await AsyncStorage.setItem(keyFor(username), JSON.stringify(reminder));
        return {status: "ok", reminder};
    } catch (e) {
        console.log("scheduleReminder failed", e);
        return {status: "error"};
    }
};

/** Cancels today's reminder, if any. */
export const cancelReminder = async (username, reminder) => {
    try {
        if (reminder?.id) await Notifications.cancelScheduledNotificationAsync(reminder.id);
        await AsyncStorage.removeItem(keyFor(username));
    } catch (e) {
        console.log("cancelReminder failed", e);
    }
};
