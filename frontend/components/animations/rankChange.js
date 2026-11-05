// Pure helpers for the leaderboard rank-up animation. No React here, so they
// are easy to unit test.

/**
 * Compare two rankings (arrays of usernames, best first) and report whether
 * `username` moved up.
 *
 * Returns {oldIndex, newIndex, ranksGained} when the user moved up, otherwise
 * null (moved down, stayed, or missing from either ranking).
 */
export function computeRankChange(previousUsernames, nextUsernames, username) {
    if (!username || !previousUsernames || !nextUsernames) return null;
    const oldIndex = previousUsernames.indexOf(username);
    const newIndex = nextUsernames.indexOf(username);
    if (oldIndex === -1 || newIndex === -1 || newIndex >= oldIndex) return null;
    return {oldIndex, newIndex, ranksGained: oldIndex - newIndex};
}

/**
 * How many row heights the row at `index` (its new position) starts offset
 * by, so the list first looks the way it did before the refresh.
 *
 * - The user's row starts at its old spot, `ranksGained` rows lower.
 * - Rows the user passed were pushed down one spot, so they start one row
 *   higher (-1).
 * - Every other row does not move (0).
 */
export function slotsToTravel(rankUp, index, isMover) {
    if (!rankUp) return 0;
    const {oldIndex, newIndex} = rankUp;
    if (isMover) return oldIndex - newIndex;
    if (index > newIndex && index <= oldIndex) return -1;
    return 0;
}

/**
 * The user's row sifts up one place at a time. Step 1 swaps it with the row
 * that was just above it, step 2 with the next one up, and so on. Returns
 * which step moves the passed row now at `index` (1-based), or 0 for rows
 * that are not passed.
 */
export function siftStep(rankUp, index) {
    if (!rankUp) return 0;
    const {oldIndex, newIndex} = rankUp;
    if (index <= newIndex || index > oldIndex) return 0;
    return oldIndex - index + 1;
}

// Sift timeline, in ms after Continue is tapped.
export const SIFT_START_MS = 150; // starts while the celebration is still dissolving
const SIFT_HOLD_MS = 300; // pause before the rank-up is cleared

/**
 * How long the whole climb takes. It is one continuous glide, a little longer
 * for each place gained, capped so big jumps don't drag.
 */
export function siftDurationMs(places) {
    return Math.min(1000 + Math.max(places, 1) * 250, 3000);
}

/**
 * The part of the climb (as fractions 0–1 of it) during which the passed row
 * now at `index` drops down one place, i.e. while the user's row is moving
 * past it. Null for rows that are not passed.
 *
 * `overlap` (in places) widens each window on both sides, so neighbouring
 * rows start moving before the previous one has stopped.
 */
export function siftWindow(rankUp, index, overlap = 0) {
    const step = siftStep(rankUp, index);
    if (!step) return null;
    const places = rankUp.oldIndex - rankUp.newIndex;
    return [
        Math.max(0, (step - 1 - overlap) / places),
        Math.min(1, (step + overlap) / places),
    ];
}

/** Gentle start and end: 0 → 1 over t = 0 → 1. */
export const easeInOutSine = (t) => (1 - Math.cos(Math.PI * t)) / 2;

/**
 * Interpolation ranges that follow `curve` from `from` to `to` while the
 * progress goes from `start` to `end`. Native-driver interpolations can't
 * take an easing function, so the curve is sampled into points instead.
 */
export function smoothRange(start, end, from, to, curve = easeInOutSine, samples = 10) {
    const inputRange = [];
    const outputRange = [];
    for (let i = 0; i <= samples; i += 1) {
        const t = i / samples;
        inputRange.push(start + (end - start) * t);
        outputRange.push(from + (to - from) * curve(t));
    }
    return {inputRange, outputRange};
}

/** Time from the celebration closing until the climb has finished. */
export function siftTotalMs(places) {
    return SIFT_START_MS + siftDurationMs(places) + SIFT_HOLD_MS;
}

/** English ordinal suffix: 1 → "st", 2 → "nd", 3 → "rd", 4 → "th", 11 → "th", 22 → "nd". */
export function ordinalSuffix(n) {
    const lastTwo = n % 100;
    if (lastTwo >= 11 && lastTwo <= 13) return 'th';
    return {1: 'st', 2: 'nd', 3: 'rd'}[n % 10] || 'th';
}

/** "You went up 1 place" / "You went up 3 places" */
export function formatPlacesUp(ranksGained) {
    return `You went up ${ranksGained} ${ranksGained === 1 ? 'place' : 'places'}`;
}
