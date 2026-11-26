import React, {useCallback, useContext, useEffect, useRef, useState} from "react";
import {Alert, Animated, FlatList, Pressable, RefreshControl, StyleSheet, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import * as Achievements from "../Achievements";
import {Avatar, Button, Card, Divider, EmptyState, Icon, IconButton, Loading, NavBar, Screen, Txt, colors, initialsFor,
    tintFor} from "../../ui";
import {isReduceMotion} from "../../ui/motion";

// Buddy requests (Figma: 12 More screens → Buddy requests). Accepting starts a chat; × declines.

/** Finds the one-to-one chat with a buddy, or starts one with a "say hi" message. */
export const chatWithBuddy = async (context, buddy) => {
    const chats = await context.getChats();
    const existing = (Array.isArray(chats) ? chats : []).find((c) => c.members?.length === 2 &&
        c.members.some((m) => m.username === buddy) && c.members.some((m) => m.username === context.username));
    if (existing) return existing;
    const chat = await context.createChat(`${buddy}, ${context.username}`, [{username: buddy}]);
    if (chat) {
        // The newly created chat already sends an invitation push.
        await context.sendSystemMessage(chat.chat_id, `You're now friends, ${context.username} and ${buddy}! Say hi!`, {notifyMembers: false});
    }
    return chat;
};

const BuddyRequestsScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const [requests, setRequests] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [busy, setBusy] = useState(null);
    const [added, setAdded] = useState(null); // {id, name} of the buddy just added, while the card shows
    const inFlight = useRef(false);
    // Persist the latest load number across renders without triggering another render.
    const loadSequence = useRef(0);

    const load = useCallback(async () => {
        // Starting a load makes every earlier load's saved number out of date.
        const sequence = ++loadSequence.current;
        try {
            const names = await context.fetchBuddyRequest();
            // Skip superseded lists before spending time fetching their profiles.
            if (sequence !== loadSequence.current) return;
            // The networking layer can return an Error instead of rejecting.
            if (!Array.isArray(names)) throw new Error("Invalid buddy request list");
            const people = await Promise.all(names.map((n) => context.fetchUserByUsername(n)));
            // Profile lookups can finish after a later refresh or accept/decline action.
            if (sequence !== loadSequence.current) return;
            setRequests(people.filter(Boolean));
        } catch {
            // An old failure must not show an alert over a newer refresh or completed action.
            if (sequence !== loadSequence.current) return;
            // Keep previously loaded requests; allow pull-to-refresh after an initial failure.
            setRequests((list) => list ?? []);
            Alert.alert("Couldn't load buddy requests", "Please pull down to try again.");
        } finally {
            // A superseded load must not stop the spinner belonging to the latest load.
            if (sequence === loadSequence.current) setRefreshing(false);
        }
    }, [context.token]);

    const notificationIdentifier = route?.params?.notificationIdentifier;
    // Refresh on focus and on distinct notification taps while already focused.
    useFocusEffect(useCallback(() => {
        load();
    }, [load, notificationIdentifier]));

    // A request that arrives, or is withdrawn, while this screen is open shows up without leaving it.
    const live = Array.isArray(context.buddy_requests) ? context.buddy_requests.join("\n") : "";
    const shown = useRef(null);
    useEffect(() => {
        if (shown.current !== null && shown.current !== live && requests !== null) {
            const current = (requests || []).map((p) => p.username);
            const names = live.split("\n").filter(Boolean);
            const added = names.some((name) => !current.includes(name));
            const removed = current.some((name) => !names.includes(name));
            if (added || removed) load();
        }
        shown.current = live;
    }, [live]);

    const accept = async (person) => {
        // A ref blocks a second tap before the button shows it's busy.
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(person.username);
        try {
            // Adding a buddy can complete an achievement, so compare before and after.
            const before = await context.getAllAchievements().catch(() => null);
            const accepted = await context.acceptBuddyRequest(person.username);
            if (!accepted) {
                Alert.alert("Couldn’t add buddy", "Please try accepting the request again.");
                return;
            }
            // Invalidate after success so refreshes started during acceptance are covered too.
            // Their stale results must not put this person back into the displayed list.
            loadSequence.current += 1;
            // Those invalidated loads can no longer clear their spinner in finally.
            setRefreshing(false);
            setRequests((list) => list.filter((p) => p.username !== person.username));
            setAdded({id: Date.now(), name: person.firstname || person.username});
            // A chat or achievement problem must not undo a buddy that was added.
            await chatWithBuddy(context, person.username).catch(() => null);
            // Achievements.js doesn't export this yet (same on main), so only call it once it exists.
            // eslint-disable-next-line import/namespace
            Achievements.notifyOfNewlyCompletedAchievements?.(before, await context.getAllAchievements().catch(() => null));
        } finally {
            inFlight.current = false;
            setBusy(null);
        }
    };

    const decline = (person) => {
        // Decline removes the row immediately; pending refreshes must not restore it.
        loadSequence.current += 1;
        // Clear the spinner here because invalidated loads no longer own it.
        setRefreshing(false);
        context.rejectBuddyRequest(person.username);
        setRequests((list) => list.filter((p) => p.username !== person.username));
    };

    return (
        <Screen
            padded={false}
            header={<NavBar title="Buddy requests" onBack={() => navigation.goBack()}/>}
            overlay={added ? <BuddyAdded key={added.id} name={added.name} onDone={() => setAdded(null)}/> : null}
        >
            {requests === null ? <Loading/> : (
                <FlatList
                    data={requests}
                    keyExtractor={(p) => p.username}
                    contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 32}}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
                        setRefreshing(true);
                        load();
                    }}/>}
                    ItemSeparatorComponent={Divider}
                    ListHeaderComponent={requests.length ? (
                        <Txt variant="small" color={colors.ink2} style={{paddingVertical: 8}}>
                            People who want to be your buddy. Buddies can see your streak and share quests with you.
                        </Txt>
                    ) : null}
                    renderItem={({item}) => {
                        const name = `${item.firstname || ""} ${item.lastname || ""}`.trim() || item.username;
                        return (
                            <View style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12}}>
                                <Pressable style={{flex: 1, flexDirection: "row", alignItems: "center", gap: 12}}
                                           onPress={() => navigation.navigate("Profile", {username: item.username})}
                                           testID={item.username}>
                                    <Avatar uri={item.profile_picture} size={44} category={tintFor(item.username)}
                                            initials={initialsFor(item.firstname, item.lastname, item.username)}/>
                                    <View style={{flex: 1}}>
                                        <Txt variant="bodyStrong" numberOfLines={1}>{name}</Txt>
                                        <Txt variant="caption" color={colors.ink2} numberOfLines={1}>@{item.username}</Txt>
                                    </View>
                                </Pressable>
                                <Button small inline title="Accept" loading={busy === item.username}
                                        disabled={!!busy && busy !== item.username}
                                        accessibilityLabel={`Accept ${name}`} onPress={() => accept(item)}/>
                                <IconButton icon="x" size={40} accessibilityLabel={`Decline ${name}`}
                                            onPress={() => decline(item)}/>
                            </View>
                        );
                    }}
                    ListEmptyComponent={(
                        <EmptyState icon="user-plus" title="No buddy requests"
                                    body="When someone asks to be your buddy, it shows up here."
                                    action={<Button small inline title="Find buddies"
                                                    onPress={() => navigation.navigate("AddBuddy")}/>}/>
                    )}
                />
            )}
        </Screen>
    );
};

