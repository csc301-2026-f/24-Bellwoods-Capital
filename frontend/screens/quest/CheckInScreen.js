import React, {useContext, useEffect, useRef, useState} from "react";
import {Alert, Pressable, View} from "react-native";
import Slider from "@react-native-community/slider";
import {NetworkContext} from "../../contexts/Networking";
import * as Achievements from "../Achievements";
import {Button, Card, Field, IconButton, Screen, Toast, Txt, colors} from "../../ui";
import {canFavourite, realText} from "../../utils/questHelpers";

/** Post-quest check-in (Figma: 03 How did it feel). Completes the quest, then shows Quest complete. */
const CheckInScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const {quest, journey, answer, numericField, numericTotal} = route.params;
    const isAIQuest = quest.is_ai_generated === true || quest.is_ai_generated === "True";
    const [feelingRating, setFeelingRating] = useState(5);
    const [questRating, setQuestRating] = useState(5);
    const [surveyAnswer, setSurveyAnswer] = useState("");
    const [busy, setBusy] = useState(false);
    const [favourite, setFavourite] = useState(quest.is_playlist === true || quest.is_playlist === "True");
    const [toast, setToast] = useState(null);
    const submitBusy = useRef(false);
    const favouriteChanged = useRef(false);
    const favouriteBusy = useRef(false);
    const survey = realText(quest.survey_question);
    const getPlaylistQuests = context.getPlaylistQuests;
    // Sliders start at 5, so only a moved slider or a typed note counts as an answer worth saving.
    const hasChanges = feelingRating !== 5 || questRating !== 5 || surveyAnswer.trim().length > 0;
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

    const submit = async () => {
        if (submitBusy.current) return;
        submitBusy.current = true;
        setBusy(true);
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
                oldCoins, journeyCompleted, numericTotal,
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
                    {purchased || isAIQuest ? null : <IconButton icon="share-network" plain onPress={() => navigation.navigate("Share Quest",
                        {quest, journey, purpose: "invite"})}
                        accessibilityLabel={`Share ${quest.name}`}
                        accessibilityHint="Choose a chat to share this quest with"/>}
                    {!canFavourite(quest) ? null : <IconButton icon="heart" plain onPress={toggleFavourite}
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
                    <Toast visible={!!toast} text={toast} onHide={() => setToast(null)} bottom={24}/>
                </>
            )}
            contentStyle={{gap: 12}}
        >
            <Txt variant="title" accessibilityRole="header">How did that feel?</Txt>
            <Txt color={colors.ink2}>Your answers help us pick better quests for you.</Txt>
            <RatingScale
                title="How do you feel after this quest?"
                accessibilityLabel="Rate your feeling after completing the quest"
                low="1 · Very low" high="10 · Great"
                value={feelingRating} onChange={setFeelingRating} disabled={busy}
                style={{marginTop: 12}}
            />
            <RatingScale
                title="How much did you like this quest?"
                accessibilityLabel="Rate how much you liked the quest"
                low="1 · Not at all" high="10 · Loved it"
                value={questRating} onChange={setQuestRating} disabled={busy}
            />
            <Field
                label={survey ? survey : "Anything to add? Optional"}
                value={surveyAnswer}
                onChangeText={setSurveyAnswer}
                placeholder={survey ? "Write your response" : "Add a note"}
                style={{marginTop: 16}}
            />
        </Screen>
    );
};

const RatingScale = ({title, accessibilityLabel, low, high, value, onChange, disabled, style}) => (
    <Card padded style={[{gap: 10}, style]}>
        <View style={{flexDirection: "row", alignItems: "center", gap: 12}}>
            <Txt variant="bodyStrong" accessibilityRole="header" style={{flex: 1}}>{title}</Txt>
            <Txt variant="bodyStrong" color={colors.accent} align="right" numberOfLines={1}
                 style={{minWidth: 72, flexShrink: 0, fontVariant: ["tabular-nums"]}}>{value} / 10</Txt>
        </View>
        <Slider
            minimumValue={1} maximumValue={10} step={1} value={value} onValueChange={onChange}
            disabled={disabled} style={{height: 44}}
            minimumTrackTintColor={colors.accent} maximumTrackTintColor={colors.lineStrong}
            thumbTintColor={colors.accent}
            accessible accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel}
            accessibilityValue={{min: 1, max: 10, now: value, text: `${value} out of 10`}}
        />
        <View style={{flexDirection: "row", justifyContent: "space-between", gap: 12}}>
            <Txt variant="caption" color={colors.ink2} style={{flex: 1}}>{low}</Txt>
            <Txt variant="caption" color={colors.ink2} align="right" style={{flex: 1}}>{high}</Txt>
        </View>
    </Card>
);

export default CheckInScreen;
