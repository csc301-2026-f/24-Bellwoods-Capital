const HOUR_MS = 60 * 60 * 1000;

// "Recently completed" windows. Past month is treated as 30 days.
export const RECENT_OPTIONS = [
    {id: "24h", label: "Past 24 hours", windowMs: 24 * HOUR_MS},
    {id: "7d", label: "Past 7 days", windowMs: 7 * 24 * HOUR_MS},
    {id: "30d", label: "Past month", windowMs: 30 * 24 * HOUR_MS},
];

/**
 * Turns the quest history from fetchQuestHistory() into a Map of
 * quest name -> time (ms since epoch) of the most recent completion.
 * Anything that is not an array of entries (e.g. the backend's
 * {error: ...} reply for a user with no history) gives an empty Map.
 */
export const buildLastCompleted = (history) => {
    const latest = new Map();
    if (!Array.isArray(history)) return latest;
    history.forEach((entry) => {
        const name = entry && entry.quest_name;
        const time = Date.parse(entry && entry.submit_time);
        if (!name || Number.isNaN(time)) return;
        if (!latest.has(name) || time > latest.get(name)) {
            latest.set(name, time);
        }
    });
    return latest;
};

/**
 * True if the quest was completed inside the selected window.
 * Nothing selected = filter off. Quests never completed never match.
 * If more than one window is selected, the widest one is used.
 */
export const matchesRecent = (quest, selectedIds, lastCompleted, now = Date.now()) => {
    if (!selectedIds || selectedIds.size === 0) return true;
    const completedAt = lastCompleted ? lastCompleted.get(quest.name) : undefined;
    if (completedAt === undefined) return false;
    const windows = RECENT_OPTIONS.filter((option) => selectedIds.has(option.id)).map(
        (option) => option.windowMs
    );
    if (windows.length === 0) return false;
    return now - completedAt <= Math.max(...windows);
};
