import React, {useCallback, useContext, useEffect, useRef, useState} from "react";
import {Animated, FlatList, Pressable, RefreshControl, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Avatar, Button, Card, Chip, Divider, EmptyState, Icon, IconButton, Loading, Screen, Segmented, TitleRow, Txt, colors,
    initialsFor, tintFor, usePop, Toast,
} from "../../ui";
import {RankUpProvider, RankUpRow, useFocusGuard, useRankUp} from "../../components/animations/RankUp";
import RankUpCelebration from "../../components/animations/RankUpCelebration";

const VISIBLE_COUNT = 50;
const PODIUM = 3; // 1st to 3rd sit on the podium above the list
import {relativeDay} from "../../utils/questHelpers";

const daysUntilNextMonth = () => {
    const now = new Date();
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    return Math.max(1, Math.ceil((next - now) / 86400000));
};

/** Buddies tab (Figma: 05 Buddies): chats and the leaderboard in one place. */
const BuddiesScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const [tab, setTab] = useState(0);
    const [chats, setChats] = useState(null);
    const [loadedRequests, setRequests] = useState([]);
    const [chatAccessNotice, setChatAccessNotice] = useState("");
    // Consume the fallback explanation once so later visits do not replay an old notice.
    useFocusEffect(useCallback(() => {
        const notice = route?.params?.chatAccessNotice;
        if (!notice) return;
        setChatAccessNotice(notice);
        navigation.setParams({chatAccessNotice: undefined});
    }, [navigation, route?.params?.chatAccessNotice]));
    // The app keeps the live list of requests up to date (Networking.js checks every few seconds), so use it,
    // even when it's empty; the list loaded with the chats is only a fallback.
    const requests = Array.isArray(context.buddy_requests) ? context.buddy_requests : loadedRequests;
    const [refreshing, setRefreshing] = useState(false);
    const [scope, setScope] = useState("everyone");
    const [board, setBoard] = useState(null);
    const [boardRefreshing, setBoardRefreshing] = useState(false);
    // Each board remembers its own last ranking, so switching boards never looks like a climb.
    const everyoneRankUp = useRankUp(context.username, {visibleCount: VISIBLE_COUNT, board: "global", indexOffset: PODIUM});
    const buddiesRankUp = useRankUp(context.username, {visibleCount: VISIBLE_COUNT, board: "friends", indexOffset: PODIUM});
    const rankUpState = scope === "everyone" ? everyoneRankUp : buddiesRankUp;
    const focusGuard = useFocusGuard();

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

    // Opening the board (or pulling to refresh) can play the rank-up celebration when you've climbed.
    const loadBoard = async ({animate = false, keep = false} = {}) => {
        // Stops counting once the user leaves or a newer request starts.
        const isActive = focusGuard.begin();
        const rankUp = rankUpState;
        if (!keep) setBoard(null);
        try {
            let users;
            if (scope === "everyone") {
                const everyone = await context.fetchAllUsers();
                // People whose profile is private to you come back without XP, so they're left off the board (#123)
                users = Array.isArray(everyone) ? everyone.filter((u) => u.monthly_xp !== null) : everyone;
            } else {
                // Use what getUserMeta returns: context.userInfo can be one refresh behind.
                const meta = await context.getUserMeta();
                const friends = await context.fetchBuddy();
                const me = context.userInfo || {};
                users = [{
                    username: context.username, firstname: me.firstname, lastname: me.lastname,
                    profile_picture: me.profile_picture, monthly_xp: meta?.monthly_xp ?? me.monthlyXP ?? 0,
                }, ...(Array.isArray(friends) ? friends : [])];
            }
            const sorted = (Array.isArray(users) ? users : [])
                .sort((a, b) => (b.monthly_xp || 0) - (a.monthly_xp || 0));
            // Compare the full ranking, so moving into the top 50 still counts.
            await rankUp.recordRanking(sorted, "current", {animate, isActive});
            if (!isActive()) return; // outdated: the user left, or a newer request started
            setBoard(sorted.slice(0, VISIBLE_COUNT));
        } catch (e) {
            console.log("Leaderboard failed", e);
            if (isActive()) setBoard([]);
        }
    };
    const latestLoad = useRef(loadBoard);
    latestLoad.current = loadBoard;

    useFocusEffect(useCallback(() => {
        loadChats();
    }, [loadChats]));

    // Reload the board each time it is opened: the tab stays mounted, so a climb earned elsewhere would
    // otherwise only show after a pull. Leaving cancels a load still on its way, so it can't celebrate
    // over another screen.
    useFocusEffect(useCallback(() => {
        if (tab !== 1) return undefined;
        const onBlur = focusGuard.onFocus();
        latestLoad.current({animate: true});
        return onBlur;
    }, [tab, scope, focusGuard]));

    const refreshBoard = async () => {
        setBoardRefreshing(true);
        await latestLoad.current({animate: true, keep: true});
        setBoardRefreshing(false);
    };

    const openChat = (chat) => navigation.navigate("Chat", {
        // A reused Chat route must not keep a previous notification's entry flags.
        fromNotification: false, notificationIdentifier: undefined,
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
    const podium = (board || []).slice(0, PODIUM);
    // After a climb onto the podium, your spot pops once the celebration closes.
    const landed = rankUpState.rankUp && !rankUpState.rankUp.celebrating && rankUpState.rankUp.newIndex < PODIUM;
    const leaderboard = board === null ? <Loading/> : (
        <FlatList
            {...rankUpState.listProps}
            data={(board || []).slice(PODIUM)}
            refreshControl={<RefreshControl refreshing={boardRefreshing} onRefresh={refreshBoard}
                                            tintColor={colors.ink2}/>}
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
                                <PodiumSpot key={u.username} user={u} place={[2, 1, 3][i]} isMe={u.username === me}
                                            pop={landed && u.username === me}
                                            onPress={() => navigation.navigate("Profile", {username: u.username})}/>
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
                const name = isMe ? "You" : `${item.firstname || ""} ${item.lastname || ""}`.trim() || item.username;
                const xp = (item.monthly_xp || 0).toLocaleString();
                return (
                    <RankUpRow item={item} index={index + PODIUM}
                               backdrop={{color: colors.canvas, radius: 14, bottomGap: 2}}>
                        <Pressable onPress={() => navigation.navigate("Profile", {username: item.username})}
                                   accessibilityRole="button"
                                   accessibilityLabel={`${index + PODIUM + 1}. ${name}, @${item.username}, ${xp} XP`}
                                   style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10,
                                       paddingHorizontal: 12, borderRadius: 14,
                                       backgroundColor: isMe ? colors.accentTint : "transparent"}}>
                            <Txt variant="smallStrong" color={colors.ink2} style={{width: 22}}>{index + PODIUM + 1}</Txt>
                            <Avatar uri={item.profile_picture} size={36} initials={initialsFor(item.firstname,
                                item.lastname, item.username)} category={isMe ? "accent" : tintFor(item.username)}/>
                            <Txt variant={isMe ? "bodyStrong" : "body"} style={{flex: 1}} numberOfLines={1}>{name}</Txt>
                            <Txt variant="smallStrong" color={isMe ? colors.accent : colors.ink}>{xp} XP</Txt>
                        </Pressable>
                    </RankUpRow>
                );
            }}
        />
    );

    return (
        <RankUpProvider value={rankUpState}>
            <Screen tab padded={false} header={header} contentStyle={{paddingTop: 0}}
                    overlay={<>
                        {tab === 1 ? <RankUpCelebration boardName={scope === "everyone" ? "Everyone" : "Buddies"}/> : null}
                        <Toast visible={!!chatAccessNotice} text={chatAccessNotice} onHide={() => setChatAccessNotice("")}/>
                    </>}>
                {tab === 0 ? chatList : leaderboard}
            </Screen>
        </RankUpProvider>
    );
};

