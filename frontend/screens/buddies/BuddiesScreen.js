import React, {useCallback, useContext, useEffect, useState} from "react";
import {FlatList, Pressable, RefreshControl, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Avatar, Button, Card, Chip, Divider, EmptyState, Icon, IconButton, Loading, Screen, Segmented, TitleRow, Txt, colors,
    initialsFor, tintFor,
} from "../../ui";
import {relativeDay} from "../../utils/questHelpers";

const daysUntilNextMonth = () => {
    const now = new Date();
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return Math.max(1, Math.ceil((next - now) / 86400000));
};

/** Buddies tab (Figma: 05 Buddies): chats and the leaderboard in one place. */
const BuddiesScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [tab, setTab] = useState(0);
    const [chats, setChats] = useState(null);
    const [requests, setRequests] = useState([]);
    const [refreshing, setRefreshing] = useState(false);
    const [scope, setScope] = useState("everyone");
    const [board, setBoard] = useState(null);

    const loadChats = useCallback(async () => {
        try {
            const [list, metadata, reqs] = await Promise.all([
                context.getChats(), context.getAllChatMetadata(), context.fetchBuddyRequest(),
            ]);
            setRequests(Array.isArray(reqs) ? reqs : []);
            const valid = [];
            for (const chat of Array.isArray(list) ? list : []) {
                if (!chat.members || chat.members.length === 1) continue;
                const meta = (metadata || {})[chat.chat_id] || {};
                let name = chat.name || "";
                if (name.includes(context.username)) {
                    name = name.split(", ").filter((m) => m !== context.username).join(", ");
                }
                const handle = name;
                let picture = chat.profile_picture || null;
                let initials = initialsFor("", "", name);
                if (chat.members.length === 2) {
                    const buddy = await context.fetchUserByUsername(name);
                    if (buddy) {
                        picture = buddy.profile_picture || null;
                        name = `${buddy.firstname || ""} ${buddy.lastname || ""}`.trim() || name;
                        initials = initialsFor(buddy.firstname, buddy.lastname, name);
                    }
                }
                valid.push({
                    ...chat, admins: chat.admins || [], displayName: name, picture, initials,
                    rawName: chat.name, handle, isGroup: chat.members.length > 2,
                    time: meta.latest_message_time && meta.latest_message_time !== -1
                        ? new Date(meta.latest_message_time).getTime() : 0,
                    unread: meta.num_unread_messages || 0,
                });
            }
            valid.sort((a, b) => b.time - a.time);
            setChats(valid);
        } catch (e) {
            console.log("Buddies failed to load chats", e);
            setChats([]);
        } finally {
            setRefreshing(false);
        }
    }, [context.username]);

    const loadBoard = useCallback(async () => {
        setBoard(null);
        try {
            let users;
            if (scope === "everyone") {
                users = await context.fetchAllUsers();
            } else {
                await context.getUserMeta();
                const friends = await context.fetchBuddy();
                const me = context.userInfo;
                users = [{
                    username: context.username, firstname: me.firstname, lastname: me.lastname,
                    profile_picture: me.profile_picture, monthly_xp: me.monthlyXP || 0,
                }, ...(Array.isArray(friends) ? friends : [])];
            }
            const sorted = (Array.isArray(users) ? users : [])
                .sort((a, b) => (b.monthly_xp || 0) - (a.monthly_xp || 0))
                .slice(0, 50);
            setBoard(sorted);
        } catch (e) {
            console.log("Leaderboard failed", e);
            setBoard([]);
        }
    }, [scope]);

    useFocusEffect(useCallback(() => {
        loadChats();
    }, [loadChats]));

    useEffect(() => {
        if (tab === 1) loadBoard();
    }, [tab, scope]);

    const openChat = (chat) => navigation.navigate("Chat", {
        chat_id: chat.chat_id, name: chat.rawName, title: chat.displayName, chat_members: chat.members,
        chat_admins: chat.admins, profile_picture: chat.picture,
    });

    const header = (
        <View style={{paddingHorizontal: 24, paddingTop: 8}}>
            <TitleRow title="Buddies" right={(
                <View style={{flexDirection: "row", gap: 10}}>
                    <IconButton icon="pencil-simple" accessibilityLabel="New chat"
                                onPress={() => navigation.navigate("NewChat")}/>
                    <IconButton icon="user-plus" accessibilityLabel="Add buddies"
                                badge={requests.length || null} onPress={() => navigation.navigate("AddBuddy")}/>
                </View>
            )}/>
            <Segmented options={["Chats", "Leaderboard"]} value={tab} onChange={setTab}/>
        </View>
    );

    const chatList = chats === null ? <Loading/> : (
        <FlatList
            data={chats}
            keyExtractor={(c) => String(c.chat_id)}
            contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 24}}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
                setRefreshing(true);
                loadChats();
            }}/>}
            ItemSeparatorComponent={Divider}
            ListHeaderComponent={(
                <View style={{paddingTop: 10}}>
                    <ChatRow
                        avatar={(
                            <View style={{width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink,
                                alignItems: "center", justifyContent: "center"}}>
                                <Icon name="sparkle" size={22} color={colors.onInk} weight="fill"/>
                            </View>
                        )}
                        title="Thrive guide"
                        subtitle="Ask anything about the app"
                        onPress={() => navigation.navigate("AI Chatbot")}
                    />
                    {requests.length ? (
                        <Pressable onPress={() => navigation.navigate("SeeBuddyRequest")}
                                   style={{flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
                                       borderRadius: 16, backgroundColor: colors.sunken, marginTop: 6, marginBottom: 6}}>
                            <Icon name="user-plus" size={18} color={colors.ink2}/>
                            <Txt variant="smallStrong" style={{flex: 1}}>
                                {requests.length} buddy {requests.length === 1 ? "request" : "requests"}
                            </Txt>
                            <Txt variant="small" color={colors.ink2}>Review</Txt>
                            <Icon name="caret-right" size={16} color={colors.muted}/>
                        </Pressable>
                    ) : <Divider/>}
                </View>
            )}
            renderItem={({item}) => (
                <ChatRow
                    avatar={<Avatar uri={item.picture} initials={item.initials} size={48}
                                    category={tintFor(item.isGroup ? item.displayName : item.handle || item.displayName)}/>}
                    title={item.displayName}
                    subtitle={item.unread
                        ? `${item.unread} new ${item.unread === 1 ? "message" : "messages"}`
                        : item.isGroup ? `${item.members.length} members` : `@${item.handle}`}
                    time={item.time ? relativeDay(item.time) : ""}
                    unread={item.unread}
                    onPress={() => openChat(item)}
                />
            )}
            ListEmptyComponent={(
                <EmptyState icon="users" title="Thrive is better with a buddy"
                            body="Add a friend to chat, share quests and keep each other going."
                            action={<Button inline small title="Add buddies" icon="user-plus"
                                            onPress={() => navigation.navigate("AddBuddy")}/>}/>
            )}
        />
    );

    const me = context.username;
    const podium = (board || []).slice(0, 3);
    const leaderboard = board === null ? <Loading/> : (
        <FlatList
            data={(board || []).slice(3)}
            keyExtractor={(u, i) => u.username || String(i)}
            contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 24, gap: 2}}
            ListHeaderComponent={(
                <View style={{gap: 14, paddingTop: 14, paddingBottom: 10}}>
                    <View style={{flexDirection: "row", alignItems: "center", gap: 8}}>
                        <Chip small label="Everyone" selected={scope === "everyone"} onPress={() => setScope("everyone")}
                              accessibilityRole="radio"/>
                        <Chip small label="Buddies" selected={scope === "buddies"} onPress={() => setScope("buddies")}
                              accessibilityRole="radio"/>
                        <View style={{flex: 1}}/>
                        <Icon name="clock" size={14} color={colors.ink2}/>
                        <Txt variant="caption" color={colors.ink2}>Resets in {daysUntilNextMonth()} days</Txt>
                    </View>
                    {podium.length ? (
                        <Card padded style={{flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 12}}>
                            {[podium[1], podium[0], podium[2]].map((u, i) => u ? (
                                <View key={u.username} style={{flex: 1, alignItems: "center", gap: 6,
                                    paddingTop: i === 1 ? 0 : 18}}>
                                    {i === 1 ? <Icon name="crown" size={22} color={colors.gold} weight="fill"/>
                                        : <Txt variant="captionStrong" color={colors.ink2}>{i === 0 ? 2 : 3}</Txt>}
                                    <Avatar uri={u.profile_picture} size={i === 1 ? 64 : 52}
                                            initials={initialsFor(u.firstname, u.lastname, u.username)}
                                            category={u.username === me ? "accent" : tintFor(u.username)}/>
                                    <Txt variant="smallStrong" numberOfLines={1}>
                                        {u.username === me ? "You" : u.firstname || u.username}
                                    </Txt>
                                    <Txt variant="caption" color={colors.ink2}>{(u.monthly_xp || 0).toLocaleString()} XP</Txt>
                                </View>
                            ) : <View key={i} style={{flex: 1}}/>)}
                        </Card>
                    ) : (
                        <EmptyState icon="trophy" title="No one on the board yet"
                                    body="Finish a quest this month to get on it."/>
                    )}
                </View>
            )}
            renderItem={({item, index}) => {
                const isMe = item.username === me;
                return (
                    <Pressable onPress={() => navigation.navigate("Profile", {username: item.username})}
                               style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10,
                                   paddingHorizontal: 12, borderRadius: 14,
                                   backgroundColor: isMe ? colors.accentTint : "transparent"}}>
                        <Txt variant="smallStrong" color={colors.ink2} style={{width: 22}}>{index + 4}</Txt>
                        <Avatar uri={item.profile_picture} size={36} initials={initialsFor(item.firstname, item.lastname,
                            item.username)} category={isMe ? "accent" : tintFor(item.username)}/>
                        <Txt variant={isMe ? "bodyStrong" : "body"} style={{flex: 1}} numberOfLines={1}>
                            {isMe ? "You" : `${item.firstname || ""} ${item.lastname || ""}`.trim() || item.username}
                        </Txt>
                        <Txt variant="smallStrong" color={isMe ? colors.accent : colors.ink}>
                            {(item.monthly_xp || 0).toLocaleString()} XP
                        </Txt>
                    </Pressable>
                );
            }}
        />
    );

    return (
        <Screen tab padded={false} header={header} contentStyle={{paddingTop: 0}}>
            {tab === 0 ? chatList : leaderboard}
        </Screen>
    );
};

const ChatRow = ({avatar, title, subtitle, time, unread, onPress}) => (
    <Pressable onPress={onPress} style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 14,
        paddingVertical: 11, opacity: pressed ? 0.7 : 1})}>
        {avatar}
        <View style={{flex: 1, gap: 2}}>
            <View style={{flexDirection: "row", alignItems: "center"}}>
                <Txt variant="bodyStrong" style={{flex: 1}} numberOfLines={1}>{title}</Txt>
                {time ? <Txt variant="caption" color={unread ? colors.accent : colors.muted}>{time}</Txt> : null}
            </View>
            <View style={{flexDirection: "row", alignItems: "center", gap: 8}}>
                <Txt variant="small" color={colors.ink2} style={{flex: 1}} numberOfLines={1}>{subtitle}</Txt>
                {unread ? (
                    <View style={{minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent,
                        alignItems: "center", justifyContent: "center", paddingHorizontal: 6}}>
                        <Txt variant="micro" color={colors.onInk}>{unread}</Txt>
                    </View>
                ) : null}
            </View>
        </View>
    </Pressable>
);

export default BuddiesScreen;
