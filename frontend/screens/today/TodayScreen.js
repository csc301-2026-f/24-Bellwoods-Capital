import React, {useCallback, useContext, useState} from "react";
import {Pressable, RefreshControl, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Button, Card, Icon, IconButton, Illustration, Loading, ProgressBar, QuestRow, Screen, StreakWeek, Tag, Txt,
    colors,
} from "../../ui";
import {
    categoryForQuest, completedToday, greeting, journeyByQuestId, journeyLabel, lastSevenDays, longDate,
    minutesLabel, questMeta, questPhoto, realText, shortJourneyName, shortTime,
} from "../../utils/questHelpers";

// Most active journeys a user has at once is small, but cap the progress requests anyway.
const MAX_JOURNEYS = 5;

/** Progress in each active journey (first is the one Today leads with): its next and following quests. */
export const activeJourneyQuests = async (context) => {
    const active = await context.getActiveJourneys();
    if (!Array.isArray(active) || active.length === 0) return [];
    return Promise.all(active.slice(0, MAX_JOURNEYS).map(async (journey, i) => {
        // One "no connection" alert is enough when you're offline.
        const progress = await context.getJourneyProgress(journey.id, {quiet: i > 0});
        const list = Array.isArray(progress) && progress.length ? progress : (journey.quests || []);
        const done = list.filter((q) => q.completed).length;
        const next = list.find((q) => !q.completed) || null;
        const after = next ? list[list.indexOf(next) + 1] : null;
        const remaining = list.filter((q) => !q.completed);
        return {journey, next, after, remaining, done, total: list.length};
    }));
};

/**
 * The journey's first unfinished quest you haven't already done today, or null.
 * Progress only counts quests done from the journey, so ones done elsewhere today can still show as unfinished.
 */
export const upNextInJourney = (j, doneToday = []) => {
    if (!j || !j.next) return null;
    const done = new Set(doneToday.map((h) => h.quest_name));
    const remaining = Array.isArray(j.remaining) ? j.remaining : [j.next, j.after].filter(Boolean);
    return remaining.find((q) => !done.has(q.name)) || null;
};

/**
 * "Want more today?": the next quest in each active journey first, then daily picks to fill in.
 * Leaves out what you already did today. Each item is {quest, journey}.
 */
export const moreForToday = (journeys, picks, doneToday = [], count = 2) => {
    const done = new Set(doneToday.map((h) => h.quest_name));
    const seen = new Set();
    const items = [];
    const add = (quest, journey = null) => {
        const key = quest && `${quest.id}:${quest.name}`;
        if (!quest || seen.has(key) || done.has(quest.name)) return;
        seen.add(key);
        items.push({quest, journey});
    };
    // Skips past journey quests you already did today, however many.
    (journeys || []).forEach((j) => add(upNextInJourney(j, doneToday), j.journey));
    (picks || []).forEach((q) => add(q));
    return items.slice(0, Math.max(count, items.filter((i) => i.journey).length));
};

/** A quest to suggest when there is no active journey: changes daily, skips quests done this week. */
const dailyPick = (quests, history, offset = 0) => {
    if (!Array.isArray(quests) || quests.length === 0) return [];
    // Sorted by id so the pick stays the same all day, however the list was fetched.
    const sorted = [...quests].sort((a, b) => Number(a.id) - Number(b.id));
    const recent = new Set((Array.isArray(history) ? history : []).map((h) => h.quest_name));
    const pool = sorted.filter((q) => !recent.has(q.name));
    const list = pool.length ? pool : sorted;
    const day = Math.floor(Date.now() / 86400000);
    return [0, 1, 2].map((i) => list[(day + offset + i * 7) % list.length]);
};

const TodayScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [data, setData] = useState({history: [], journeys: [], picks: [], quests: []});

    const load = useCallback(async () => {
        try {
            const [history, journeys, quests] = await Promise.all([
                context.fetchQuestHistory(),
                activeJourneyQuests(context),
                context.getFeaturedQuests(),
                context.getStreak(),
                context.journeys?.length ? null : context.getFeaturedJourneys(),
            ]);
            setData({history, journeys, quests: quests || [], picks: dailyPick(quests, history)});
        } catch (e) {
            console.log("Today failed to load", e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [context.token]);

    useFocusEffect(useCallback(() => {
        load();
    }, [load]));

    const journeyMap = journeyByQuestId(context.journeys);
    const {history, journeys, picks} = data;
    const journeyInfo = journeys[0] || null;
    const today = completedToday(history);
    const streak = context.streak?.streak || 0;
    const best = context.streak?.longest_streak || 0;
    const first = context.userInfo?.firstname || context.username || "";

    const hero = journeyInfo?.next || picks[0];
    const heroJourney = journeyInfo?.next ? journeyInfo.journey : null;
    const heroCategory = hero ? categoryForQuest(hero, journeyMap, heroJourney) : "focus";

    const more = today.length ? moreForToday(journeys, picks, today) : [];
    // The lead journey's next quest, skipping ones already done today (progress may not show them yet).
    // Null when you've already done all of its remaining quests today.
    const journeyNext = upNextInJourney(journeyInfo, today);

    const openQuest = (quest, journey = null) => navigation.navigate("Quest Details", {quest, journey});

    if (loading) {
        return <Screen tab><Loading/></Screen>;
    }

    return (
        <Screen
            tab
            scroll
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
                setRefreshing(true);
                load();
            }}/>}
            contentStyle={{gap: 16}}
        >
            <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                <View style={{flex: 1, gap: 2}}>
                    <Txt variant="caption" color={colors.ink2}>{longDate()}</Txt>
                    <Txt variant="title" numberOfLines={1}>{greeting()}{first ? `, ${first}` : ""}</Txt>
                </View>
                <IconButton icon="gear-six" accessibilityLabel="Settings"
                            onPress={() => navigation.navigate("Settings")}/>
            </View>

            <Card padded style={{gap: 14, paddingVertical: 14, paddingHorizontal: 16}}>
                <View style={{flexDirection: "row", alignItems: "center", gap: 6}}>
                    <Icon name="flame" size={18} color={colors.gold} weight="fill"/>
                    <Txt variant="bodyStrong" style={{flex: 1}}>
                        {streak > 0 ? `${streak}-day streak` : "Start a streak today"}
                    </Txt>
                    {best > 0 ? <Txt variant="caption" color={colors.ink2}>Best: {best} {best === 1 ? "day" : "days"}</Txt> : null}
                </View>
                <StreakWeek days={lastSevenDays(history)}/>
            </Card>

            {today.length > 0 ? (
                <Card padded tint={colors.accentTint} style={{gap: 12}}>
                    <View style={{flexDirection: "row", alignItems: "center", gap: 12}}>
                        <View style={{width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent,
                            alignItems: "center", justifyContent: "center"}}>
                            <Icon name="check" size={20} color={colors.onInk} weight="bold"/>
                        </View>
                        <View style={{flex: 1}}>
                            <Txt variant="bodyStrong">Today’s quest is done</Txt>
                            <Txt variant="caption" color={colors.ink2}>
                                {today[0].quest_name} · {shortTime(today[0].submit_time)}
                            </Txt>
                        </View>
                    </View>
                    {realText(today[0].answer) ? (
                        <Txt variant="quote" numberOfLines={3}>“{realText(today[0].answer)}”</Txt>
                    ) : null}
                </Card>
            ) : hero ? (
                <Card>
                    <Illustration name={heroCategory} uri={questPhoto(hero)} height={132}/>
                    <View style={{padding: 18, paddingTop: 16, gap: 8}}>
                        <View style={{flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap"}}>
                            <Tag label={journeyLabel(hero, journeyMap, heroJourney)} category={heroCategory}/>
                            {minutesLabel(hero.estimated_time) ? (
                                <Tag label={minutesLabel(hero.estimated_time)} icon="clock"/>
                            ) : null}
                            <View style={{flex: 1}}/>
                            {journeyInfo?.next ? (
                                <Txt variant="caption" color={colors.ink2}>
                                    Day {journeyInfo.done + 1} of {journeyInfo.total}
                                </Txt>
                            ) : null}
                        </View>
                        <Txt variant="cardTitle">{hero.name}</Txt>
                        {realText(hero.instructions) || realText(hero.description) ? (
                            <Txt variant="small" color={colors.ink2} numberOfLines={2}>
                                {realText(hero.instructions) || realText(hero.description)}
                            </Txt>
                        ) : null}
                        <Button title="Start quest" style={{marginTop: 6}} onPress={() => openQuest(hero, heroJourney)}/>
                    </View>
                </Card>
            ) : null}

            {journeyInfo ? (
                <Pressable onPress={() => navigation.navigate("Journey Details", {journey: journeyInfo.journey})}>
                    <Card padded style={{gap: 12}}>
                        <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                            <View style={{flex: 1, gap: 2}}>
                                <Txt variant="bodyStrong">{journeyInfo.journey.name}</Txt>
                                <Txt variant="caption" color={colors.ink2} numberOfLines={1}>
                                    {!journeyInfo.next ? "All quests done"
                                        : journeyNext ? `Next: ${journeyNext.name}`
                                            : "All caught up today"}
                                </Txt>
                            </View>
                            <Txt variant="smallStrong">{journeyInfo.done} of {journeyInfo.total}</Txt>
                        </View>
                        <ProgressBar progress={journeyInfo.total ? journeyInfo.done / journeyInfo.total : 0}/>
                    </Card>
                </Pressable>
            ) : (
                <Pressable onPress={() => navigation.navigate("ExploreTab", {screen: "Explore", params: {tab: 1}})}>
                    <Card padded style={{flexDirection: "row", alignItems: "center", gap: 12}}>
                        <Icon name="path" size={22} color={colors.accent}/>
                        <View style={{flex: 1}}>
                            <Txt variant="bodyStrong">Start a journey</Txt>
                            <Txt variant="caption" color={colors.ink2}>A themed week of quests, one a day</Txt>
                        </View>
                        <Icon name="caret-right" size={18} color={colors.muted}/>
                    </Card>
                </Pressable>
            )}

            {today.length > 0 && more.length ? (
                <View>
                    <View style={{flexDirection: "row", alignItems: "center", marginBottom: 2}}>
                        <Txt variant="bodyStrong" style={{flex: 1}}>Want more today?</Txt>
                        <Pressable onPress={() => navigation.navigate("ExploreTab")} hitSlop={8}>
                            <Txt variant="smallStrong" color={colors.ink2}>See all</Txt>
                        </Pressable>
                    </View>
                    {more.map(({quest: q, journey}) => (
                        <QuestRow key={`${q.id}:${q.name}`} title={q.name}
                                  meta={journey ? `Next in ${shortJourneyName(journey.name)}` +
                                      (minutesLabel(q.estimated_time) ? ` · ${minutesLabel(q.estimated_time)}` : "")
                                      : questMeta(q, journeyMap)}
                                  category={categoryForQuest(q, journeyMap, journey)} image={questPhoto(q)}
                                  onPress={() => openQuest(q, journey)}/>
                    ))}
                </View>
            ) : null}
        </Screen>
    );
};

export default TodayScreen;