/** "New buddy" card: fades in, the heart pops, then it fades away. Never blocks touches. */
/** The "New buddy" card that pops up after you accept someone (also used on Add buddies). */
export const BuddyAdded = ({name, onDone}) => {
    const t = useRef(new Animated.Value(0)).current;
    const calm = useRef(isReduceMotion()).current;
    useEffect(() => {
        const animation = Animated.sequence([
            Animated.timing(t, {toValue: 1, duration: 250, useNativeDriver: true}),
            Animated.timing(t, {toValue: 2, duration: 200, useNativeDriver: true}),
            Animated.delay(900),
            Animated.timing(t, {toValue: 3, duration: 300, useNativeDriver: true}),
        ]);
        animation.start(({finished}) => finished && onDone());
        return () => animation.stop();
    }, []);
    return (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, {alignItems: "center", justifyContent: "center"}]}>
            {/* Dims the screen behind the card, like "Quest created", so it never sits on top of other content. */}
            <Animated.View style={[StyleSheet.absoluteFill, {backgroundColor: colors.scrim,
                opacity: t.interpolate({inputRange: [0, 1, 2, 3], outputRange: [0, 1, 1, 0]})}]}/>
            <Animated.View testID="buddy-added" accessibilityLiveRegion="polite" accessibilityRole="alert"
                           accessibilityLabel={`${name} is now your buddy`}
                           style={{opacity: t.interpolate({inputRange: [0, 1, 2, 3], outputRange: [0, 1, 1, 0]})}}>
                <Card padded style={{alignItems: "center", gap: 10, paddingHorizontal: 32, paddingVertical: 24}}>
                    <Animated.View style={{transform: calm ? [] : [{scale: t.interpolate({
                        inputRange: [0, 1, 2, 3], outputRange: [0.4, 1, 1.18, 1.18]})}]}}>
                        <View style={{width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentTint,
                            alignItems: "center", justifyContent: "center"}}>
                            <Icon name="heart" size={28} color={colors.accent} weight="fill"/>
                        </View>
                    </Animated.View>
                    <Txt variant="cardTitle">New buddy</Txt>
                    <Txt variant="small" color={colors.ink2}>{name} is now your buddy</Txt>
                </Card>
            </Animated.View>
        </View>
    );
};

export default BuddyRequestsScreen;
