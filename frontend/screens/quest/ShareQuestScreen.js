import React, {useCallback, useContext, useEffect, useRef, useState} from "react";
import {Alert, Pressable, Share, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import ExpandableText from "../../components/ExpandableText";
import {
    Avatar, Button, Card, Checkbox, Divider, Field, Icon, Loading, NavBar, QuestRow, Screen, Sheet, Txt,
    colors, initialsFor, tintFor,
} from "../../ui";
import {categoryForQuest, journeyByQuestId, questMeta, questPhoto} from "../../utils/questHelpers";

const MESSAGE_LIMIT = 500;
const INVITE_MESSAGE = "I thought you might enjoy this quest. Want to give it a try?";
const SHARE_MESSAGE = "I just finished this quest!";

const ShareQuestScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const {quest, answer, journey} = route.params;
    const {username, journeys, fetchUserByUsername, getChats, getUserMeta, sendQuestShareMessage} = context;
    const purpose = route.params?.purpose === "invite" ? "invite" : "share";
    const [chats, setChats] = useState(null);
    const [chatLoadError, setChatLoadError] = useState(null);
    const [selected, setSelected] = useState([]);
    const [message, setMessage] = useState(purpose === "invite" ? INVITE_MESSAGE : SHARE_MESSAGE);
    const [includeResponse, setIncludeResponse] = useState(false);
    const [journeyDone, setJourneyDone] = useState(route.params?.journeyCompleted === true);
    const [busy, setBusy] = useState(false);
    const sending = useRef(false);
    const hasAnswer = !!(answer && String(answer).trim());
    const title = purpose === "invite" ? "Invite a Buddy" : "Share with a Buddy";

    // Prefer profile names for one-to-one chats, with usernames as a fallback if profiles are unavailable.
    const formatChats = useCallback(async (rows) => Promise.all((Array.isArray(rows) ? rows : [])
        .filter((chat) => chat.members?.length > 1 && chat.name !== username).map(async (chat) => {
        const others = (chat.members || []).filter((member) => member.username && member.username !== username);
        if ((chat.members || []).length <= 2 && others[0]) {
            let user = null;
            try {
                user = await fetchUserByUsername?.(others[0].username);
            } catch {
                // Keep the chat selectable when optional buddy profile details are unavailable.
            }
            const label = `${user?.firstname || ""} ${user?.lastname || ""}`.trim() || others[0].username;
            return {chat, label, key: others[0].username, picture: user?.profile_picture,
                initials: initialsFor(user?.firstname, user?.lastname, others[0].username)};
        }
        const label = chat.name?.includes(username) || !chat.name
            ? others.map((member) => member.username).join(", ") : chat.name.trim();
        return {chat, label, key: label, picture: chat.profile_picture, initials: initialsFor("", "", label)};
    })), [fetchUserByUsername, username]);

    const loadInitialChats = useCallback(async () => {
        setChats(null);
        setChatLoadError(null);
        try {
            const rows = await getChats();
            if (!Array.isArray(rows)) {
                throw rows instanceof Error ? rows : new Error("The server returned an invalid chat list.");
            }
            const formatted = await formatChats(rows);
            setChats(formatted.sort((a, b) => a.label.localeCompare(b.label)));
        } catch (error) {
            setChats([]);
            setChatLoadError(error?.message || "Please check your connection and try again.");
        }
    }, [formatChats, getChats]);

    useEffect(() => {
        // Invite just goes back, so swipe-back is fine; after finishing a quest, X pops to the top instead.
        navigation.setOptions({gestureEnabled: purpose === "invite"});
        getUserMeta();
        loadInitialChats();
    }, [getUserMeta, loadInitialChats, navigation, purpose]);

    // Quest objects come from several APIs, so identify their source from either explicit flags or legacy fields.
    const isUserQuest = quest.is_user_quest === true || quest.is_user_quest === "True"
        || (quest.email !== undefined && quest.is_ai_generated !== true && quest.is_ai_generated !== "True");
    const isAIQuest = quest.is_ai_generated === true || quest.is_ai_generated === "True";
    const source = isAIQuest ? "ai_generated" : isUserQuest ? "submitted" : "built_in";

    const done = async () => {
        // Prevent duplicate requests while sending and ignore taps until there is a valid recipient and message.
        if (isAIQuest) {
            Alert.alert("AI quests are personal", "AI quests can’t be shared.");
            return;
        }
        if (sending.current || !selected.length || !message.trim()) return;
        sending.current = true;
        setBusy(true);
        try {
            const response = purpose === "share" && includeResponse && hasAnswer ? String(answer).trim() : "";
            const failed = [];
            const errors = [];
            // Send individually so a retry can target only chats that did not receive the message.
            for (const chat of selected) {
                const result = await sendQuestShareMessage(chat.chat_id, quest.id, source, message.trim(), purpose,
                    response);
                if (result === true || result?.ok) continue;
                failed.push(chat);
                if (result?.error) errors.push(result.error);
            }
            if (failed.length) {
                // Keep successful recipients out of the retry selection to prevent duplicate shares.
                setSelected(failed);
                Alert.alert("Some messages could not be sent",
                    errors[0] || "Your selected chats are kept so you can try again.");
                return;
            }
            if (purpose === "invite") navigation.goBack();
            else navigation.popToTop();
        } catch {
            Alert.alert("Messages could not be sent", "Please check your connection and try again.");
        } finally {
            sending.current = false;
            setBusy(false);
        }
    };

    const toggle = (chat) => setSelected((s) => (s.some((c) => c.chat_id === chat.chat_id)
        ? s.filter((c) => c.chat_id !== chat.chat_id) : [...s, chat]));
    const journeyMap = journeyByQuestId(journeys);
    const buttonTitle = busy ? "Sending…" : selected.length
        ? `${purpose === "invite" ? "Send to" : "Share with"} ${selected.length} ${selected.length === 1 ? "chat" : "chats"}`
        : "Choose recipients";

    if (isAIQuest) {
        return (
            <Screen header={<NavBar title={title} backIcon="x" onBack={() => navigation.goBack()}/>}
                    contentStyle={{gap: 14}}>
                <Card padded>
                    <Txt color={colors.ink2} align="center">AI quests are personal and can’t be shared.</Txt>
                </Card>
                <Button title="Back" variant="secondary" onPress={() => navigation.goBack()}/>
            </Screen>
        );
    }

    return (
        <Screen
            keyboard
            scroll
            header={<NavBar title={title} backIcon="x" onBack={() => purpose === "invite"
                ? navigation.goBack() : navigation.popToTop()}/>}
            footer={<Button title={buttonTitle} disabled={busy || !selected.length || !message.trim()} onPress={done}/>}
            contentStyle={{gap: 14}}
        >
            <Card style={{paddingHorizontal: 16}}>
                <QuestRow title={quest.name} meta={questMeta(quest, journeyMap)} category={categoryForQuest(quest, journeyMap, journey)}
                          image={questPhoto(quest)} right={null}/>
            </Card>

            <Field label="Message" value={message} onChangeText={(value) => setMessage(value.slice(0, MESSAGE_LIMIT))}
                   multiline fixedHeight={200} maxLength={MESSAGE_LIMIT} accessibilityLabel="Message"/>
            <Txt variant="caption" color={colors.muted} align="right">{message.length} / {MESSAGE_LIMIT}</Txt>
            {purpose === "share" && hasAnswer ? (
                <View style={{gap: 8}}>
                    <Pressable onPress={() => setIncludeResponse((value) => !value)} accessibilityRole="checkbox"
                               accessibilityState={{checked: includeResponse}}
                               style={{flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4}}>
                        <Checkbox checked={includeResponse}/>
                        <Txt>Share my response with all selected chats</Txt>
                    </Pressable>
                    {includeResponse ? <Card padded style={{gap: 5}}>
                        <Txt variant="captionStrong" color={colors.ink2}>Response</Txt>
                        <ExpandableText maxLines={2} moreLabel="Show more" color={colors.ink2} variant="quote">
                            “{String(answer).trim()}”
                        </ExpandableText>
                    </Card> : null}
                </View>
            ) : null}

            <Txt variant="captionStrong" color={colors.ink2} style={{marginTop: 4, marginLeft: 4}}>Send to</Txt>
            <Card style={{paddingHorizontal: 16}}>
                {chats === null ? <View style={{height: 80}}><Loading/></View> : chatLoadError ? (
                    <View style={{paddingVertical: 14, gap: 8}}>
                        <Txt variant="small" color={colors.ink2}>Your chats couldn’t be loaded. {chatLoadError}</Txt>
                        <Button variant="ghost" title="Try again" onPress={loadInitialChats}/>
                    </View>
                ) : chats.length ? <>
                    {chats.map((c, i) => {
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
                    })}
                </> : (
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
