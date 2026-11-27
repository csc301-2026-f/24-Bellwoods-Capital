import React, {useCallback, useContext, useState} from "react";
import {Alert, FlatList, Pressable, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../contexts/Networking";
import {ChatSelectModal} from "./ChatSelectModal";
import {
    Button, Divider, EmptyState, IconWell, Illustration, Loading, QuestRow, Sheet, Txt, categoryForJourney, colors,
} from "../ui";
import {categoryForQuest, journeyByQuestId, journeyPhoto, questMeta, questPhoto} from "../utils/questHelpers";

// One section of your library: tap an item to open it, press and hold for more options.
// Moved here from LibraryScreen so You → Library and Explore → Created run the same code instead of two copies.

const EMPTY = {
    "Favourites-Quests": {icon: "heart", title: "No favourite quests", body: "Tap the heart on a quest to keep it here."},
    "Favourites-Journeys": {icon: "heart", title: "No favourite journeys", body: "Favourite a journey from its page to keep it here."},
    "Created-Quests": {icon: "pencil-simple", title: "No quests yet", body: "Make your own quest to do or share with buddies."},
    "Created-Journeys": {icon: "path", title: "No journeys yet", body: "Group your quests into a journey of your own."},
    "Shared-Quests": {icon: "paper-plane-tilt", title: "Nothing shared yet", body: "Quests your buddies send you show up here."},
};

const list = (x) => (Array.isArray(x) ? x : []);

export const LibraryList = ({section, navigation, onToast}) => {
    const context = useContext(NetworkContext);
    const [data, setData] = useState(null);
    const [options, setOptions] = useState(null); // {item, type}
    const [shareQuest, setShareQuest] = useState(null);

    const load = useCallback(async () => {
        const [saved, savedJourneys, created, createdJourneys, shared] = await Promise.all([
            context.getPlaylistQuests(), context.getFavouriteJourneys(), context.getUserQuests(),
            context.getCreatedJourneys(), context.getSharedQuests(),
        ]);
        setData({
            "Favourites-Quests": list(saved), "Favourites-Journeys": list(savedJourneys),
            "Created-Quests": list(created), "Created-Journeys": list(createdJourneys),
            "Shared-Quests": list(shared),
        });
    }, [context.token]);

    useFocusEffect(useCallback(() => {
        load();
    }, [load]));

    const journeyMap = journeyByQuestId(context.journeys);
    const isJourneys = section.endsWith("Journeys");
    const items = data ? data[section] : [];

    const openQuest = (quest) => navigation.navigate("Quest Details", {quest, journey: null});
    const openJourney = (journey) => navigation.navigate("Journey Details", {journey});

    const run = async (fn, message) => {
        setOptions(null);
        await fn();
        onToast?.(message);
        load();
    };

    const actionsFor = ({item, type}) => {
        if (type === "Favourites-Quests") {
            return [{icon: "heart", title: "Remove from favourites",
                run: () => run(() => context.removeFromPlaylist(item.id, !!item.is_user_quest), "Removed from favourites")}];
        }
        if (type === "Favourites-Journeys") {
            return [{icon: "heart", title: "Remove from favourites",
                run: () => run(() => context.removeFromFavouriteJourneys(item.id, !!item.is_user_journey),
                    "Removed from favourites")}];
        }
        if (type === "Shared-Quests") {
            return [{icon: "x", title: "Remove from shared",
                run: () => run(() => context.removeFromPlaylist(item.id, true), "Removed")}];
        }
        if (type === "Created-Quests") {
            return [
                {icon: "pencil-simple", title: "Edit quest", run: () => {
                    setOptions(null);
                    navigation.navigate("Edit Quest", {quest: item});
                }},
                {icon: "paper-plane-tilt", title: "Share with a buddy", run: () => {
                    setOptions(null);
                    setShareQuest(item);
                }},
                {icon: "trash", title: "Delete quest", danger: true, run: () => {
                    setOptions(null);
                    Alert.alert("Delete this quest?", "It’s removed for good, including for anyone you shared it with.", [
                        {text: "Cancel", style: "cancel"},
                        {text: "Delete", style: "destructive",
                            onPress: () => run(() => context.deleteUserSubmittedQuest(item.id), "Quest deleted")},
                    ]);
                }},
            ];
        }
        if (type === "Created-Journeys") {
            return [{icon: "pencil-simple", title: "Edit journey", run: () => {
                setOptions(null);
                navigation.navigate("Edit Journey", {journey: item});
            }}];
        }
        return [];
    };

    const renderItem = ({item}) => isJourneys ? (
        <Pressable onPress={() => openJourney(item)} onLongPress={() => setOptions({item, type: section})}
                   delayLongPress={350} accessibilityRole="button" accessibilityLabel={`View journey: ${item.name}`}
                   accessibilityHint="Long press for more options"
                   accessibilityActions={[{name: "longpress", label: "More options"}]}
                   onAccessibilityAction={(e) => {
                       if (e.nativeEvent.actionName === "longpress") setOptions({item, type: section});
                   }}
                   style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12,
                       opacity: pressed ? 0.7 : 1})}>
            <Illustration name={categoryForJourney(item.name)} uri={journeyPhoto(item)} width={56} height={56}
                          radius={15}/>
            <View style={{flex: 1, gap: 2}}>
                <Txt variant="bodyStrong" numberOfLines={1}>{item.name}</Txt>
                <Txt variant="caption" color={colors.ink2} numberOfLines={1}>
                    {Array.isArray(item.quests) ? `${item.quests.length} ${item.quests.length === 1 ? "quest" : "quests"}`
                        : "Journey"}
                </Txt>
            </View>
        </Pressable>
    ) : (
        <QuestRow title={item.name} meta={questMeta(item, journeyMap)} category={categoryForQuest(item, journeyMap)}
                  image={questPhoto(item)} onPress={() => openQuest(item)}
                  onLongPress={() => setOptions({item, type: section})}/>
    );

    const empty = EMPTY[section];
    const createAction = section.startsWith("Created") ? (
        <Button small inline icon="plus" title={isJourneys ? "Create a journey" : "Create a quest"}
                onPress={() => navigation.navigate(isJourneys ? "Create Journey" : "Create Quest")}/>
    ) : null;

    return (
        <View style={{flex: 1}}>
            {data === null ? <Loading/> : (
                <FlatList
                    data={items}
                    keyExtractor={(item, i) => `${section}-${item.id ?? i}`}
                    renderItem={renderItem}
                    ItemSeparatorComponent={Divider}
                    contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 32}}
                    ListHeaderComponent={items.length ? (
                        <View style={{flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 6}}>
                            <Txt variant="caption" color={colors.ink2} style={{flex: 1}}>
                                Press and hold for more options.
                            </Txt>
                            {createAction}
                        </View>
                    ) : null}
                    ListEmptyComponent={<EmptyState icon={empty.icon} title={empty.title} body={empty.body}
                                                    action={createAction}/>}
                />
            )}

            <Sheet visible={!!options} onClose={() => setOptions(null)} gap={6}>
                {options ? (
                    <>
                        <Txt variant="cardTitle" numberOfLines={2} style={{paddingBottom: 8}}>{options.item.name}</Txt>
                        <Divider/>
                        {actionsFor(options).map((a) => (
                            <Pressable key={a.title} onPress={a.run} accessibilityRole="button"
                                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 14,
                                           paddingVertical: 10, opacity: pressed ? 0.6 : 1})}>
                                <IconWell icon={a.icon} color={a.danger ? colors.danger : colors.ink2}
                                          bg={a.danger ? colors.dangerTint : colors.sunken}/>
                                <Txt variant="bodyStrong" color={a.danger ? colors.danger : colors.ink}>{a.title}</Txt>
                            </Pressable>
                        ))}
                        <Button variant="secondary" title="Cancel" style={{marginTop: 8}} onPress={() => setOptions(null)}/>
                    </>
                ) : null}
            </Sheet>

            <ChatSelectModal
                visible={!!shareQuest}
                setVisible={(v) => !v && setShareQuest(null)}
                title="Who would you like to share this quest with?"
                onPressChatRoom={async (chat) => {
                    const q = shareQuest;
                    setShareQuest(null);
                    if (q && await context.sendSharedSubmittedQuestMessage(chat.chat_id, q.id)) {
                        onToast?.("Shared with your buddy");
                    }
                }}
            />
        </View>
    );
};