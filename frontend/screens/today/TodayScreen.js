import React, {useCallback, useContext, useRef, useState} from "react";
import {Pressable, RefreshControl, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Button, Card, Icon, IconButton, IconWell, Illustration, Loading, ProgressBar, QuestRow, Screen, StreakWeek, Tag,
    Toast, Txt, colors,
} from "../../ui";
import {
    categoryForQuest, completedToday, greeting, journeyByQuestId, journeyLabel, lastSevenDays, longDate,
    minutesLabel, questMeta, realText, shortTime,
} from "../../utils/questHelpers";
import {cancelReminder, loadReminder, reminderPlan, scheduleReminder, timeLabel} from "../../utils/questReminder";

/**
 * Picks the next unfinished quest in the user's first active journey.
 * Throws when the server can't be reached, so Today never mistakes "couldn't load" for "no journey".
 */
const nextJourneyQuest = async (context) => {
    const active = await context.getActiveJourneys({quiet: true});
    if (active === null) throw new Error("Couldn't load active journeys");
    if (!Array.isArray(active) || active.length === 0) return null;
    const journey = active[0];
    const progress = await context.getJourneyProgress(journey.id, {quiet: true});
    if (progress === null) throw new Error("Couldn't load journey progress");
    const list = Array.isArray(progress) && progress.length ? progress : (journey.quests || []);
    const done = list.filter((q) => q.completed).length;
    const next = list.find((q) => !q.completed) || null;
    const after = next ? list[list.indexOf(next) + 1] : null;
    return {journey, next, after, done, total: list.length};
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
    const [data, setData] = useState(null);
    const hasData = useRef(false);
    // "none" until a load fails; "empty" when nothing has loaded yet, "stale" when older data is still on screen.
    const [failure, setFailure] = useState("none");
    const [toast, setToast] = useState(null);
    const [reminderTime, setReminderTime] = useState(null);
    const [reminder, setReminder] = useState(null);
    const [busy, setBusy] = useState(false);
    // Which of today's suggested standalone quests is showing ("Show me another" steps through them).
    const [swap, setSwap] = useState(0);

    const load = useCallback(async () => {
        try {
            const [history, journeyInfo, quests, , , settings, saved] = await Promise.all([
                context.fetchQuestHistory({quiet: true}),
                nextJourneyQuest(context),
                context.getFeaturedQuests(false, {quiet: true}),
                context.getStreak(),
                context.journeys?.length ? null : context.getFeaturedJourneys({quiet: true}),
                context.getStreakReminderSettings(),
                loadReminder(context.username),
            ]);
            if (history === null || quests === null) throw new Error("Couldn't load quests");
            setData({history, journeyInfo, quests, picks: dailyPick(quests, history)});
            hasData.current = true;
            setFailure("none");
            setReminderTime(settings?.time || null);
            // Once today's quest is done, a pending "remind me" is no longer needed.
            if (saved && completedToday(history).length > 0) {
                await cancelReminder(context.username, saved);
                setReminder(null);
            } else {
                setReminder(saved);
            }
        } catch (e) {
            console.log("Today failed to load", e);
            setFailure(hasData.current ? "stale" : "empty");
            if (hasData.current) {
                setToast({text: "Couldn’t refresh. Showing your last update.", action: {label: "Retry", onPress: retry}});
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [context.token]);

    function retry() {
        setToast(null);
        setLoading(!hasData.current);
        load();
    }

    useFocusEffect(useCallback(() => {
        load();
    }, [load]));

    const journeyMap = journeyByQuestId(context.journeys);
    const {history, journeyInfo, picks} = data || {history: [], journeyInfo: null, picks: []};
    const today = completedToday(history);
    const everDone = Array.isArray(history) ? history.length > 0 : false;
    const streak = context.streak?.streak || 0;
    const best = context.streak?.longest_streak || 0;
    // The week row only appears once there is a streak to show; a broken streak gets a fresh start instead.
    const showWeek = streak > 0 || today.length > 0;
    // Greet by first name only; a username in the pixel face reads like a system label.
    const first = context.userInfo?.firstname || "";

    const canSwap = !journeyInfo?.next && picks.length > 1;
    const hero = journeyInfo?.next || picks[swap % Math.max(picks.length, 1)];
    const plan = reminderPlan(reminderTime);

    const remind = async () => {
        if (busy) return;
        setBusy(true);
        if (reminder) {
            await cancelReminder(context.username, reminder);
            setReminder(null);
            setToast({text: "Reminder cancelled."});
        } else if (plan) {
            const result = await scheduleReminder(context.username, hero, plan.at);
            if (result.status === "ok") {
                setReminder(result.reminder);
                setToast({text: `We’ll remind you at ${timeLabel(plan.at)}.`});
            } else if (result.status === "denied") {
                setToast({text: "Turn on notifications for Thrive in your phone’s Settings to get reminders."});
            } else {
                setToast({text: "Couldn’t set a reminder. Try again."});
            }
        }
        setBusy(false);
    };
    const heroJourney = journeyInfo?.next ? journeyInfo.journey : null;
    const heroCategory = hero ? categoryForQuest(hero, journeyMap, heroJourney) : "focus";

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
            overlay={<Toast visible={!!toast} text={toast?.text || ""} action={toast?.action}
                            onHide={() => setToast(null)}/>}
        >
            <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                <View style={{flex: 1, gap: 2}}>
                    <Txt variant="caption" color={colors.ink2}>{longDate()}</Txt>
                    <Txt variant="title" numberOfLines={2}>{greeting()}{first ? `, ${first}` : ""}</Txt>
                </View>
                <IconButton icon="bell" accessibilityLabel="Reminder settings"
                            onPress={() => navigation.navigate("Settings")}/>
            </View>

            {failure === "empty" ? (
                <Card padded style={{alignItems: "center", gap: 10, paddingVertical: 28}}>
                    <IconWell icon="wifi-slash" size={56} color={colors.ink2}/>
                    <Txt variant="cardTitle" align="center">Couldn’t load today’s quest</Txt>
                    <Txt variant="small" color={colors.ink2} align="center">
                        Check your connection, then try again. Your streak is safe.
                    </Txt>
                    <Button title="Try again" icon="arrows-clockwise" inline style={{marginTop: 6, alignSelf: "center"}}
                            onPress={retry}/>
                </Card>
            ) : null}

            {failure === "empty" ? null : showWeek ? (
                <Card padded style={{gap: 14, paddingVertical: 14, paddingHorizontal: 16}}>
                    <View style={{flexDirection: "row", alignItems: "center", gap: 6}}>
                        <Icon name="flame" size={18} color={colors.gold} weight="fill"/>
                        <Txt variant="bodyStrong" style={{flex: 1}}>
                            {streak > 0 ? `${streak}-day streak` : "Streak started today"}
                        </Txt>
                        {streak > 0 && best > streak ? (
                            <Txt variant="caption" color={colors.ink2}>Best: {best} {best === 1 ? "day" : "days"}</Txt>
                        ) : null}
                    </View>
                    <StreakWeek days={lastSevenDays(history)}/>
                </Card>
            ) : (
                <Card padded style={{flexDirection: "row", alignItems: "center", gap: 14}}>
                    <IconWell icon="plant" color={colors.accent} bg={colors.accentTint} size={44}/>
                    <View style={{flex: 1, gap: 2}}>
                        <Txt variant="bodyStrong">{everDone ? "Welcome back" : "Start your first streak"}</Txt>
                        <Txt variant="caption" color={colors.ink2}>
                            {everDone
                                ? "Every day is a fresh start. One quest today gets you going again."
                                : "Do one quest a day and watch your week fill up here."}
                        </Txt>
                    </View>
                </Card>
            )}

            {failure === "empty" ? null : today.length > 0 ? (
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
                    <Illustration name={heroCategory} aspectRatio={2}/>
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
                        {reminder || plan || canSwap ? (
                            <View style={{flexDirection: "row", justifyContent: "center", gap: 4, flexWrap: "wrap",
                                marginBottom: -6}}>
                                {reminder || plan ? (
                                    <Button small inline variant="ghost" icon="moon" loading={busy}
                                            style={{height: 44, paddingHorizontal: 10}}
                                            title={reminder ? `Reminder set · ${timeLabel(new Date(reminder.at))}` : plan.label}
                                            onPress={remind} testID="remind-me"/>
                                ) : null}
                                {canSwap ? (
                                    <Button small inline variant="ghost" icon="shuffle" title="Show me another"
                                            style={{height: 44, paddingHorizontal: 10}}
                                            onPress={() => setSwap((n) => n + 1)} testID="show-another"/>
                                ) : null}
                            </View>
                        ) : null}
                    </View>
                </Card>
            ) : null}

            {failure === "empty" ? null : journeyInfo ? (
                <Pressable onPress={() => navigation.navigate("Journey Details", {journey: journeyInfo.journey})}>
                    <Card padded style={{gap: 12}}>
                        <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                            <View style={{flex: 1, gap: 2}}>
                                <Txt variant="bodyStrong">{journeyInfo.journey.name}</Txt>
                                <Txt variant="caption" color={colors.ink2} numberOfLines={1}>
                                    {journeyInfo.next
                                        ? `Next: ${(today.length && journeyInfo.after ? journeyInfo.after : journeyInfo.next).name}`
                                        : "All quests done"}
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

            {today.length > 0 && picks.length ? (
                <View>
                    <View style={{flexDirection: "row", alignItems: "center", marginBottom: 2}}>
                        <Txt variant="bodyStrong" style={{flex: 1}}>Want more today?</Txt>
                        <Pressable onPress={() => navigation.navigate("ExploreTab")} hitSlop={8}>
                            <Txt variant="smallStrong" color={colors.ink2}>See all</Txt>
                        </Pressable>
                    </View>
                    {picks.slice(0, 2).map((q) => (
                        <QuestRow key={q.id} title={q.name} meta={questMeta(q, journeyMap)}
                                  category={categoryForQuest(q, journeyMap)} onPress={() => openQuest(q)}/>
                    ))}
                </View>
            ) : null}
        </Screen>
    );
};

export default TodayScreen;