/** One of the top three on the podium. 1st is in the middle, larger, with a crown. */
const PodiumSpot = ({user, place, isMe, pop, onPress}) => {
    const scale = usePop(pop, 1.12);
    const name = isMe ? "You" : user.firstname || user.username;
    const xp = (user.monthly_xp || 0).toLocaleString();
    return (
        <Pressable onPress={onPress} accessibilityRole="button"
                   accessibilityLabel={`${place}. ${name}, @${user.username}, ${xp} XP`}
                   style={{flex: 1, alignItems: "center", gap: 6, paddingTop: place === 1 ? 0 : 18}}>
            {place === 1 ? <Icon name="crown" size={22} color={colors.gold} weight="fill"/>
                : <Txt variant="captionStrong" color={colors.ink2}>{place}</Txt>}
            <Animated.View style={{transform: [{scale}]}}>
                <Avatar uri={user.profile_picture} size={place === 1 ? 64 : 52}
                        initials={initialsFor(user.firstname, user.lastname, user.username)}
                        category={isMe ? "accent" : tintFor(user.username)}/>
            </Animated.View>
            <Txt variant="smallStrong" numberOfLines={1}>{name}</Txt>
            <Txt variant="caption" color={colors.ink2}>{xp} XP</Txt>
        </Pressable>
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
