import React, {useContext, useEffect, useState} from "react";
import {Pressable, View} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import TimePicker from "../../ui/TimePicker";
import {NetworkContext} from "../../contexts/Networking";
import {
    Button, Card, Chip, Divider, Icon, Illustration, Radio, Screen, Tag, Txt, colors,
} from "../../ui";
import {StepBar} from "./AuthScreens";
import {categoryForQuest, journeyByQuestId, journeyLabel, minutesLabel, realText} from "../../utils/questHelpers";

// Setup shown once after the first log-in: interests, streak reminder, then a first quest.
export const setupKey = (username) => `setupComplete:${username}`;

const INTERESTS = [
    ["gratitude", "Gratitude"], ["kindness", "Kindness"], ["mindfulness", "Mindfulness"], ["sleep", "Better sleep"],
    ["movement", "Movement"], ["relationships", "Relationships"], ["optimism", "Optimism"], ["focus", "Focus"],
];

const finishSetup = async (context, navigation, quest) => {
    await AsyncStorage.setItem(setupKey(context.username), "true");
    // With a quest, land on Today with the quest open on top, so Back returns to Today.
    const todayRoutes = [{name: "Today"}];
    if (quest) todayRoutes.push({name: "Quest Details", params: {quest, journey: null}});
    navigation.reset({
        index: 0,
        routes: [{name: "Tabs", state: {routes: [{name: "TodayTab", state: {index: todayRoutes.length - 1, routes: todayRoutes}}]}}],
    });
};

export const Interests = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [picked, setPicked] = useState(new Set());
    const toggle = (id) => {
        const next = new Set(picked);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setPicked(next);
    };
    const next = async () => {
        if (picked.size) context.setUserInterests([...picked]);
        navigation.navigate("StreakReminderSetup");
    };
    return (
        <Screen
            header={<StepBar step={1} of={2} onSkip={() => navigation.navigate("StreakReminderSetup")}/>}
            footer={(
                <>
                    <Txt variant="caption" color={colors.muted} align="center">
                        {picked.size ? `${picked.size} selected. ` : ""}You can change these any time.
                    </Txt>
                    <Button title="Continue" onPress={next}/>
                </>
            )}
            contentStyle={{gap: 10}}
        >
            <Txt variant="title">What would you like more of?</Txt>
            <Txt color={colors.ink2}>Pick a few. We’ll shape your daily quests around them.</Txt>
            <View style={{flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 18}}>
                {INTERESTS.map(([id, label]) => (
                    <Chip key={id} label={label} dot={id} selected={picked.has(id)} onPress={() => toggle(id)}/>
                ))}
            </View>
        </Screen>
    );
};

const OPTIONS = [
    {title: "Morning", body: "Start the day with a quest", time: "09:00:00"},
    {title: "Midday", body: "A pause after lunch", time: "12:30:00"},
    {title: "Evening", body: "Wind down with a reflection", time: "19:30:00"},
];
const toDate = (hms) => {
    const [h, m] = hms.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
};
const timeLabel = (hms) => toDate(hms).toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"}).toLowerCase();

