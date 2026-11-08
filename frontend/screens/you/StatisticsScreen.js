import React, {useCallback, useContext, useEffect, useMemo, useState} from "react";
import {Pressable, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {Card, Icon, Loading, NavBar, Ring, Screen, Segmented, Txt, colors} from "../../ui";
import {categoryForQuest, historyList, journeyByQuestId} from "../../utils/questHelpers";
import {categoryForJourney} from "../../theme/tokens";

// Your statistics (route "UserStatistics"). Headline numbers first, then three simple charts:
// quests per week, which kinds of quests you do, and your most completed quests.
// Charts use one colour (green) and every bar has a text label, so nothing relies on colour alone.

const WEEKS = 8;
const DAY = 24 * 60 * 60 * 1000;

const startOfWeek = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
    return x;
};
const shortDate = (d) => d.toLocaleDateString("en-US", {month: "short", day: "numeric"});
const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const StatisticsScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [data, setData] = useState(null);
    const [range, setRange] = useState(0); // 0 = all time, 1 = this week
    const [week, setWeek] = useState(WEEKS - 1);

    useFocusEffect(useCallback(() => {
        (async () => {
            const [all, recent, rating, streak, history, featured] = await Promise.all([
                context.getMostCompletedQuests(5), context.getMostCompletedQuests(5, 7),
                context.getAvgRating(), context.getStreak(true), context.fetchQuestHistory(), context.getFeaturedQuests(),
            ]);
            setData({
                all: Array.isArray(all) ? all : [],
                recent: Array.isArray(recent) ? recent : [],
                rating: rating?.cnt ? Math.round(rating.avg * 10) / 10 : null,
                rated: rating?.cnt || 0,
                current: streak?.streak ?? context.streak?.streak ?? 0,
                longest: streak?.longest_streak || 0,
                history: historyList(history),
                quests: Array.isArray(featured) ? featured : [],
            });
        })();
    }, [context.token]));

    const journeyMap = useMemo(() => journeyByQuestId(context.journeys), [context.journeys]);

    const weeks = useMemo(() => {
        const thisWeek = startOfWeek(new Date());
        const buckets = Array.from({length: WEEKS}, (_, i) => ({
            start: new Date(thisWeek.getTime() - (WEEKS - 1 - i) * 7 * DAY), count: 0,
        }));
        for (const h of data?.history || []) {
            if (!h.submit_time) continue;
            const i = WEEKS - 1 - Math.round((thisWeek - startOfWeek(h.submit_time)) / (7 * DAY));
            if (i >= 0 && i < WEEKS) buckets[i].count += 1;
        }
        return buckets;
    }, [data]);

    useEffect(() => {
        if (!data) return;
        let last = -1;
        weeks.forEach((w, i) => { if (w.count > 0) last = i; });
        setWeek(last >= 0 ? last : WEEKS - 1);
    }, [data]);

    const kinds = useMemo(() => {
        const counts = {};
        for (const h of data?.history || []) {
            const quest = data.quests.find((q) => q.name === h.quest_name);
            const key = quest ? categoryForQuest(quest, journeyMap) : categoryForJourney(h.journey);
            const label = key === "focus" ? "Other" : titleCase(key);
            counts[label] = (counts[label] || 0) + 1;
        }
        return Object.entries(counts).map(([name, count]) => ({name, count})).sort((a, b) => b.count - a.count);
    }, [data, journeyMap]);

    if (data === null) {
        return <Screen header={<NavBar title="Statistics" onBack={() => navigation.goBack()}/>}><Loading/></Screen>;
    }

    const total = data.history.length;
    const top = range === 0 ? data.all : data.recent;
    const picked = weeks[week];


    return (
        <Screen scroll header={<NavBar title="Statistics" onBack={() => navigation.goBack()}/>} contentStyle={{gap: 14}}>
            <View style={{flexDirection: "row", gap: 10}}>
                <Tile icon="flame" iconColor={colors.gold} value={data.current} label="Streak now"/>
                <Tile icon="trophy" iconColor={colors.gold} value={data.longest} label="Best streak"/>
                <Tile icon="check-circle" iconColor={colors.accent} value={total} label="Quests done"/>
            </View>

            <Section title="Quests per week" caption={`${picked.count} ${picked.count === 1 ? "quest" : "quests"} · week of ${shortDate(picked.start)}`}>
                <WeekBars weeks={weeks} selected={week} onSelect={setWeek}/>
            </Section>

            <Section title="How quests felt">
                <View style={{flexDirection: "row", alignItems: "center", gap: 18}}>
                    <Ring size={96} thickness={8} progress={(data.rating || 0) / 10}>
                        <Txt variant="heading">{data.rating ?? "–"}</Txt>
                    </Ring>
                    <View style={{flex: 1, gap: 4}}>
                        <Txt variant="bodyStrong">
                            {data.rating == null ? "No ratings yet" : data.rating >= 7 ? "Mostly great" : data.rating >= 5 ? "Mostly good" : "Mixed so far"}
                        </Txt>
                        <Txt variant="small" color={colors.ink2}>
                            {data.rated ? `Average of your ${data.rated} check-ins, out of 10.` : "Check in after a quest to see how they feel over time."}
                        </Txt>
                    </View>
                </View>
            </Section>

            <Section title="What you focus on">
                <HBars rows={kinds} empty="Finish a few quests to see what you focus on."/>
            </Section>

            <Section title="Most completed">
                <Segmented options={["All time", "This week"]} value={range} onChange={setRange}/>
                <HBars rows={top} numbered empty={range === 0 ? "Finish a few quests to see your favourites here."
                    : "Nothing finished in the last 7 days yet."}/>
            </Section>
        </Screen>
    );
};

