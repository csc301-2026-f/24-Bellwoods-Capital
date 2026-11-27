import React, {useContext, useEffect, useState} from "react";
import {cancelReminder} from "../../utils/questReminder";
import {View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Card, Icon, Illustration, Loading, Ring, Screen, Txt, colors} from "../../ui";
import {categoryForJourney} from "../../theme/tokens";
import {amountLabel, journeyPhoto, questCount, realText} from "../../utils/questHelpers";
import QuestCompletionCelebration from "../../components/QuestCompletionCelebration";
import JourneyCompletionCelebration from "../../components/celebrations/JourneyCompletionCelebration";
import useJourneyCelebration from "../../hooks/useJourneyCelebration";

/**
 * Quest complete (Figma: 03 Quest complete). Replaces the XP screen: shows progress to the next level,
 * the streak, XP and coins earned, the person's own words, and what comes next in their journey.
 */
const QuestCompleteScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const {
        quest, journey, answer, oldXp = 0, oldLevel = 1, oldXpRequirement = 100, oldCoins, numericTotal,
    } = route.params;
    const isAIQuest = quest.is_ai_generated === true || quest.is_ai_generated === "True";
    const [meta, setMeta] = useState(null);
    const [coins, setCoins] = useState(null);
    const [next, setNext] = useState(null);
    // Finishing the last quest of a journey adds balloons and confetti on top of the usual celebration.
    // Read before the celebration hook clears the flag, so Share Quest can show "journey complete" too.
    const [journeyFinished] = useState(route.params?.journeyCompleted === true);
    const journeyCelebration = useJourneyCelebration(route, navigation);

    useEffect(() => {
        cancelReminder(context.username, quest?.id);
        navigation.setOptions({gestureEnabled: false});
        (async () => {
            const [m, c] = await Promise.all([context.getUserMeta(), context.getCoins(), context.getStreak()]);
            setMeta(m);
            setCoins(c);
            if (journey) {
                const progress = await context.getJourneyProgress(journey.id);
                setNext((Array.isArray(progress) ? progress : []).find((q) => !q.completed) || null);
            }
        })();
    }, []);

    if (!meta) {
        return <Screen><Loading/></Screen>;
    }

    const level = meta.level;
    const xp = meta.xp_carryover;
    const requirement = meta.level_xp_requirement || 100;
    const gained = level > oldLevel ? (oldXpRequirement - oldXp) + xp : xp - oldXp;
    const coinGain = typeof oldCoins === "number" && typeof coins === "number" ? coins - oldCoins : null;
    const streak = context.streak?.streak || 0;
    const note = realText(answer);
    const count = typeof numericTotal === "number" ? questCount(quest) : null;

    const backToToday = () => {
        navigation.popToTop();
        navigation.navigate("TodayTab", {screen: "Today"});
    };
    const done = () => {
        if (quest.is_unlocked) {
            navigation.navigate("Shop");
        } else {
            backToToday();
        }
    };

    return (
        <Screen
            scroll
            overlay={(
                <>
                    <QuestCompletionCelebration/>
                    {journeyCelebration.celebrating ? (
                        <JourneyCompletionCelebration onFinish={journeyCelebration.finish}/>
                    ) : null}
                </>
            )}
            contentStyle={{alignItems: "center", gap: 10, paddingTop: 24}}
            footer={(
                <>
                    <Button title={quest.is_unlocked ? "Back to Unlock" : "Back to Today"} onPress={done} testID="done"
                            accessibilityHint={quest.is_unlocked ? "Returns to the shop" : "Returns to Today"}/>
                    {isAIQuest ? <Txt variant="caption" color={colors.ink2} align="center">
                        AI quests are personal and can’t be shared.
                    </Txt> : <Button title="Share with a buddy" variant="secondary" icon="paper-plane-tilt"
                        accessibilityHint="Opens quest sharing options"
                        onPress={() => navigation.navigate("Share Quest", {quest, journey, answer,
                            purpose: "share", journeyCompleted: journeyFinished})}/>}
                    {quest.is_unlocked ? (
                        <Button title="Back to Today" variant="ghost" onPress={backToToday}
                                accessibilityHint="Returns to Today"/>
                    ) : null}
                </>
            )}
        >
            <Ring size={104} progress={xp / requirement}
                  accessibilityLabel={`Level ${level} XP progress`}
                  accessibilityValue={{min: 0, max: requirement, now: xp, text: `${xp} of ${requirement} XP`}}>
                <Icon name="check" size={40} color={colors.accent} weight="bold"/>
            </Ring>
            <Txt variant="display" align="center" style={{marginTop: 6}} accessibilityRole="header">
                {level > oldLevel ? `Level ${level}!` : "Nicely done."}
            </Txt>
            <Txt color={colors.ink2} align="center">
                {streak > 1 ? `That’s ${streak} days in a row.` : "That’s day one of your streak."}
            </Txt>
            <View style={{flexDirection: "row", gap: 10, alignSelf: "stretch", marginTop: 10}}>
                <Card padded style={{flex: 1, gap: 4, paddingVertical: 14}}>
                    <View style={{flexDirection: "row", alignItems: "center", gap: 6}}>
                        <Icon name="sparkle" size={16} color={colors.accent} weight="fill"/>
                        <Txt variant="bodyStrong">+{Math.max(gained, 0)} XP</Txt>
                    </View>
                    <Txt variant="caption" color={colors.ink2}>Level {level} · {xp} of {requirement}</Txt>
                </Card>
                <Card padded style={{flex: 1, gap: 4, paddingVertical: 14}}>
                    <View style={{flexDirection: "row", alignItems: "center", gap: 6}}>
                        <Icon name="coin" size={16} color={colors.gold} weight="fill"/>
                        <Txt variant="bodyStrong">
                            {coinGain && coinGain > 0 ? `+${coinGain} coins` : `${coins ?? 0} coins`}
                        </Txt>
                    </View>
                    <Txt variant="caption" color={colors.ink2}>
                        {coinGain && coinGain > 0 ? `Balance: ${coins}` : "Your balance"}
                    </Txt>
                </Card>
            </View>
            {count ? (
                <Card padded style={{alignSelf: "stretch", gap: 4}} testID="count-total">
                    <Txt variant="caption" color={colors.ink2}>{count.label} · your total</Txt>
                    <Txt variant="bodyStrong">{amountLabel(numericTotal, count)}</Txt>
                </Card>
            ) : null}
            {note ? (
                <Card padded style={{alignSelf: "stretch", gap: 6}}>
                    <Txt variant="caption" color={colors.ink2}>Response</Txt>
                    <Txt variant="quote">“{note}”</Txt>
                </Card>
            ) : null}
            {journey && next ? (
                <View style={{flexDirection: "row", alignItems: "center", gap: 12, alignSelf: "stretch", padding: 4}}>
                    <Illustration name={categoryForJourney(journey.name)} uri={journeyPhoto(journey)} width={44} height={44} radius={12}/>
                    <View style={{flex: 1}}>
                        <Txt variant="caption" color={colors.ink2}>Up next in {journey.name}</Txt>
                        <Txt variant="smallStrong">{next.name} · tomorrow</Txt>
                    </View>
                </View>
            ) : null}
        </Screen>
    );
};

export default QuestCompleteScreen;
