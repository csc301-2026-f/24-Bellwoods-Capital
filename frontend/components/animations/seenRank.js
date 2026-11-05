import AsyncStorage from '@react-native-async-storage/async-storage';

// Remembers the last leaderboard rank the user saw, on this phone, so a climb
// earned while they were elsewhere in the app is celebrated when they come
// back to the leaderboard.

/** "2026-10": saved ranks only count within the month they were seen in. */
export function monthTag(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** Storage key for one board, user and period, or null if any is missing. */
export function seenRankKey(board, username, period) {
    if (!board || !username || !period) return null;
    return `thrive.seenRank.${board}.${username}.${period}`;
}

/**
 * The 0-based rank last saw on this board this month, or null. A rank from an
 * earlier month is ignored: XP resets monthly, so it says nothing about now.
 */
export async function readSeenRank(key, month = monthTag()) {
    if (!key) return null;
    try {
        const saved = JSON.parse(await AsyncStorage.getItem(key));
        return saved && saved.month === month && Number.isInteger(saved.index) ? saved.index : null;
    } catch (error) {
        return null;
    }
}

export async function saveSeenRank(key, index, month = monthTag()) {
    if (!key || !Number.isInteger(index) || index < 0) return;
    try {
        await AsyncStorage.setItem(key, JSON.stringify({month, index}));
    } catch (error) {
        // Losing this only means one rank-up might not be celebrated.
    }
}
