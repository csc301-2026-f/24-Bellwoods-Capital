// Time filter: groups a quest's estimated_time (in minutes) into buckets.
// Boundaries are chosen so every whole-minute value falls in exactly one bucket.
export const TIME_BUCKETS = [
    {id: "under5", label: "Under 5 min", matches: (minutes) => minutes < 5},
    {id: "5to14", label: "5-14 min", matches: (minutes) => minutes >= 5 && minutes < 15},
    {id: "15plus", label: "15+ min", matches: (minutes) => minutes >= 15},
];

/**
 * Returns true if the quest passes the time filter.
 * - Nothing selected: the filter is off, so every quest passes.
 * - Otherwise the quest must fall in ANY selected bucket (OR).
 * - A quest with no estimated_time never matches a selected bucket.
 */
export const matchesTime = (quest, selectedIds) => {
    if (!selectedIds || selectedIds.size === 0) {
        return true;
    }
    const minutes = quest.estimated_time;
    if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) {
        return false;
    }
    return TIME_BUCKETS.some(
        (bucket) => selectedIds.has(bucket.id) && bucket.matches(Number(minutes))
    );
};
