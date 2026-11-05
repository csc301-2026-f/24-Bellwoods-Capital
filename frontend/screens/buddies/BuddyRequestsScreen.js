import React, {useCallback, useContext, useState} from "react";
import {FlatList, Pressable, RefreshControl, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import * as Achievements from "../Achievements";
import {Avatar, Button, Divider, EmptyState, IconButton, Loading, NavBar, Screen, Toast, Txt, colors, initialsFor,
    tintFor} from "../../ui";

// Buddy requests (Figma: 12 More screens → Buddy requests). Accepting starts a chat; × declines.

/** Finds the one-to-one chat with a buddy, or starts one with a "say hi" message. */
export const chatWithBuddy = async (context, buddy) => {
    const chats = await context.getChats();
    const existing = (Array.isArray(chats) ? chats : []).find((c) => c.members?.length === 2 &&
        c.members.some((m) => m.username === buddy) && c.members.some((m) => m.username === context.username));
    if (existing) return existing;
    const chat = await context.createChat(`${buddy}, ${context.username}`, [{username: buddy}]);
    if (chat) {
        await context.sendSystemMessage(chat.chat_id, `You're now friends, ${context.username} and ${buddy}! Say hi!`);
    }
    return chat;
};

const BuddyRequestsScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [requests, setRequests] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [busy, setBusy] = useState(null);
    const [toast, setToast] = useState(null);

    const load = useCallback(async () => {
        const names = await context.fetchBuddyRequest();
        const people = await Promise.all((Array.isArray(names) ? names : []).map((n) => context.fetchUserByUsername(n)));
        setRequests(people.filter(Boolean));
        setRefreshing(false);
    }, [context.token]);

    useFocusEffect(useCallback(() => {
        load();
    }, [load]));

    const accept = async (person) => {
        setBusy(person.username);
        // Adding a buddy can complete an achievement, so compare before and after.
        const before = await context.getAllAchievements();
        await context.acceptBuddyRequest(person.username);
        await chatWithBuddy(context, person.username);
        setRequests((list) => list.filter((p) => p.username !== person.username));
        setBusy(null);
        setToast(`${person.firstname || person.username} is now your buddy`);
        // Achievements.js doesn't export this yet (same on main), so only call it once it exists.
        // eslint-disable-next-line import/namespace
        Achievements.notifyOfNewlyCompletedAchievements?.(before, await context.getAllAchievements());
    };

    const decline = (person) => {
        context.rejectBuddyRequest(person.username);
        setRequests((list) => list.filter((p) => p.username !== person.username));
    };

    return (
        <Screen
            padded={false}
            header={<NavBar title="Buddy requests" onBack={() => navigation.goBack()}/>}
            overlay={<Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>}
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
                                        onPress={() => accept(item)}/>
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

export default BuddyRequestsScreen;
