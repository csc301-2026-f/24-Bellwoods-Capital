import React, {useCallback, useContext, useState} from "react";
import {Alert, Pressable, ScrollView, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Divider, Icon, IconButton, Illustration, Tag, Txt, colors} from "../../ui";
import {categoryForJourney} from "../../theme/tokens";
import {difficultyLabel, journeyLabel, journeyPhoto, minutesLabel, paragraph} from "../../utils/questHelpers";

/** Journey detail (Figma: 04 Journey detail): the path through the journey, done / today / upcoming. */
const JourneyDetailScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const insets = useSafeAreaInsets();
    const {journey} = route.params;
    const [progress, setProgress] = useState([]);
    const [isActive, setIsActive] = useState(false);
    const [busy, setBusy] = useState(false);
    const [favourite, setFavourite] = useState(!!journey.is_favourite);
    const category = categoryForJourney(journey.name);

    const load = useCallback(async () => {
        const [p, active] = await Promise.all([context.getJourneyProgress(journey.id), context.getActiveJourneys()]);
        setProgress(Array.isArray(p) ? p : []);
        setIsActive(Array.isArray(active) && active.some((j) => j.id === journey.id));
    }, [journey.id]);

    useFocusEffect(useCallback(() => {
        load();
    }, [load]));

    const quests = progress.length ? progress : (journey.quests || []);
    const nextIndex = quests.findIndex((q) => !q.completed);
    const minutes = quests.reduce((sum, q) => sum + (Number(q.estimated_time) || 0), 0);
    const perDay = quests.length ? Math.round(minutes / quests.length) : 0;

    const start = async () => {
        setBusy(true);
        try {
            await context.activateJourney(journey.id);
            await load();
        } finally {
            setBusy(false);
        }
    };

    const leave = () => Alert.alert("Leave this journey?", "Your progress in it will be cleared.", [
        {text: "Cancel", style: "cancel"},
        {text: "Leave", style: "destructive", onPress: async () => {
            await context.dropJourney(journey.id);
            navigation.goBack();
        }},
    ]);

    const toggleFavourite = async () => {
        const next = !favourite;
        setFavourite(next);
        if (next) await context.addToFavouriteJourneys(journey.id, journey.is_user_journey);
        else await context.removeFromFavouriteJourneys(journey.id, journey.is_user_journey);
    };

    const openQuest = (quest, index) => {
        const doable = isActive && (index === nextIndex || quest.completed);
        navigation.navigate(doable ? "Quest Details" : "View Quest", {quest, journey, viewOnly: !doable});
    };

    return (
        <View style={{flex: 1, backgroundColor: colors.canvas}}>
            <ScrollView contentContainerStyle={{paddingBottom: 24}} showsVerticalScrollIndicator={false}>
                <Illustration name={category} uri={journeyPhoto(journey)} height={260}/>
                <View style={{position: "absolute", top: insets.top + 8, left: 20, right: 20, flexDirection: "row"}}>
                    <IconButton icon="arrow-left" filled onPress={() => navigation.goBack()} accessibilityLabel="Back"/>
                    <View style={{flex: 1}}/>
                    <IconButton icon="heart" filled onPress={toggleFavourite}
                                color={favourite ? colors.danger : colors.ink} weight={favourite ? "fill" : "regular"}
                                accessibilityLabel={favourite ? "Remove from favourites" : "Add to favourites"}/>
                </View>
                <View style={{paddingHorizontal: 24, paddingTop: 20, gap: 10}}>
                    <Txt variant="title">{journey.name}</Txt>
                    <View style={{flexDirection: "row", gap: 16, flexWrap: "wrap"}}>
                        <Meta icon="calendar-blank" text={`${quests.length} quests`}/>
                        {perDay ? <Meta icon="clock" text={`About ${perDay} min a day`}/> : null}
                        {isActive ? <Tag label="In progress" tone="accent"/> : null}
                    </View>
                    {paragraph(journey.description) ? (
                        <Txt color={colors.ink2} testID="journey-description">{paragraph(journey.description)}</Txt>
                    ) : null}
                    <View style={{marginTop: 6}}>
                        {quests.map((q, i) => {
                            const state = q.completed ? "done" : isActive && i === nextIndex ? "now" : "later";
                            return (
                                // A journey can include the same quest on more than one day, so key by day, not quest id.
                                <View key={`day-${i}-${q.id}`}>
                                    {i > 0 ? <Divider/> : null}
                                    <Pressable onPress={() => openQuest(q, i)} accessibilityRole="button"
                                               accessibilityLabel={`Day ${i + 1}: ${q.name}${state === "done" ? ", done" : state === "now" ? ", today" : ""}`}
                                               style={({pressed}) => ({flexDirection: "row", alignItems: "center",
                                                   gap: 14, paddingVertical: 11, opacity: pressed ? 0.6 : 1})}>
                                        <DayDot n={i + 1} state={state}/>
                                        <View style={{flex: 1}}>
                                            <Txt variant="bodyStrong" color={state === "done" ? colors.ink2 : colors.ink}>
                                                {q.name}
                                            </Txt>
                                            <Txt variant="caption" color={colors.ink2}>
                                                {[journeyLabel(q, null, journey), minutesLabel(q.estimated_time),
                                                    difficultyLabel(q.difficulty)].filter(Boolean).join(" · ")}
                                            </Txt>
                                        </View>
                                        {state === "now" ? <Tag label="Today" category={category}/> : null}
                                    </Pressable>
                                </View>
                            );
                        })}
                    </View>
                    {isActive ? (
                        <Pressable onPress={leave} style={{alignSelf: "center", padding: 12}}>
                            <Txt variant="smallStrong" color={colors.danger}>Leave this journey</Txt>
                        </Pressable>
                    ) : null}
                </View>
            </ScrollView>
            <View style={{paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16) + 4}}>
                {isActive ? (
                    nextIndex >= 0 ? (
                        <Button title={`Continue with Day ${nextIndex + 1}`}
                                onPress={() => openQuest(quests[nextIndex], nextIndex)}/>
                    ) : (
                        <Button title="Journey complete" disabled/>
                    )
                ) : (
                    <Button title="Start this journey" onPress={start} loading={busy} testID="start-journey"/>
                )}
            </View>
        </View>
    );
};

const Meta = ({icon, text}) => (
    <View style={{flexDirection: "row", alignItems: "center", gap: 6}}>
        <Icon name={icon} size={16} color={colors.ink2}/>
        <Txt variant="small" color={colors.ink2}>{text}</Txt>
    </View>
);

const DayDot = ({n, state}) => {
    if (state === "done") {
        return (
            <View style={{width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accent,
                alignItems: "center", justifyContent: "center"}}>
                <Icon name="check" size={14} color={colors.onInk} weight="bold"/>
            </View>
        );
    }
    const now = state === "now";
    return (
        <View style={{width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center",
            backgroundColor: now ? colors.ink : "transparent", borderWidth: now ? 0 : 1, borderColor: colors.lineStrong}}>
            <Txt variant="captionStrong" color={now ? colors.onInk : colors.ink2}>{n}</Txt>
        </View>
    );
};

export default JourneyDetailScreen;