export const StreakReminderSetup = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [time, setTime] = useState("09:00:00");
    const [custom, setCustom] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [busy, setBusy] = useState(false);

    const save = async (enabled) => {
        setBusy(true);
        await context.setStreakReminderSettings(enabled ? {enabled: true, time} : {enabled: false});
        setBusy(false);
        navigation.navigate("Ready");
    };

    return (
        <Screen
            scroll
            header={<StepBar onBack={() => navigation.goBack()} step={2} of={2} onSkip={() => navigation.navigate("Ready")}/>}
            footer={(
                <>
                    <Button title="Turn on reminders" onPress={() => save(true)} loading={busy}/>
                    <Button title="Not now" variant="ghost" onPress={() => save(false)}/>
                </>
            )}
            contentStyle={{gap: 10}}
        >
            <Txt variant="title">When should we remind you?</Txt>
            <Txt color={colors.ink2}>
                If you haven’t done a quest by this time and your streak would end tonight, we’ll send one reminder.
            </Txt>
            <Card style={{paddingHorizontal: 16, marginTop: 14}}>
                {OPTIONS.map((o, i) => (
                    <View key={o.title}>
                        {i > 0 ? <Divider/> : null}
                        <Option title={o.title} body={o.body} value={timeLabel(o.time)}
                                selected={!custom && time === o.time} onPress={() => {
                                    setCustom(false);
                                    setTime(o.time);
                                }}/>
                    </View>
                ))}
                <Divider/>
                <Option title="Custom time" body={custom ? timeLabel(time) : "Pick your own"} selected={custom}
                        onPress={() => setPickerOpen(true)} chevron/>
            </Card>
            <View style={{flexDirection: "row", alignItems: "center", gap: 8, padding: 4}}>
                <Icon name="globe-simple" size={16} color={colors.muted}/>
                <Txt variant="caption" color={colors.ink2} style={{flex: 1}}>
                    Uses your phone’s time zone. Change it any time in Settings.
                </Txt>
            </View>
            <TimePicker
                visible={pickerOpen}
                value={toDate(time)}
                onConfirm={(d) => {
                    setPickerOpen(false);
                    setCustom(true);
                    setTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:00`);
                }}
                onCancel={() => setPickerOpen(false)}
            />
        </Screen>
    );
};

const Option = ({title, body, value, selected, onPress, chevron}) => (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{selected}}
               style={{flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14}}>
        <Radio selected={selected}/>
        <View style={{flex: 1, gap: 2}}>
            <Txt variant="bodyStrong">{title}</Txt>
            <Txt variant="caption" color={colors.ink2}>{body}</Txt>
        </View>
        {chevron ? <Icon name="caret-right" size={18} color={colors.muted}/> : <Txt variant="smallStrong" color={colors.ink2}>{value}</Txt>}
    </Pressable>
);

export const Ready = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [quest, setQuest] = useState(null);

    useEffect(() => {
        (async () => {
            await context.getFeaturedJourneys();
            const quests = await context.getFeaturedQuests();
            if (!Array.isArray(quests) || !quests.length) return;
            const short = quests.filter((q) => Number(q.estimated_time) > 0 && Number(q.estimated_time) <= 5);
            setQuest((short.length ? short : quests)[0]);
        })();
    }, []);

    const journeyMap = journeyByQuestId(context.journeys);
    const category = quest ? categoryForQuest(quest, journeyMap) : "gratitude";

    return (
        <Screen
            scroll
            footer={(
                <>
                    <Button title="Start my first quest" disabled={!quest}
                            onPress={() => finishSetup(context, navigation, quest)}/>
                    <Button title="Look around first" variant="ghost" onPress={() => finishSetup(context, navigation)}/>
                </>
            )}
            contentStyle={{gap: 10, paddingTop: 24}}
        >
            <Txt variant="captionStrong" color={colors.accent}>You’re all set</Txt>
            <Txt variant="display">Welcome, {context.userInfo?.firstname || context.username}.</Txt>
            <Txt color={colors.ink2}>Here’s your first quest. It takes about five minutes.</Txt>
            {quest ? (
                <Card style={{marginTop: 14}}>
                    <Illustration name={category} height={180}/>
                    <View style={{padding: 18, paddingTop: 16, gap: 8}}>
                        <View style={{flexDirection: "row", gap: 6}}>
                            <Tag label={journeyLabel(quest, journeyMap)} category={category}/>
                            {minutesLabel(quest.estimated_time) ? <Tag label={minutesLabel(quest.estimated_time)} icon="clock"/> : null}
                        </View>
                        <Txt variant="cardTitle">{quest.name}</Txt>
                        {realText(quest.instructions) || realText(quest.description) ? (
                            <Txt variant="small" color={colors.ink2} numberOfLines={3}>
                                {realText(quest.instructions) || realText(quest.description)}
                            </Txt>
                        ) : null}
                    </View>
                </Card>
            ) : null}
        </Screen>
    );
};
