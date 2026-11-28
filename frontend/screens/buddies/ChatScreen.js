import React, {useCallback, useContext, useEffect, useRef, useState} from "react";
import {Pressable, ScrollView, StyleSheet, TextInput, View} from "react-native";
import {useFocusEffect, useIsFocused} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import ChatQuestCard from "../../components/ChatQuestCard";
import {Avatar, Icon, IconButton, Loading, Screen, Txt, colors, initialsFor, radius, tintFor, type} from "../../ui";

// Chat (Figma: 05 Buddies → Chat). One-to-one and group chats, with shared quests shown as cards.
// Messages refresh every 5 seconds, paused while you type (as before).

const POLL_MS = 5000;
const QUEST_TYPES = {"Share Quest": "quest", "Share Submitted Quest": "submitted_quest",
    "Share AI Generated Quest": "ai_generated_user_quest"};

const dayLabel = (d) => {
    const now = new Date();
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (d.toDateString() === now.toDateString()) return "Today";
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-US", {weekday: "short", month: "short", day: "numeric"});
};
const timeLabel = (d) => d.toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"}).toLowerCase();

const ChatScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const {chat_id: chatId} = route.params;
    const [messages, setMessages] = useState(null);
    const [text, setText] = useState("");
    const [members, setMembers] = useState(route.params?.chat_members || []);
    const [admins, setAdmins] = useState(route.params?.chat_admins || []);
    const [other, setOther] = useState(null);
    const scrollRef = useRef(null);
    const pictures = useRef({});
    const added = useRef(new Set());
    const typing = useRef(false);
    const isFocused = useIsFocused();
    const [access, setAccess] = useState(null);
    const [retry, setRetry] = useState(0);
    // Key the gate to the session and tap so previously rendered messages stay hidden on a new tap.
    const accessKey = JSON.stringify([chatId, context.token, route.params?.notificationIdentifier, retry]);

    useEffect(() => {
        if (route.params?.chat_members) setMembers(route.params.chat_members);
        if (route.params?.chat_admins) setAdmins(route.params.chat_admins);
    }, [route.params?.chat_members, route.params?.chat_admins]);

    const isGroup = members.length > 2;
    const otherName = members.find((m) => m.username !== context.username)?.username
        || (route.params?.name && !route.params.name.includes(",") ? route.params.name : null);

    useEffect(() => {
        if (!isGroup && otherName) context.fetchUserByUsername(otherName).then((u) => u && setOther(u));
    }, [isGroup, otherName]);

    const pictureFor = async (username) => {
        if (!(username in pictures.current)) {
            const u = await context.fetchUserByUsername(username);
            pictures.current[username] = u?.profile_picture || null;
        }
        return pictures.current[username];
    };

    const load = useCallback(async (isActive) => {
        const raw = await context.getAllChatMessages(chatId);
        if (!isActive()) return;
        if (!Array.isArray(raw)) throw new Error("Could not load messages");
        const list = [];
        for (const m of raw) {
            if (!isActive()) return;
            const mine = m.sender?.username === context.username;
            const field = QUEST_TYPES[m.message_type];
            const rawQuest = field ? m[field] : null;
            const quest = rawQuest ? {...rawQuest,
                ...(field === "submitted_quest" ? {is_user_quest: true} : {}),
                ...(field === "ai_generated_user_quest" ? {is_ai_generated: true} : {})} : null;
            // Quests shared from someone's own library are added to yours under Shared.
            if (!mine && m.share_purpose !== "share"
                && field === "submitted_quest" && quest && !added.current.has(quest.id)) {
                added.current.add(quest.id);
                context.addSharedQuest(quest.id);
            }
            list.push({
                id: m.m_id ?? m.id ?? `${m.time_sent}-${list.length}`,
                text: m.content,
                at: new Date(m.time_sent),
                mine,
                system: (m.message_type || "").toLowerCase() === "system",
                quest,
                sharePurpose: m.share_purpose || "",
                response: m.reflection || "",
                sender: m.sender?.username,
                senderName: `${m.sender?.usermeta?.firstname || ""} ${m.sender?.usermeta?.lastname || ""}`.trim() || m.sender?.username,
                picture: mine ? null : await pictureFor(m.sender?.username),
            });
        }
        list.sort((a, b) => a.at - b.at);
        // Avatar requests also await the network; ignore their results after blur.
        if (!isActive()) return;
        setMessages(list);
        context.updateChatLastAccessTime(chatId);
    }, [chatId, context.token, route.params?.notificationIdentifier]);

    useFocusEffect(useCallback(() => {
        let active = true;
        let failed = false;
        let accessConfirmed = !route.params?.fromNotification;
        let timer;
        const isActive = () => active && navigation.isFocused();
        // Chat can live in any tab stack; keep the notice on the nested Buddies route.
        const returnToChatList = () => navigation.navigate("Tabs", {screen: "BuddiesTab", params: {
            screen: "Buddies", params: {chatAccessNotice: "This chat is no longer available."},
        }});
        const fail = (error) => {
            if (!isActive()) return;
            // Explicit access denial/deletion closes either entry point; network errors do not.
            if (error?.status === 403 || error?.status === 404) {
                active = false;
                clearInterval(timer);
                setMessages(null);
                setText("");
                setAccess({key: accessKey, status: "denied"});
                // Chat is shared by several tab stacks, so target the chat list through the root.
                returnToChatList();
                return;
            }
            // After access confirmation, keep the conversation usable and retry on the next poll.
            if (accessConfirmed) return;
            failed = true;
            setMessages(null);
            setAccess({key: accessKey, status: "error"});
            clearInterval(timer);
        };
        const open = async () => {
            // Normal entries clear any earlier gate; notification entries recheck on refocus/session changes.
            if (!route.params?.fromNotification) setAccess(null);
            if (route.params?.fromNotification) {
                // A saved notification may outlive membership. Recheck before reading cached or new content.
                setAccess({key: accessKey, status: "loading"});
                setMessages(null);
                const chats = await context.getChats();
                if (!isActive()) return;
                if (!Array.isArray(chats)) throw new Error("Could not confirm chat access");
                const chat = chats.find((c) => c.chat_id === chatId);
                if (!chat) {
                    returnToChatList();
                    return;
                }
                navigation.setParams({name: chat.name, title: chat.name,
                    chat_members: chat.members, chat_admins: chat.admins || [],
                    profile_picture: chat.profile_picture || null});
                accessConfirmed = true;
                setAccess({key: accessKey, status: "ready"});
            }
            if (!isActive()) return;
            await load(isActive).catch(fail);
            if (!isActive() || failed) return;
            timer = setInterval(() => {
                if (!typing.current) load(isActive).catch(fail);
            }, POLL_MS);
        };
        open().catch(fail);
        // Stack screens stay mounted on blur. Invalidate requests as well as stopping polling.
        return () => { active = false; clearInterval(timer); };
    }, [load, accessKey, route.params?.fromNotification]));

    useEffect(() => {
        if (route.params?.chatCleared) setMessages([]);
    }, [route.params?.chatCleared]);

    const send = () => {
        const content = text.trim();
        if (!content) return;
        setText("");
        typing.current = false;
        setMessages((list) => [...(list || []), {id: `local-${Date.now()}`, text: content, at: new Date(), mine: true}]);
        context.sendMessage(chatId, content);
        context.updateChatLastAccessTime(chatId);
    };

    const title = isGroup ? (route.params?.title || route.params?.name || "Group")
        : other ? (`${other.firstname || ""} ${other.lastname || ""}`.trim() || otherName) : (route.params?.title || otherName || "Chat");
    const subtitle = isGroup ? `${members.length} members` : otherName ? `@${otherName}` : "";

    const openDetails = () => {
        if (isGroup) {
            navigation.navigate("Group Settings", {
                chat_id: chatId, chat_members: members, chat_admins: admins,
                current_user_is_admin: admins.includes(context.username), profile_picture: route.params?.profile_picture,
                name: title,
            });
        } else if (otherName) {
            navigation.navigate("Profile", {username: otherName});
        }
    };

    // Render neither old messages nor a send control while access is pending, failed, or unfocused.
    if (access?.status === "denied" || (route.params?.fromNotification &&
        (!isFocused || access?.key !== accessKey || access.status !== "ready"))) {
        return <Screen header={<IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => navigation.goBack()}/>}>
            {access?.key === accessKey && access.status === "error" ? <View>
                <Txt>Unable to confirm access to this chat. Please try again.</Txt>
                <Pressable accessibilityRole="button" accessibilityLabel="Retry" onPress={() => setRetry((n) => n + 1)}>
                    <Txt>Retry</Txt>
                </Pressable>
            </View> : <Loading/>}
        </Screen>;
    }

    let lastDay = null;
    return (
        <Screen
            keyboard
            padded={false}
            header={(
                <View style={styles.bar}>
                    <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => navigation.goBack()}/>
                    <Pressable style={{flex: 1, flexDirection: "row", alignItems: "center", gap: 12}} onPress={openDetails}
                               accessibilityRole="button" accessibilityLabel={isGroup ? "Group settings" : `${title}’s profile`}>
                        <Avatar uri={isGroup ? route.params?.profile_picture : other?.profile_picture} size={40}
                                category={tintFor(isGroup ? title : otherName || title)}
                                initials={isGroup ? initialsFor("", "", title) : initialsFor(other?.firstname, other?.lastname, title)}/>
                        <View style={{flex: 1}}>
                            <Txt variant="bodyStrong" numberOfLines={1}>{title}</Txt>
                            {subtitle ? <Txt variant="caption" color={colors.ink2} numberOfLines={1}>{subtitle}</Txt> : null}
                        </View>
                    </Pressable>
                    {isGroup ? <IconButton icon="dots-three" accessibilityLabel="Group settings" onPress={openDetails}/>
                        : <View style={{width: 42}}/>}
                </View>
            )}
            footer={(
                <View style={styles.composer}>
                    <TextInput
                        value={text}
                        onChangeText={(v) => {
                            setText(v);
                            typing.current = v !== "";
                        }}
                        placeholder="Message"
                        placeholderTextColor={colors.muted}
                        selectionColor={colors.accent}
                        style={[type.body, styles.input]}
                        returnKeyType="send"
                        onSubmitEditing={send}
                        blurOnSubmit={false}
                        accessibilityLabel="Message"
                    />
                    <Pressable onPress={send} disabled={!text.trim()} accessibilityRole="button" accessibilityLabel="Send"
                               style={({pressed}) => [styles.send, {opacity: !text.trim() ? 0.45 : pressed ? 0.8 : 1}]}>
                        <Icon name="paper-plane-tilt" size={20} color={colors.onInk}/>
                    </Pressable>
                </View>
            )}
        >
            {messages === null ? <Loading/> : (
                <ScrollView ref={scrollRef} style={{flex: 1}} contentContainerStyle={styles.thread}
                            keyboardShouldPersistTaps="handled"
                            onContentSizeChange={() => scrollRef.current?.scrollToEnd({animated: false})}>
                    {messages.length === 0 ? (
                        <Txt variant="small" color={colors.ink2} align="center" style={{marginTop: 24}}>
                            Say hi to start the conversation.
                        </Txt>
                    ) : null}
                    {messages.map((m, i) => {
                        const day = dayLabel(m.at);
                        const showDay = day !== lastDay;
                        lastDay = day;
                        const prev = messages[i - 1];
                        const showName = isGroup && !m.mine && !m.system && (!prev || prev.sender !== m.sender || prev.system);
                        return (
                            <View key={m.id} style={{gap: 6}}>
                                {showDay ? <Txt variant="caption" color={colors.ink2} align="center"
                                                style={{marginVertical: 6}}>{day}</Txt> : null}
                                {m.system ? (
                                    <Txt variant="caption" color={colors.ink2} align="center" style={{marginHorizontal: 24}}>
                                        {m.text}
                                    </Txt>
                                ) : (
                                    <View style={{alignItems: m.mine ? "flex-end" : "flex-start", gap: 6}}>
                                        {showName ? <Txt variant="caption" color={colors.ink2} style={{marginLeft: 4}}>
                                            {m.senderName}</Txt> : null}
                                        {m.text ? (
                                            <View style={[styles.bubble, m.mine ? styles.sent : styles.received]}>
                                                <Txt color={m.mine ? colors.onInk : colors.ink}>{m.text}</Txt>
                                                <Txt variant="micro" color={m.mine ? colors.onInk : colors.muted}
                                                     style={{alignSelf: "flex-end", marginTop: 4, opacity: m.mine ? 0.7 : 1}}>
                                                    {timeLabel(m.at)}
                                                </Txt>
                                            </View>
                                        ) : null}
                                        {m.response && m.sharePurpose !== "share" ? (
                                            <View style={styles.response}>
                                                <Txt variant="captionStrong" color={colors.ink2}>Response</Txt>
                                                <Txt variant="quote">“{m.response}”</Txt>
                                            </View>
                                        ) : null}
                                        {m.quest ? <ChatQuestCard item={m.quest}/> : null}
                                        {m.response && m.sharePurpose === "share" ? (
                                            <View style={styles.response}>
                                                <Txt variant="quote">“{m.response}”</Txt>
                                            </View>
                                        ) : null}
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </ScrollView>
            )}
        </Screen>
    );
};

const styles = StyleSheet.create({
    bar: {height: 64, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20},
    thread: {paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16, gap: 10},
    bubble: {maxWidth: "80%", paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.card},
    received: {backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line},
    sent: {backgroundColor: colors.ink},
    response: {maxWidth: "80%", padding: 12, gap: 4, borderRadius: radius.card,
        backgroundColor: colors.accentTint},
    composer: {flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: -24, marginTop: -12,
        paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line},
    input: {flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 17, paddingVertical: 0,
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong, color: colors.ink},
    send: {width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: "center",
        justifyContent: "center"},
});

export default ChatScreen;
