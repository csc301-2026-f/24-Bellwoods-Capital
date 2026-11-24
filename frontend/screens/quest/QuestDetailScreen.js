import React, {useContext, useEffect, useState} from "react";
import {Alert, Linking, Pressable, ScrollView, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {NetworkContext} from "../../contexts/Networking";
import {ChatSelectModal} from "../../components/ChatSelectModal";
import {Button, Card, Divider, Icon, IconButton, Illustration, Radio, Sheet, Tag, Toast, Txt, colors} from "../../ui";
import TimePicker from "../../ui/TimePicker";
import QuestVideo from "../../components/QuestVideo";
import {parseQuestVideo} from "../../utils/questVideo";
import {
    cancelReminder, clockLabel, loadReminder, nextAt, reminderOptions, scheduleReminder, timeLabel,
} from "../../utils/questReminder";
import {
    categoryForQuest, difficultyLabel, journeyByQuestId, journeyLabel, minutesLabel, paragraph, realText, splitSteps,
} from "../../utils/questHelpers";

/**
 * Quest detail (Figma: 03 Quest detail). Shows why the quest works and how to do it.
 * Route params: quest, journey (optional), viewOnly (optional, hides Begin).
 */
const QuestDetailScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const insets = useSafeAreaInsets();
    const {quest, journey = null, viewOnly = false} = route.params;
    const [favourite, setFavourite] = useState(quest.is_playlist === true || quest.is_playlist === "True");
    const [shareOpen, setShareOpen] = useState(false);
    const [toast, setToast] = useState(null);
    const [reminder, setReminder] = useState(null);
    const [remindOpen, setRemindOpen] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [choice, setChoice] = useState(null); // an option key, or "custom"
    const [custom, setCustom] = useState(null); // the picked time, for "Pick a time"
    const options = remindOpen ? reminderOptions() : [];
    const chosenAt = choice === "custom" ? custom : options.find((o) => o.key === choice)?.at;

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
    const why = paragraph(quest.explanation) || paragraph(quest.description);
    const steps = splitSteps(quest.instructions);
    const stepsFallback = !steps.length && paragraph(quest.description) !== why ? splitSteps(quest.description) : [];
    const allSteps = steps.length ? steps : stepsFallback;
    // Links the in-app player understands play under the description; others keep the header button.
    const video = parseQuestVideo(quest.video);
    const isUserQuest = quest.is_user_quest === true || quest.is_user_quest === "True";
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

    const shareToChat = async (chat) => {
        setShareOpen(false);
        const ok = isUserQuest
            ? await context.sendSharedSubmittedQuestMessage(chat.chat_id, quest.id)
            : await context.sendSharedQuestMessage(chat.chat_id, quest.id);
        if (ok) setToast("Shared with your buddy");
    };

    return (
        <View style={{flex: 1, backgroundColor: colors.canvas}}>
            <ChatSelectModal
                onPressChatRoom={shareToChat}
                title="Who would you like to share this quest with?"
                visible={shareOpen}
                setVisible={setShareOpen}
            />
            <ScrollView contentContainerStyle={{paddingBottom: 24}} showsVerticalScrollIndicator={false}>
                <Illustration name={category} height={300}/>
                <View style={{position: "absolute", top: insets.top + 8, left: 20, right: 20, flexDirection: "row",
                    gap: 10}}>
                    <IconButton icon="arrow-left" filled onPress={() => navigation.goBack()} accessibilityLabel="Back"/>
                    <View style={{flex: 1}}/>
                    {quest.video && !video ? (
                        <IconButton icon="play" filled onPress={() => Linking.openURL(quest.video)}
                                    accessibilityLabel={`Play video for ${quest.name}`}
                                    accessibilityHint="Opens the quest video link"/>
                    ) : null}
                    {purchased ? null : <IconButton icon="share-network" filled onPress={() => setShareOpen(true)}
                                accessibilityLabel={`Share ${quest.name}`}
                                accessibilityHint="Choose a chat to share this quest with"/>}
                    {purchased ? null : <IconButton icon="heart" filled onPress={toggleFavourite}
                                color={favourite ? colors.danger : colors.ink} weight={favourite ? "fill" : "regular"}
                                accessibilityLabel={favourite ? `Remove ${quest.name} from favourites` : `Add ${quest.name} to favourites`}
                                accessibilityState={{selected: favourite}}/>}
                </View>
                <View style={{paddingHorizontal: 24, paddingTop: 22, gap: 10}}>
                    <View style={{flexDirection: "row", gap: 6, flexWrap: "wrap"}}>
                        <Tag label={journeyLabel(quest, journeyMap, journey)} category={category}/>
                        {minutesLabel(quest.estimated_time) ? <Tag label={minutesLabel(quest.estimated_time)} icon="clock"/> : null}
                        {difficultyLabel(quest.difficulty) ? <Tag label={difficultyLabel(quest.difficulty)}/> : null}
                    </View>
                    <Txt variant="title">{quest.name}</Txt>
                    {why ? <Txt color={colors.ink2}>{why}</Txt> : null}
                    {video ? <QuestVideo video={video} title={quest.name}/> : null}
                    {allSteps.length ? (
                        <View style={{marginTop: 8}}>
                            <Txt variant="bodyStrong" style={{marginBottom: 4}} accessibilityRole="header">How to do it</Txt>
                            {allSteps.map((step, i) => (
                                <View key={i}>
                                    {i > 0 ? <Divider/> : null}
                                    <View style={{flexDirection: "row", gap: 14, paddingVertical: 12}}>
                                        <Txt variant="cardTitle" color={colors.accent} style={{width: 18}}>{i + 1}</Txt>
                                        <Txt style={{flex: 1}}>{step}</Txt>
                                    </View>
                                </View>
                            ))}
                        </View>
                    ) : null}
                </View>
            </ScrollView>
            {!viewOnly ? (
                <View style={{paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16) + 4}}>
                    <View style={{flexDirection: "row", gap: 10}}>
                        <Button title="Begin quest" testID="begin-quest" style={{flex: 1}}
                                accessibilityLabel={`Start quest: ${quest.name}`}
                                onPress={() => navigation.navigate("Quest Response", {quest, journey})}/>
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
        </View>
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
