/** Progress for one active journey: the next unfinished quest, and the one after it. */
export const summarizeJourney = (journey, progress) => {
    const list = Array.isArray(progress) && progress.length ? progress : (journey.quests || []);
    const done = list.filter((quest) => quest.completed).length;
    const next = list.find((quest) => !quest.completed) || null;
    const afterIndex = next ? list.indexOf(next) + 1 : -1;
    const after = afterIndex >= 0 && afterIndex < list.length ? list[afterIndex] : null;
    return {journey, next, after, done, total: list.length};
};

/**
 * What "Want more today?" should offer.
 * The first summary is the journey already featured on Today, so it is skipped.
 * Other active journeys contribute their next unfinished quest.
 * With none left, personalized recommendations are returned and marked as such.
 */
export const wantMoreToday = (summaries, recommendations = []) => {
    const featuredId = summaries[0] && summaries[0].journey ? summaries[0].journey.id : undefined;
    const fromJourneys = (Array.isArray(summaries) ? summaries : [])
        .filter((summary) => summary && summary.next && summary.journey && summary.journey.id !== featuredId)
        .slice(0, 2)
        .map((summary) => ({quest: summary.next, journey: summary.journey, kind: "journey"}));
    if (fromJourneys.length) {
        return fromJourneys;
    }
    return (Array.isArray(recommendations) ? recommendations : [])
        .filter((quest) => quest && quest.name)
        .slice(0, 2)
        .map((quest) => ({quest, journey: null, kind: "recommendation"}));
};
