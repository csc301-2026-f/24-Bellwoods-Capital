import {TIME_BUCKETS, matchesTime} from "../screens/filters/timeFilter";
import {DIFFICULTY_BUCKETS, matchesDifficulty} from "../screens/filters/difficultyFilter";
import {buildLastCompleted, matchesRecent} from "../screens/filters/recentFilter";
import {matchesJourneyQuery, filterJourneyOptions} from "../screens/filters/journeyFilter";

// setup.js enables fake timers, which hang React Native Testing Library cleanup.
jest.useRealTimers();

const NOW = Date.parse("2026-10-20T18:00:00.000Z");
const hoursBefore = (hours) => NOW - hours * 60 * 60 * 1000;

describe("time filter", () => {
    it("lets every quest through when nothing is selected", () => {
        expect(matchesTime({estimated_time: null}, new Set())).toBe(true);
        expect(matchesTime({estimated_time: 4}, new Set())).toBe(true);
    });

    it("places each whole minute in exactly one bucket", () => {
        const bucketFor = (minutes) =>
            TIME_BUCKETS.find((bucket) => bucket.matches(minutes)).id;

        expect(bucketFor(4)).toBe("under5");
        expect(bucketFor(5)).toBe("5to14");
        expect(bucketFor(14)).toBe("5to14");
        expect(bucketFor(15)).toBe("15plus");
    });

    it("matches any selected bucket and skips a missing estimated time", () => {
        const selected = new Set(["under5", "15plus"]);

        expect(matchesTime({estimated_time: 3}, selected)).toBe(true);
        expect(matchesTime({estimated_time: 20}, selected)).toBe(true);
        expect(matchesTime({estimated_time: 8}, selected)).toBe(false);
        expect(matchesTime({estimated_time: null}, selected)).toBe(false);
        expect(matchesTime({}, selected)).toBe(false);
    });
});

describe("difficulty filter", () => {
    it("lets every quest through when nothing is selected", () => {
        expect(matchesDifficulty({difficulty: null}, new Set())).toBe(true);
    });

    it("groups 1-3 as easy, 4-6 as medium, and 7-10 as hard", () => {
        const bucketFor = (level) =>
            DIFFICULTY_BUCKETS.find((bucket) => bucket.matches(level)).id;

        expect(bucketFor(1)).toBe("easy");
        expect(bucketFor(3)).toBe("easy");
        expect(bucketFor(4)).toBe("medium");
        expect(bucketFor(6)).toBe("medium");
        expect(bucketFor(7)).toBe("hard");
        expect(bucketFor(10)).toBe("hard");
    });

    it("matches any selected level and skips a missing difficulty", () => {
        const selected = new Set(["easy", "hard"]);

        expect(matchesDifficulty({difficulty: 2}, selected)).toBe(true);
        expect(matchesDifficulty({difficulty: 9}, selected)).toBe(true);
        expect(matchesDifficulty({difficulty: 5}, selected)).toBe(false);
        expect(matchesDifficulty({difficulty: null}, selected)).toBe(false);
        expect(matchesDifficulty({}, selected)).toBe(false);
    });
});

describe("recently completed filter", () => {
    const history = [
        {quest_name: "Jar of Awesome", submit_time: new Date(hoursBefore(24 * 40)).toISOString()},
        {quest_name: "Jar of Awesome", submit_time: new Date(hoursBefore(1)).toISOString()},
        {quest_name: "Organize a Dinner", submit_time: new Date(hoursBefore(2)).toISOString()},
        {quest_name: "Kindness: Through Giving", submit_time: new Date(hoursBefore(24 * 3)).toISOString()},
        // Completed exactly 30 days before NOW, on the Past month cutoff.
        {quest_name: "Meditate for 5 minutes", submit_time: new Date(hoursBefore(24 * 30)).toISOString()},
        {quest_name: "Ask Someone", submit_time: "not-a-date"},
        {quest_name: "", submit_time: new Date(hoursBefore(1)).toISOString()},
    ];

    it("keeps the latest submit_time for each quest name", () => {
        const latest = buildLastCompleted(history);

        expect(latest.get("Jar of Awesome")).toBe(hoursBefore(1));
        expect(latest.get("Organize a Dinner")).toBe(hoursBefore(2));
        expect(latest.has("Ask Someone")).toBe(false);
        expect(latest.has("")).toBe(false);
    });

    it("treats a non-array history payload as no completions", () => {
        expect(buildLastCompleted({error: "hihihi"}).size).toBe(0);
        expect(buildLastCompleted(null).size).toBe(0);
    });

    it("matches the selected window, includes the 30-day cutoff, and excludes quests that were never completed", () => {
        const latest = buildLastCompleted(history);

        expect(matchesRecent({name: "Jar of Awesome"}, new Set(), latest, NOW)).toBe(true);
        expect(matchesRecent({name: "Jar of Awesome"}, new Set(["24h"]), latest, NOW)).toBe(true);
        expect(matchesRecent({name: "Kindness: Through Giving"}, new Set(["24h"]), latest, NOW)).toBe(false);
        expect(matchesRecent({name: "Kindness: Through Giving"}, new Set(["7d"]), latest, NOW)).toBe(true);
        expect(matchesRecent({name: "Meditate for 5 minutes"}, new Set(["30d"]), latest, NOW)).toBe(true);
        expect(matchesRecent({name: "Meditate for 5 minutes"}, new Set(["7d"]), latest, NOW)).toBe(false);
        expect(matchesRecent({name: "Make Your Bed"}, new Set(["30d"]), latest, NOW)).toBe(false);
        expect(matchesRecent({name: "Jar of Awesome"}, new Set(["24h", "7d"]), latest, NOW)).toBe(true);
    });
});

describe("journey filter search", () => {
    const journeys = [
        {id: 1, name: "Kindness", tags: ["social", "daily"]},
        {id: 2, name: "Relationships and Social Interaction", tags: []},
        {id: 3, name: "Morning Routine", tags: "health, daily"},
    ];

    it("matches a blank query and ignores a missing name", () => {
        expect(matchesJourneyQuery({name: "Kindness"}, "")).toBe(true);
        expect(matchesJourneyQuery({name: "Kindness"}, "   ")).toBe(true);
        expect(matchesJourneyQuery({}, "kind")).toBe(false);
        expect(matchesJourneyQuery(null, "")).toBe(true);
    });

    it("matches journey names and tags, including a comma-separated tag string", () => {
        expect(matchesJourneyQuery(journeys[0], "kind")).toBe(true);
        expect(matchesJourneyQuery(journeys[0], "SOCIAL")).toBe(true);
        expect(matchesJourneyQuery(journeys[1], "social")).toBe(true);
        expect(matchesJourneyQuery(journeys[1], "health")).toBe(false);
        expect(matchesJourneyQuery(journeys[2], "health")).toBe(true);
        expect(matchesJourneyQuery(journeys[2], "daily")).toBe(true);
    });

    it("can limit the visible list to the selected journeys without changing the selection", () => {
        const selected = new Set([1]);

        expect(filterJourneyOptions(journeys, {query: "daily"}).map((journey) => journey.id)).toEqual([1, 3]);
        expect(filterJourneyOptions(journeys, {selectedIds: selected, selectedOnly: true}).map((journey) => journey.id)).toEqual([1]);
        expect(filterJourneyOptions(journeys, {query: "health", selectedIds: selected, selectedOnly: true})).toEqual([]);
        expect(filterJourneyOptions(null, {query: "kind"})).toEqual([]);
        expect(selected).toEqual(new Set([1]));
    });
});
