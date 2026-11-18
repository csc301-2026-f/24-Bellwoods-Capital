// Helpers shared by the redesigned quest screens.
import {categoryForJourney} from "../theme/tokens";
import {DIFFICULTY_BUCKETS} from "../screens/filters/difficultyFilter";

/** Map of quest id -> the built-in journey it belongs to. */
export const journeyByQuestId = (journeys = []) => {
    const map = new Map();
    (Array.isArray(journeys) ? journeys : []).forEach((journey) => {
        (journey.quests || []).forEach((quest) => {
            const id = typeof quest === "object" ? quest.id : quest;
            if (!map.has(id)) map.set(id, journey);
        });
    });
    return map;
};

/** Category key for a quest, from its journey name (quests outside a journey use "focus"). */
export const categoryForQuest = (quest, journeyMap, journey) => {
    const j = journey || (journeyMap && quest ? journeyMap.get(quest.id) : null);
    return categoryForJourney(j ? j.name : "");
};

/**
 * The photo someone attached to a quest they made, or null.
 * Built-in quests keep the category art (their old stock photos don't match the app's look).
 */
export const questPhoto = (quest) => {
    if (!quest) return null;
    const userMade = quest.is_user_quest === true || quest.is_user_quest === "True" || quest.user_name !== undefined;
    const media = typeof quest.media === "string" ? quest.media.trim() : "";
    return userMade && /^https?:\/\//i.test(media) ? media : null;
};

/** The photo someone attached to a journey they made, or null. Built-in journeys keep the category art. */
export const journeyPhoto = (journey) => {
    if (!journey) return null;
    const userMade = journey.is_user_journey === true || journey.is_user_journey === "True" || journey.user_name !== undefined;
    const media = typeof journey.media === "string" ? journey.media.trim() : "";
    return userMade && /^https?:\/\//i.test(media) ? media : null;
};

/** Short display name for a journey, for chips and meta lines. */
export const shortJourneyName = (name = "") =>
    name.replace(/^Strengthening an? /i, "").replace(/ and Social Interaction$/i, "").replace(/ Journey$/i, "");

/** Short journey label for meta lines: "Kindness", "Sleep", or "Other". */
export const journeyLabel = (quest, journeyMap, journey) => {
    const j = journey || (journeyMap && quest ? journeyMap.get(quest.id) : null);
    if (!j) return quest && quest.is_ai_generated ? "For you" : "Other";
    return shortJourneyName(j.name);
};

export const difficultyLabel = (level) => {
    const n = Number(level);
    if (level === null || level === undefined || Number.isNaN(n)) return null;
    const bucket = DIFFICULTY_BUCKETS.find((b) => b.matches(n));
    return bucket ? bucket.label : null;
};

export const minutesLabel = (minutes) => {
    const n = Number(minutes);
    return minutes === null || minutes === undefined || Number.isNaN(n) ? null : `${n} min`;
};

/** "Kindness · 2 min · Easy" */
export const questMeta = (quest, journeyMap, journey) =>
    [journeyLabel(quest, journeyMap, journey), minutesLabel(quest.estimated_time), difficultyLabel(quest.difficulty)]
        .filter(Boolean)
        .join(" · ");

const PLACEHOLDERS = new Set(["", "placeholder", "explanation", "none", "null"]);

/** Returns text unless it is empty or one of the backend's placeholder defaults. */
export const realText = (text) => {
    if (text === null || text === undefined) return null;
    const t = String(text).trim();
    return PLACEHOLDERS.has(t.toLowerCase()) ? null : t;
};

/** Joins hard-wrapped lines into flowing text, keeping blank-line paragraph breaks. */
export const paragraph = (text) => {
    const t = realText(text);
    return t ? t.replace(/\r/g, "").replace(/([^\n])\n(?!\n)/g, "$1 ").replace(/[ \t]+/g, " ") : null;
};

/** Splits instructions into steps: numbered lines ("1) ...", "2. ...") or paragraphs. */
export const splitSteps = (text) => {
    const t = realText(text);
    if (!t) return [];
    const numbered = t.split(/\s*(?:^|\n)\s*\d+[.)]\s+/).map((s) => s.trim()).filter(Boolean);
    if (numbered.length > 1) return numbered;
    const lines = t.split(/\n+/).map((s) => s.trim()).filter(Boolean);
    return lines.length > 1 ? lines : [t];
};

const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** History entries as an array (the backend returns an object with an error for an empty history). */
export const historyList = (history) => (Array.isArray(history) ? history : []);

export const completedToday = (history, now = new Date()) =>
    historyList(history).filter((h) => h.submit_time && sameDay(new Date(h.submit_time), now));

/** The last seven days, oldest first, each marked done if a quest was submitted that day. */
export const lastSevenDays = (history, now = new Date()) => {
    const letters = ["S", "M", "T", "W", "T", "F", "S"];
    const done = historyList(history).map((h) => new Date(h.submit_time));
    return Array.from({length: 7}).map((_, i) => {
        const day = new Date(now);
        day.setDate(now.getDate() - (6 - i));
        return {
            label: letters[day.getDay()],
            today: i === 6,
            done: done.some((d) => sameDay(d, day)),
        };
    });
};

export const greeting = (now = new Date()) => {
    const h = now.getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
};

export const longDate = (now = new Date()) =>
    now.toLocaleDateString("en-US", {weekday: "long", month: "long", day: "numeric"});

export const shortTime = (iso) =>
    new Date(iso).toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"}).toLowerCase();

/** "Today", "Yesterday", "Mon", or "Oct 9". */
export const relativeDay = (iso, now = new Date()) => {
    const d = new Date(iso);
    if (sameDay(d, now)) return "Today";
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return "Yesterday";
    const diff = (now - d) / 86400000;
    if (diff < 7) return d.toLocaleDateString("en-US", {weekday: "short"});
    return d.toLocaleDateString("en-US", {month: "short", day: "numeric"});
};
