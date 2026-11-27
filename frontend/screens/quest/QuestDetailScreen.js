import React, {useContext, useEffect, useRef, useState} from "react";
import {Alert, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Card, Divider, Icon, IconButton, Illustration, Radio, Sheet, Tag, Toast, Txt, colors} from "../../ui";
import TimePicker from "../../ui/TimePicker";
import QuestVideo from "../../components/QuestVideo";
import QuestAnswer from "../../components/QuestAnswer";
import {parseQuestVideo} from "../../utils/questVideo";
import {
    cancelReminder, clockLabel, loadReminder, nextAt, reminderOptions, scheduleReminder, timeLabel,
} from "../../utils/questReminder";
import {
    canFavourite, categoryForQuest, countTotal, difficultyLabel, historyLoaded, journeyByQuestId, journeyLabel,
    minutesLabel, questCount, questPhoto, questSteps, questWhy,
} from "../../utils/questHelpers";
import QuestSteps from "../../components/QuestSteps";

/**
 * Quest detail (Figma: 03 Quest detail). Shows how to do the quest, why it works, and then the answer box
 * (and, for number-based quests, the number to log), all on one page (partner feedback). Finish quest goes
 * to the check-in, or straight to XP for shop quests.
 * Route params: quest, journey (optional), viewOnly (optional, hides the answer box and Finish quest).
 */
const QuestDetailScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const insets = useSafeAreaInsets();
    const {quest, journey = null, viewOnly = false} = route.params;
    const [favourite, setFavourite] = useState(quest.is_playlist === true || quest.is_playlist === "True");
    const [toast, setToast] = useState(null);
    const [reminder, setReminder] = useState(null);
    const [remindOpen, setRemindOpen] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [choice, setChoice] = useState(null); // an option key, or "custom"
    const [custom, setCustom] = useState(null); // the picked time, for "Pick a time"
    const options = remindOpen ? reminderOptions() : [];
    const chosenAt = choice === "custom" ? custom : options.find((o) => o.key === choice)?.at;
    const [answer, setAnswer] = useState("");
    const [numericField, setNumericField] = useState("");
    const [busy, setBusy] = useState(false);
    // {total, times} from History, for counted quests. Stays null while loading and if History couldn't load,
    // so a failed request is never mistaken for a total of zero.
    const [sofar, setSofar] = useState(null);
    const scrollRef = useRef(null);
    const answerFocused = useRef(false);
    // A reminder or notification can open a different quest on this same screen. Start that quest with an empty
    // form, its own favourite state and no running total, instead of carrying over the previous quest's.
    const [formQuestId, setFormQuestId] = useState(quest.id);
    if (formQuestId !== quest.id) {
        setFormQuestId(quest.id);
        setAnswer("");
        setNumericField("");
        setSofar(null);
        setReminder(null);
        setFavourite(quest.is_playlist === true || quest.is_playlist === "True");
        answerFocused.current = false;
    }
    const count = viewOnly || quest.is_unlocked ? null : questCount(quest);

    const openRemind = () => {
        const opts = reminderOptions();
        setChoice((opts.find((o) => o.key === "evening") || opts[0])?.key || null);
        setRemindOpen(true);
    };
    // Sheets open one at a time: close Remind me later, show the time picker, then come back.
    const pickTime = () => {
        setRemindOpen(false);
        setTimeout(() => setPickerOpen(true), 260);
    };

    useEffect(() => {
        if (!viewOnly) loadReminder(context.username, quest.id).then(setReminder);
    }, [quest.id]);

    // Each finish saves its number with the quest's history entry; add them up so the box goes somewhere.
    useEffect(() => {
        if (!count) return;
        let live = true;
        // Optional: if History can't load, the box just says "Optional", so don't show a connection alert.
        Promise.resolve(context.fetchQuestHistory?.({quiet: true}))
            .then((history) => { if (live && historyLoaded(history)) setSofar(countTotal(history, quest)); })
            .catch(() => {});
        return () => { live = false; };
    }, [quest.id]);

    // The answer box is at the bottom of the page: keep it in view above the keyboard while it's being typed in.
    // Only for that box, so typing the number above it never scrolls the number away.
    const showAnswer = () => scrollRef.current?.scrollToEnd?.({animated: true});
    useEffect(() => {
        const sub = Keyboard.addListener("keyboardDidShow", () => {
            if (answerFocused.current) showAnswer();
        });
        return () => sub.remove();
    }, []);

    const finish = async () => {
        if (busy) return;
        setBusy(true);
        try {
            if (quest.is_unlocked) {
                const meta = await context.getUserMeta();
                navigation.navigate("XP", {
                    quest, journey, answer,
                    oldXp: meta?.xp_carryover, oldLevel: meta?.level, oldXpRequirement: meta?.level_xp_requirement,
                });
            } else {
                // The new running total, for Quest complete (only when History loaded, so it's never short).
                const numericTotal = numericField && sofar ? sofar.total + Number(numericField) : undefined;
                navigation.navigate("Feedback", {quest, journey, answer, numericField: numericField || undefined,
                    numericTotal});
            }
        } catch {
            Alert.alert("Couldn’t finish the quest", "Please check your connection and try again.");
        } finally {
            setBusy(false);
        }
    };

    const remind = async (at) => {
        if (!at) return;
        setRemindOpen(false);
        const result = await scheduleReminder(context.username, quest, at);
        if (result.status === "ok") {
            setReminder(result.reminder);
            setToast(`We’ll remind you ${timeLabel(at).startsWith("tomorrow") ? "" : "at "}${timeLabel(at)}`);
        } else if (result.status === "denied") {
            Alert.alert("Notifications are off", "Turn on notifications for Thrive in Settings to get quest reminders.",
                [{text: "Not now", style: "cancel"}, {text: "Open Settings", onPress: () => Linking.openSettings()}]);
        } else {
            setToast("Couldn’t set the reminder");
        }
    };

    const clearReminder = async () => {
        setRemindOpen(false);
        await cancelReminder(context.username, quest.id);
        setReminder(null);
        setToast("Reminder cancelled");
    };

    const journeyMap = journeyByQuestId(context.journeys);
    const category = categoryForQuest(quest, journeyMap, journey);
    const why = questWhy(quest);
    const steps = questSteps(quest);
    // Links the in-app player understands play under the description; others keep the header button.
    const video = parseQuestVideo(quest.video);
    const isUserQuest = quest.is_user_quest === true || quest.is_user_quest === "True";
    const isAIQuest = quest.is_ai_generated === true || quest.is_ai_generated === "True";
    // Bought (unlocked) quests can't be shared or favourited, as in the quest list.
    const purchased = quest.is_unlocked === true || quest.is_unlocked === "True";

    const toggleFavourite = async () => {
        const next = !favourite;
        setFavourite(next);
        try {
            if (next) {
                if (isUserQuest) await context.addUserSubmittedQuest(quest.id);
                else await context.addToPlaylist(quest.id);
                setToast("Added to favourites");
            } else {
                await context.removeFromPlaylist(quest.id, isUserQuest);
                setToast("Removed from favourites");
            }
        } catch (e) {
            setFavourite(!next);
        }
    };

    return (
        <KeyboardAvoidingView style={{flex: 1, backgroundColor: colors.canvas}}
                              behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <ScrollView ref={scrollRef} contentContainerStyle={{paddingBottom: 24}} showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled">
                <Illustration name={category} uri={questPhoto(quest)} height={300}/>
                <View style={{position: "absolute", top: insets.top + 8, left: 20, right: 20, flexDirection: "row",
                    gap: 10}}>
                    <IconButton icon="arrow-left" filled onPress={() => navigation.goBack()} accessibilityLabel="Back"/>
                    <View style={{flex: 1}}/>
                    {quest.video && !video ? (
                        <IconButton icon="play" filled onPress={() => Linking.openURL(quest.video)}
                                    accessibilityLabel={`Play video for ${quest.name}`}
                                    accessibilityHint="Opens the quest video link"/>
                    ) : null}
                    {purchased || isAIQuest ? null : <IconButton icon="share-network" filled onPress={() => navigation.navigate("Share Quest",
                        {quest, journey, purpose: "invite"})}
                                accessibilityLabel={`Share ${quest.name}`}
                                accessibilityHint="Choose a chat to share this quest with"/>}
                    {canFavourite(quest) ? <IconButton icon="heart" filled onPress={toggleFavourite}
                                color={favourite ? colors.danger : colors.ink} weight={favourite ? "fill" : "regular"}
                                accessibilityLabel={favourite ? `Remove ${quest.name} from favourites` : `Add ${quest.name} to favourites`}
                                accessibilityState={{selected: favourite}}/> : null}
                </View>
                <View style={{paddingHorizontal: 24, paddingTop: 22, gap: 10}}>
                    <View style={{flexDirection: "row", gap: 6, flexWrap: "wrap"}}>
                        <Tag label={journeyLabel(quest, journeyMap, journey)} category={category}/>
                        {minutesLabel(quest.estimated_time) ? <Tag label={minutesLabel(quest.estimated_time)} icon="clock"/> : null}
                        {difficultyLabel(quest.difficulty) ? <Tag label={difficultyLabel(quest.difficulty)}/> : null}
                    </View>
                    <Txt variant="title">{quest.name}</Txt>
                    {isAIQuest ? <Txt variant="caption" color={colors.ink2}>
                        AI quests are personal and can’t be shared.
                    </Txt> : null}
                    {/* How to do it comes first; why it helps follows (partner feedback). */}
                    {video ? <QuestVideo video={video} title={quest.name}/> : null}
                    <QuestSteps steps={steps} style={{marginTop: 8}}/>
                    {why ? (
                        <View style={{marginTop: steps.length ? 12 : 8, gap: 4}}>
                            <Txt variant="bodyStrong" accessibilityRole="header">Why do this quest?</Txt>
                            <Txt color={colors.ink2}>{why}</Txt>
                        </View>
                    ) : null}
                    {!viewOnly ? (
                        <>
                            <Divider style={{marginVertical: 14}}/>
                            <QuestAnswer
                                quest={quest} count={count} sofar={sofar}
                                numericField={numericField} onNumericChange={setNumericField}
                                answer={answer} onAnswerChange={setAnswer}
                                onAnswerFocus={() => {
                                    answerFocused.current = true;
                                    // Moving here from the number box: the keyboard is already up, so no keyboardDidShow.
                                    if (Keyboard.isVisible?.()) showAnswer();
                                }}
                                onAnswerBlur={() => { answerFocused.current = false; }}
                            />
                        </>
                    ) : null}
                </View>
            </ScrollView>
            {!viewOnly ? (
                <View style={{paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16) + 4}}>
                    <View style={{flexDirection: "row", gap: 10}}>
                        <Button title="Finish quest" testID="finish-quest" style={{flex: 1}} loading={busy}
                                accessibilityLabel={`Finish quest: ${quest.name}`} onPress={finish}/>
                        <IconButton icon="bell" size={54} iconSize={22} onPress={openRemind}
                                    weight={reminder ? "fill" : "regular"} color={reminder ? colors.accent : colors.ink}
                                    radius={16}
                                    accessibilityLabel={reminder ? `Reminder set for ${timeLabel(new Date(reminder.at))}`
                                        : "Remind me later"}/>
                    </View>
                </View>
            ) : (
                <View style={{height: insets.bottom}}/>
            )}
            <Sheet visible={remindOpen} onClose={() => setRemindOpen(false)} gap={6}>
                <Txt variant="heading">Remind me later</Txt>
                <Txt variant="small" color={colors.ink2}>
                    {reminder ? `You’ll get a reminder ${timeLabel(new Date(reminder.at)).startsWith("tomorrow") ? "" : "at "}${timeLabel(new Date(reminder.at))}. `
                        : ""}We’ll skip it if you finish this quest before then.
                </Txt>
                <Card style={{paddingHorizontal: 16, marginTop: 10}}>
                    {options.map((o) => (
                        <View key={o.key}>
                            <ReminderOption title={o.title} time={clockLabel(o.at)} selected={choice === o.key}
                                            onPress={() => setChoice(o.key)}/>
                            <Divider/>
                        </View>
                    ))}
                    <ReminderOption title="Pick a time" time={custom && choice === "custom" ? timeLabel(custom) : null}
                                    selected={choice === "custom"} onPress={pickTime}/>
                </Card>
                <Button title="Set reminder" disabled={!chosenAt} onPress={() => remind(chosenAt)} style={{marginTop: 10}}/>
                {reminder ? <Button variant="ghost" title="Cancel reminder" onPress={clearReminder}/> : null}
            </Sheet>
            <TimePicker
                visible={pickerOpen}
                value={custom || (() => { const d = new Date(); d.setHours(d.getHours() + 2, 0, 0, 0); return d; })()}
                onConfirm={(time) => {
                    setPickerOpen(false);
                    setCustom(nextAt(time));
                    setChoice("custom");
                    setTimeout(() => setRemindOpen(true), 260);
                }}
                onCancel={() => {
                    setPickerOpen(false);
                    setTimeout(() => setRemindOpen(true), 260);
                }}
            />
            <Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}
                   bottom={(viewOnly ? 24 : 96) + insets.bottom}/>
        </KeyboardAvoidingView>
    );
};

/** One choice in Remind me later: radio, name, and its time (or a chevron for Pick a time). */
const ReminderOption = ({title, time, selected, onPress}) => (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{selected}}
               style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 15,
                   opacity: pressed ? 0.7 : 1})}>
        <Radio selected={selected}/>
        <Txt variant="bodyStrong" style={{flex: 1}}>{title}</Txt>
        {time ? <Txt variant="small" color={colors.ink2}>{time}</Txt> : <Icon name="caret-right" size={18} color={colors.muted}/>}
    </Pressable>
);

export default QuestDetailScreen;
