import React, {useContext, useEffect, useState} from "react";
import {Pressable, Share, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Avatar, Button, Card, Checkbox, Divider, Icon, Loading, NavBar, QuestRow, Screen, Segmented, Sheet, Toggle, Txt,
    colors, initialsFor, tintFor,
} from "../../ui";
import {canFavourite, categoryForQuest, journeyByQuestId, questMeta, questPhoto} from "../../utils/questHelpers";

// Share quest (Figma: 12 More screens → Share quest). After finishing a quest: save it to favourites and/or
// tell buddies you finished it, or share your reflection. Finishing a whole journey shows a celebration first.

const ShareQuestScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const {quest, answer, journey} = route.params;
    const [chats, setChats] = useState(null);
    const [selected, setSelected] = useState([]);
    const [what, setWhat] = useState(0); // 0 = that you finished it, 1 = your reflection
    const [wasFavourite, setWasFavourite] = useState(false);
    const [favourite, setFavourite] = useState(false);
    // Whether this quest finished its journey. completeQuest already checked (and that check clears the
    // journey on the server), so it comes in from Quest complete rather than being asked again.
    const [journeyDone, setJourneyDone] = useState(route.params?.journeyCompleted === true);
    const [busy, setBusy] = useState(false);
    const hasAnswer = !!(answer && String(answer).trim());

    useEffect(() => {
        navigation.setOptions({gestureEnabled: false});
        context.getUserMeta();
        (async () => {
            const [all, playlist] = await Promise.all([context.getChats(), context.getPlaylistQuests()]);
            const list = (await Promise.all((Array.isArray(all) ? all : [])
                .filter((c) => c.members?.length > 1 && c.name !== context.username)
                .map(async (c) => {
                    const others = c.members.filter((m) => m.username && m.username !== context.username);
                    const group = c.members.length > 2;
                    if (!group && others[0]) {
                        // One-to-one chats show the buddy's name and photo, as in the chat list.
                        const u = await context.fetchUserByUsername?.(others[0].username);
                        const label = `${u?.firstname || ""} ${u?.lastname || ""}`.trim() || others[0].username;
                        return {chat: c, label, key: others[0].username, group, picture: u?.profile_picture,
                            initials: initialsFor(u?.firstname, u?.lastname, others[0].username)};
                    }
                    const label = c.name?.includes(context.username) || !c.name ? others.map((m) => m.username).join(", ") : c.name.trim();
                    return {chat: c, label, key: label, group, picture: c.profile_picture, initials: initialsFor("", "", label)};
                })))
                .sort((a, b) => a.label.localeCompare(b.label));
            setChats(list);
            const inPlaylist = !!playlist?.some?.((q) => q.id === quest.id);
            setWasFavourite(inPlaylist);
            setFavourite(inPlaylist);
        })();
    }, []);

    const send = (chatId) => {
        const success = what === 0 || !hasAnswer;
        if (quest.is_user_quest) {
            return success ? context.sendSubmittedQuestSuccessMessage(chatId, quest.id)
                : context.sendSubmittedQuestResponseMessage(chatId, quest.id, answer);
        }
        if (quest.is_ai_generated) {
            return success ? context.sendAIGeneratedUserQuestSuccessMessage(chatId, quest.id)
                : context.sendAIGeneratedUserQuestResponseMessage(chatId, quest.id, answer);
        }
        return success ? context.sendQuestSuccessMessage(chatId, quest.id)
            : context.sendQuestResponseMessage(chatId, quest.id, answer);
    };

    const done = async () => {
        setBusy(true);
        try {
            await Promise.all(selected.map((c) => send(c.chat_id)));
            if (favourite !== wasFavourite) {
                if (favourite) {
                    if (quest.is_user_quest) await context.addUserSubmittedQuest(quest.id);
                    else await context.addToPlaylist(quest.id);
                } else {
                    await context.removeFromPlaylist(quest.id, !!quest.is_user_quest);
                }
            }
        } finally {
            setBusy(false);
        }
        navigation.popToTop();
    };

    const toggle = (chat) => setSelected((s) => (s.some((c) => c.chat_id === chat.chat_id)
        ? s.filter((c) => c.chat_id !== chat.chat_id) : [...s, chat]));
    const journeyMap = journeyByQuestId(context.journeys);

    return (
        <Screen
            scroll
            header={<NavBar title="Share quest" backIcon="x" onBack={() => navigation.popToTop()}/>}
            footer={<Button title={selected.length ? `Share with ${selected.length} ${selected.length === 1 ? "chat" : "chats"}` : "Done"}
                            loading={busy} onPress={done}/>}
            contentStyle={{gap: 14}}
        >
            <Card style={{paddingHorizontal: 16}}>
                <QuestRow title={quest.name} meta={questMeta(quest, journeyMap)} category={categoryForQuest(quest, journeyMap, journey)}
                          image={questPhoto(quest)} right={null}/>
            </Card>

            {canFavourite(quest) ? <Card style={{paddingHorizontal: 16}}>
                <View style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12}}>
                    <View style={{width: 36, height: 36, borderRadius: 12, backgroundColor: colors.sunken,
                        alignItems: "center", justifyContent: "center"}}>
                        <Icon name="heart" size={18} color={favourite ? colors.danger : colors.ink2} weight={favourite ? "fill" : "regular"}/>
                    </View>
                    <Txt style={{flex: 1}}>Add to favourites</Txt>
                    <Toggle value={favourite} onValueChange={setFavourite} accessibilityLabel="Add to favourites"/>
                </View>
            </Card> : null}

            {hasAnswer ? (
                <View style={{gap: 8, marginTop: 4}}>
                    <Txt variant="captionStrong" color={colors.ink2} style={{marginLeft: 4}}>What to share</Txt>
                    <Segmented options={["That I finished it", "My reflection"]} value={what} onChange={setWhat}/>
                    {what === 1 ? <Txt variant="quote" color={colors.ink2} numberOfLines={3}>“{answer}”</Txt> : null}
                </View>
            ) : null}

            <Txt variant="captionStrong" color={colors.ink2} style={{marginTop: 4, marginLeft: 4}}>Send to</Txt>
            <Card style={{paddingHorizontal: 16}}>
                {chats === null ? <View style={{height: 80}}><Loading/></View> : chats.length ? chats.map((c, i) => {
                    const on = selected.some((s) => s.chat_id === c.chat.chat_id);
                    return (
                        <View key={c.chat.chat_id}>
                            {i ? <Divider/> : null}
                            <Pressable onPress={() => toggle(c.chat)} accessibilityRole="checkbox" accessibilityState={{checked: on}}
                                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                           paddingVertical: 11, opacity: pressed ? 0.7 : 1})}>
                                <Avatar uri={c.picture} size={40} category={tintFor(c.key)} initials={c.initials}/>
                                <Txt style={{flex: 1}} numberOfLines={1}>{c.label}</Txt>
                                <Checkbox checked={on}/>
                            </Pressable>
                        </View>
                    );
                }) : (
                    <Txt variant="small" color={colors.ink2} style={{paddingVertical: 14}}>
                        You don’t have any chats yet. Add a buddy to share quests with them.
                    </Txt>
                )}
            </Card>

            <Sheet visible={journeyDone} onClose={() => setJourneyDone(false)}>
                <View style={{alignItems: "center", gap: 10, paddingTop: 4}}>
                    <View style={{width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accentTint,
                        alignItems: "center", justifyContent: "center"}}>
                        <Icon name="trophy" size={30} color={colors.accent} weight="fill"/>
                    </View>
                    <Txt variant="title" align="center">You finished the journey</Txt>
                    <Txt color={colors.ink2} align="center">
                        {journey?.name ? `Every quest in ${journey.name} is done. ` : ""}Find your next journey in Explore.
                    </Txt>
                </View>
                <Button title="Share" icon="share-network" onPress={() => Share.share({
                    title: "Thrive", message: "I just completed a journey on Thrive! Check it out.",
                }).catch(() => {})}/>
                <Button variant="ghost" title="Not now" onPress={() => setJourneyDone(false)}/>
            </Sheet>
        </Screen>
    );
};

export default ShareQuestScreen;
