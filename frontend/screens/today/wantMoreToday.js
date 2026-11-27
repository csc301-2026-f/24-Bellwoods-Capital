/** Progress for one active journey: the next unfinished quest, the one after it, and everything left. */
export const summarizeJourney = (journey, progress) => {
    const list = Array.isArray(progress) && progress.length ? progress : (journey.quests || []);
    const done = list.filter((quest) => quest.completed).length;
    const next = list.find((quest) => !quest.completed) || null;
    const afterIndex = next ? list.indexOf(next) + 1 : -1;
    const after = afterIndex >= 0 && afterIndex < list.length ? list[afterIndex] : null;
    const remaining = list.filter((quest) => !quest.completed);
    return {journey, next, after, remaining, done, total: list.length};
};

/**
 * The journey's first unfinished quest you haven't already done today, or null.
 * Progress only counts quests done from the journey, so ones done elsewhere today can still show as unfinished.
 */
export const upNextInJourney = (summary, doneToday = []) => {
    if (!summary || !summary.next) return null;
    const done = new Set((doneToday || []).map((h) => h.quest_name));
    const remaining = Array.isArray(summary.remaining) ? summary.remaining : [summary.next, summary.after].filter(Boolean);
    return remaining.find((quest) => !done.has(quest.name)) || null;
};

/**
 * What "Want more today?" should offer.
 * The first summary is the journey already featured on Today, so it is skipped.
 * Other active journeys contribute their next quest you haven't already done today.
 * With none left, personalized recommendations are returned and marked as such.
 */
export const wantMoreToday = (summaries, recommendations = [], doneToday = []) => {
    const list = Array.isArray(summaries) ? summaries : [];
    const featuredId = list[0] && list[0].journey ? list[0].journey.id : undefined;
    const fromJourneys = list
        .filter((summary) => summary && summary.journey && summary.journey.id !== featuredId)
        .map((summary) => ({quest: upNextInJourney(summary, doneToday), journey: summary.journey, kind: "journey"}))
        .filter((item) => item.quest)
        .slice(0, 2);
    if (fromJourneys.length) {
        return fromJourneys;
    }
    const done = new Set((doneToday || []).map((h) => h.quest_name));
    return (Array.isArray(recommendations) ? recommendations : [])
        .filter((quest) => quest && quest.name && !done.has(quest.name))
        .slice(0, 2)
        .map((quest) => ({quest, journey: null, kind: "recommendation"}));
};
