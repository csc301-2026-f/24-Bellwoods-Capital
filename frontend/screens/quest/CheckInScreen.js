import React, {useContext, useEffect, useRef, useState} from "react";
import {Alert, Pressable, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {ChatSelectModal} from "../../components/ChatSelectModal";
import * as Achievements from "../Achievements";
import {Button, Chip, Field, Icon, IconButton, Screen, Toast, Txt, colors} from "../../ui";
import {realText} from "../../utils/questHelpers";

// The backend stores two 1-10 ratings. Moods and "would you do it again" map onto them.
const MOODS = [
    {icon: "smiley-sad", label: "Low", rating: 2},
    {icon: "smiley-meh", label: "Meh", rating: 4},
    {icon: "smiley", label: "Good", rating: 6},
    {icon: "smiley-wink", label: "Great", rating: 8},
    {icon: "heart", label: "Loved it", rating: 10},
];
const AGAIN = [{label: "Yes", rating: 9}, {label: "Maybe", rating: 6}, {label: "Not for me", rating: 2}];

/** Post-quest check-in (Figma: 03 How did it feel). Completes the quest, then shows Quest complete. */
const CheckInScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const {quest, journey, answer, numericField} = route.params;
    const [mood, setMood] = useState(null);
    const [again, setAgain] = useState(null);
    const [surveyAnswer, setSurveyAnswer] = useState("");
    const [busy, setBusy] = useState(false);
    const [shareOpen, setShareOpen] = useState(false);
    const [favourite, setFavourite] = useState(quest.is_playlist === true || quest.is_playlist === "True");
    const [toast, setToast] = useState(null);
    const submitBusy = useRef(false);
    const favouriteChanged = useRef(false);
    const favouriteBusy = useRef(false);
    const survey = realText(quest.survey_question);
    const getPlaylistQuests = context.getPlaylistQuests;
    const hasChanges = mood !== null || again !== null || surveyAnswer.trim().length > 0;
    const isUserQuest = quest.is_user_quest === true || quest.is_user_quest === "True";
    const purchased = quest.is_unlocked === true || quest.is_unlocked === "True";

    useEffect(() => {
        let active = true;
        if (typeof getPlaylistQuests !== "function") return undefined;
        Promise.resolve().then(() => getPlaylistQuests()).then((playlist) => {
            if (!active || favouriteChanged.current || !Array.isArray(playlist)) return;
            setFavourite(playlist.some((item) => item.id === quest.id &&
                (item.is_user_quest === true || item.is_user_quest === "True") === isUserQuest));
        }).catch(() => {
            // Keep the quest's route state when the playlist cannot be refreshed.
        });
        return () => { active = false; };
    }, [getPlaylistQuests, isUserQuest, quest.id]);

    const toggleFavourite = async () => {
        if (favouriteBusy.current) return;
        favouriteBusy.current = true;
        favouriteChanged.current = true;
        const previous = favourite;
        const next = !previous;
        setFavourite(next);
        try {
            let result;
            if (next) {
                result = isUserQuest
                    ? await context.addUserSubmittedQuest(quest.id)
                    : await context.addToPlaylist(quest.id);
                if (!result || result.error || result.detail || result.Success === "Failure" || result.Sucess === "Failure") {
                    throw new Error("Could not add quest to favourites");
                }
                setToast("Added to favourites");
            } else {
                result = await context.removeFromPlaylist(quest.id, isUserQuest);
                if (!result || result.error || result.detail || result.Success === "Failure" || result.Sucess === "Failure") {
                    throw new Error("Could not remove quest from favourites");
                }
                setToast("Removed from favourites");
            }
        } catch {
            setFavourite(previous);
            favouriteChanged.current = false;
            setToast("Couldn't update favourites");
        } finally {
            favouriteBusy.current = false;
        }
    };

    const shareToChat = async (chat) => {
        setShareOpen(false);
        const ok = isUserQuest
            ? await context.sendSharedSubmittedQuestMessage(chat.chat_id, quest.id)
            : await context.sendSharedQuestMessage(chat.chat_id, quest.id);
        if (ok) setToast("Shared with your buddy");
    };

    const submit = async () => {
        if (submitBusy.current) return;
        submitBusy.current = true;
        setBusy(true);
        const feelingRating = mood === null ? 5 : MOODS[mood].rating;
        const questRating = again === null ? 5 : AGAIN[again].rating;
        try {
            const [oldMeta, oldAchievements, oldCoins] = await Promise.all([
                context.getUserMeta(), context.getAllAchievements(), context.getCoins(),
            ]);
            let journeyCompleted = false;
            if (journey != null) {
                const completion = await context.completeQuest(journey.id, quest.id, answer, feelingRating, questRating,
                    surveyAnswer, numericField);
                if (completion?.Success !== "Success") throw new Error("Quest completion was not confirmed");
                // True when this quest finished the journey: Quest complete then plays the journey celebration.
                journeyCompleted = completion.journeyCompleted === true;
            } else if (quest.email !== undefined || (quest.is_user_quest !== undefined && quest.is_user_quest)) {
                await context.completeSubmittedQuest(quest.id, answer, feelingRating, questRating, surveyAnswer,
                    numericField);
            } else if (quest.is_ai_generated) {
                await context.completeAIGeneratedUserQuest(quest.id, answer, feelingRating, questRating, surveyAnswer,
                    numericField);
            } else {
                await context.completeQuest("FeaturedQuests", quest.id, answer, feelingRating, questRating,
                    surveyAnswer, numericField);
            }
            navigation.navigate("XP", {
                quest, journey, answer,
                oldXp: oldMeta?.xp_carryover, oldLevel: oldMeta?.level, oldXpRequirement: oldMeta?.level_xp_requirement,
                oldCoins, journeyCompleted,
            });
            context.getStreak();
            const newAchievements = await context.getAllAchievements();
            // Achievements.js doesn't export this yet (same on main), so only call it once it exists.
            // eslint-disable-next-line import/namespace
            Achievements.notifyOfNewlyCompletedAchievements?.(oldAchievements, newAchievements);
        } catch {
            Alert.alert("Couldn’t save your check-in", "Please try again when you have a connection.");
        } finally {
            submitBusy.current = false;
            setBusy(false);
        }
    };

    return (
        <Screen
            keyboard
            scroll
            header={(
                <View style={{height: 56, flexDirection: "row", alignItems: "center", justifyContent: "flex-end",
                    paddingHorizontal: 20, gap: 4}}>
                    {purchased ? null : <IconButton icon="share-network" plain onPress={() => setShareOpen(true)}
                        accessibilityLabel={`Share ${quest.name}`}
                        accessibilityHint="Choose a chat to share this quest with"/>}
                    {purchased ? null : <IconButton icon="heart" plain onPress={toggleFavourite}
                        color={favourite ? colors.danger : colors.ink} weight={favourite ? "fill" : "regular"}
                        accessibilityLabel={favourite ? `Remove ${quest.name} from favourites` : `Add ${quest.name} to favourites`}
                        accessibilityState={{selected: favourite}}/>}
                </View>
            )}
            footer={(
                <>
                    {hasChanges ? <Button title="Save and finish" onPress={submit} loading={busy} testID="save-feedback"
                            accessibilityLabel={busy ? "Submitting quest feedback" : "Save and finish"}/> :
                        <Button title="Skip" variant="secondary" onPress={submit} loading={busy} testID="skip-feedback"
                                accessibilityLabel="Skip check-in"/>}
                </>
            )}
            overlay={(
                <>
                    <ChatSelectModal
                        onPressChatRoom={shareToChat}
                        title="Who would you like to share this quest with?"
                        visible={shareOpen}
                        setVisible={setShareOpen}
                    />
                    <Toast visible={!!toast} text={toast} onHide={() => setToast(null)} bottom={24}/>
                </>
            )}
            contentStyle={{gap: 12}}
        >
            <Txt variant="title" accessibilityRole="header">How did that feel?</Txt>
            <Txt color={colors.ink2}>Your answers help us pick better quests for you.</Txt>
            <View style={{flexDirection: "row", justifyContent: "space-between", marginTop: 12}}
                  accessibilityRole="radiogroup" accessibilityLabel="Rate your feeling after completing the quest">
                {MOODS.map((m, i) => {
                    const on = mood === i;
                    return (
                        <Pressable key={m.label} onPress={() => setMood(i)} accessibilityRole="radio"
                                   accessibilityState={{selected: on}} accessibilityLabel={m.label}
                                   style={{alignItems: "center", gap: 8, width: 60}}>
                            <View style={{width: 56, height: 56, borderRadius: 28, alignItems: "center",
                                justifyContent: "center", backgroundColor: on ? colors.ink : "transparent",
                                borderWidth: on ? 0 : 1, borderColor: colors.lineStrong}}>
                                <Icon name={m.icon} size={26} color={on ? colors.onInk : colors.ink2}/>
                            </View>
                            <Txt variant="caption" color={on ? colors.ink : colors.ink2}>{m.label}</Txt>
                        </Pressable>
                    );
                })}
            </View>
            <Txt variant="bodyStrong" style={{marginTop: 16}}>Would you do it again?</Txt>
            <View style={{flexDirection: "row", gap: 8}} accessibilityRole="radiogroup"
                  accessibilityLabel="Would you do it again?">
                {AGAIN.map((a, i) => (
                    <Chip key={a.label} label={a.label} selected={again === i} onPress={() => setAgain(i)}
                          accessibilityRole="radio"/>
                ))}
            </View>
            <Field
                label={survey ? survey : "Anything to add? Optional"}
                value={surveyAnswer}
                onChangeText={setSurveyAnswer}
                placeholder="Felt good to slow down."
                style={{marginTop: 16}}
            />
        </Screen>
    );
};

export default CheckInScreen;
