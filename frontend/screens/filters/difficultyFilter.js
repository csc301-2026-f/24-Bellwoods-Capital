// Difficulty filter: groups a quest's difficulty (scale of 1-10) into named levels.
export const DIFFICULTY_BUCKETS = [
    {id: "easy", label: "Easy", matches: (level) => level >= 1 && level <= 3},
    {id: "medium", label: "Medium", matches: (level) => level >= 4 && level <= 6},
    {id: "hard", label: "Hard", matches: (level) => level >= 7 && level <= 10},
];

/**
 * Returns true if the quest passes the difficulty filter.
 * - Nothing selected: the filter is off, so every quest passes.
 * - Otherwise the quest must fall in ANY selected level (OR).
 * - A quest with no difficulty never matches a selected level.
 */
export const matchesDifficulty = (quest, selectedIds) => {
    if (!selectedIds || selectedIds.size === 0) {
        return true;
    }
    const level = quest.difficulty;
    if (level === null || level === undefined || Number.isNaN(Number(level))) {
        return false;
    }
    return DIFFICULTY_BUCKETS.some(
        (bucket) => selectedIds.has(bucket.id) && bucket.matches(Number(level))
    );
};