const Tile = ({icon, iconColor, value, label}) => (
    <Card padded style={{flex: 1, gap: 4, padding: 14}}>
        <Icon name={icon} size={18} color={iconColor} weight="fill"/>
        <Txt variant="heading">{value}</Txt>
        <Txt variant="caption" color={colors.ink2}>{label}</Txt>
    </Card>
);

const Section = ({title, caption, children}) => (
    <Card padded style={{gap: 14}}>
        <View style={{gap: 2}}>
            <Txt variant="bodyStrong">{title}</Txt>
            {caption ? <Txt variant="caption" color={colors.ink2}>{caption}</Txt> : null}
        </View>
        {children}
    </Card>
);

/** Vertical bars, one per week. Tap a bar to see its number in the section caption. */
const WeekBars = ({weeks, selected, onSelect}) => {
    const max = Math.max(1, ...weeks.map((w) => w.count));
    const H = 112;
    return (
        <View>
            <View style={{height: H, flexDirection: "row", alignItems: "flex-end", gap: 8,
                borderBottomWidth: 1, borderBottomColor: colors.line}}>
                {weeks.map((w, i) => {
                    const on = i === selected;
                    const h = w.count ? Math.max(6, (w.count / max) * (H - 18)) : 2;
                    return (
                        <Pressable key={i} onPress={() => onSelect(i)} style={{flex: 1, height: H, justifyContent: "flex-end",
                            alignItems: "center"}} hitSlop={4} accessibilityRole="button"
                                   accessibilityLabel={`Week of ${shortDate(w.start)}: ${w.count} quests`}>
                            {on ? <Txt variant="micro" color={colors.ink} style={{marginBottom: 4}}>{w.count}</Txt> : null}
                            <View style={{width: "100%", maxWidth: 26, height: h, borderTopLeftRadius: 4, borderTopRightRadius: 4,
                                backgroundColor: w.count ? colors.accent : colors.lineStrong}}/>
                            <View style={{position: "absolute", bottom: -7, width: 4, height: 4, borderRadius: 2,
                                backgroundColor: on ? colors.ink : "transparent"}}/>
                        </Pressable>
                    );
                })}
            </View>
            <View style={{flexDirection: "row", justifyContent: "space-between", marginTop: 6}}>
                <Txt variant="caption" color={colors.muted}>{shortDate(weeks[0].start)}</Txt>
                <Txt variant="caption" color={colors.muted}>This week</Txt>
            </View>
        </View>
    );
};

/** Horizontal bars with the name and count written next to each bar. */
const HBars = ({rows, numbered, empty}) => {
    if (!rows.length) return <Txt variant="small" color={colors.ink2}>{empty}</Txt>;
    const max = Math.max(1, ...rows.map((r) => r.count || 0));
    return (
        <View style={{gap: 12}}>
            {rows.map((r, i) => (
                <View key={`${r.name}-${i}`} style={{gap: 6}}>
                    <View style={{flexDirection: "row", alignItems: "baseline", gap: 8}}>
                        {numbered ? <Txt variant="small" color={colors.muted}>{i + 1}</Txt> : null}
                        <Txt variant="small" style={{flex: 1}} numberOfLines={1}>{r.name}</Txt>
                        <Txt variant="smallStrong">{r.count}</Txt>
                    </View>
                    <View style={{height: 8, borderRadius: 4, backgroundColor: colors.sunken, overflow: "hidden"}}>
                        <View style={{width: `${((r.count || 0) / max) * 100}%`, height: 8, borderRadius: 4,
                            backgroundColor: colors.accent}}/>
                    </View>
                </View>
            ))}
        </View>
    );
};

export default StatisticsScreen;
