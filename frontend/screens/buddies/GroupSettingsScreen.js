import React, {useContext, useEffect, useState} from "react";
import {Alert, Pressable, ScrollView, View} from "react-native";
import {CommonActions} from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import {NetworkContext} from "../../contexts/Networking";
import {
    Avatar, Button, Card, Checkbox, Divider, Field, Icon, IconWell, ListRow, Loading, NavBar, Screen, SearchField, Sheet,
    Tag, Toast, Txt, colors, initialsFor, tintFor,
} from "../../ui";

// Group settings (Figma: 12 More screens → Group settings). Admins can rename the group, change or remove
// its photo, add and remove members, and make others admin. Anyone can clear the history or leave.

const GroupSettingsScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const {chat_id: chatId} = route.params;
    const [name, setName] = useState(route.params?.name || "Group");
    const [photo, setPhoto] = useState(route.params?.profile_picture || null);
    const [members, setMembers] = useState(null);
    const [isAdmin, setIsAdmin] = useState(route.params?.current_user_is_admin ?? false);
    const [busy, setBusy] = useState(false);
    const [sheet, setSheet] = useState(null); // "rename" | "photo" | "add" | {member}
    const [draftName, setDraftName] = useState("");
    const [candidates, setCandidates] = useState(null);
    const [toAdd, setToAdd] = useState([]);
    const [query, setQuery] = useState("");
    const [toast, setToast] = useState(null);

    const loadMembers = async () => {
        const response = await context.getChatMembers(chatId);
        const list = await Promise.all((response?.members || []).map(async (m) => {
            const user = await context.fetchUserByUsername(m.username);
            return {
                username: m.username, isAdmin: !!m.is_admin, picture: user?.profile_picture || null,
                firstname: user?.firstname || "", lastname: user?.lastname || "",
            };
        }));
        list.sort((a, b) => (b.username === context.username) - (a.username === context.username) || b.isAdmin - a.isAdmin);
        setMembers(list);
        setIsAdmin(list.some((m) => m.username === context.username && m.isAdmin));
    };

    useEffect(() => {
        loadMembers();
        context.getChats().then((chats) => {
            const match = Array.isArray(chats) ? chats.find((c) => c.chat_id === chatId) : null;
            if (match) {
                setPhoto(match.profile_picture || null);
                if (match.name) setName(match.name);
            }
        });
    }, []);

    /** Keeps the chat underneath (its header, members and photo) in sync after a change here. */
    const refreshChat = async (extra = {}) => {
        const chats = await context.getChats();
        const chat = Array.isArray(chats) ? chats.find((c) => c.chat_id === chatId) : null;
        const params = chat ? {name: chat.name, title: chat.name, chat_members: chat.members,
            chat_admins: chat.admins || [], ...extra} : extra;
        const below = [...navigation.getState().routes].reverse().find((r) => r.name === "Chat");
        if (below) navigation.dispatch({...CommonActions.setParams(params), source: below.key});
    };

    const system = (text) => context.sendSystemMessage(chatId, text);
    // Add/remove endpoints own their pushes; companion messages are for history only.
    // Keep rename/admin system messages on the existing notifying helper above.
    const membershipSystem = (text) => context.sendSystemMessage(chatId, text, {notifyMembers: false});

    const rename = async () => {
        const next = draftName.trim();
        setSheet(null);
        if (!next || next === name) return;
        const res = await context.renameChat(chatId, next);
        if (res?.success) {
            setName(next);
            await system(`${context.username} renamed the chat to "${next}".`);
            refreshChat();
        } else {
            Alert.alert("Couldn’t rename the group", res?.error || "Please try again.");
        }
    };

    const changePhoto = async () => {
        setSheet(null);
        const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
            Alert.alert("Allow photo access", "Thrive needs access to your photos to change the group photo.");
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.8,
        });
        if (result.canceled) return;
        setBusy(true);
        const res = await context.uploadChatProfilePicture(chatId, result.assets[0].uri);
        setBusy(false);
        if (!res?.success) {
            Alert.alert("Couldn’t update the photo", res?.error || "Please try again.");
            return;
        }
        const next = res?.data?.chat?.profile_picture || null;
        setPhoto(next);
        refreshChat({profile_picture: next});
    };

    const removePhoto = async () => {
        setSheet(null);
        const res = await context.removeChatProfilePicture(chatId);
        if (!res?.success) {
            Alert.alert("Couldn’t remove the photo", res?.error || "Please try again.");
            return;
        }
        setPhoto(null);
        refreshChat({profile_picture: null});
    };

    const setAdmin = async (member, makeAdmin) => {
        setSheet(null);
        const res = makeAdmin ? await context.makeChatAdmin(chatId, member.username)
            : await context.removeChatAdmin(chatId, member.username);
        if (!res?.success) {
            Alert.alert("Something went wrong", res?.error || "Please try again.");
            return;
        }
        await system(makeAdmin ? `${context.username} made ${member.username} an admin.`
            : `${context.username} removed ${member.username} as an admin.`);
        await loadMembers();
        refreshChat();
        setToast(makeAdmin ? `${member.username} is now an admin` : `${member.username} is no longer an admin`);
    };

    const removeMember = (member) => {
        setSheet(null);
        Alert.alert(`Remove ${member.username}?`, "They’ll leave this group chat.", [
            {text: "Cancel", style: "cancel"},
            {text: "Remove", style: "destructive", onPress: async () => {
                const res = await context.removeMemberFromChat(chatId, member.username);
                if (!res?.success) {
                    Alert.alert("Couldn’t remove them", "Please try again.");
                    return;
                }
                await membershipSystem(`${context.username} removed ${member.username} from the chat.`);
                await loadMembers();
                refreshChat();
            }},
        ]);
    };

    const openAdd = async () => {
        setSheet("add");
        setToAdd([]);
        setQuery("");
        setCandidates(null);
        const buddies = (await context.fetchBuddy()) || [];
        const inGroup = new Set((members || []).map((m) => m.username));
        setCandidates(buddies.map((b) => (typeof b === "string" ? {username: b} : b)).filter((b) => !inGroup.has(b.username)));
    };

    const addMembers = async () => {
        setSheet(null);
        for (const username of toAdd) {
            const res = await context.addMemberToChat(chatId, username);
            if (!res?.success) {
                Alert.alert("Couldn’t add a member", res?.error || `Couldn’t add ${username}. Please try again.`);
                continue;
            }
            await membershipSystem(`${context.username} added ${username} to the chat.`);
        }
        await loadMembers();
        refreshChat();
    };

    const clearHistory = () => Alert.alert("Clear chat history?", "This removes all messages for everyone in the group.", [
        {text: "Cancel", style: "cancel"},
        {text: "Clear", style: "destructive", onPress: async () => {
            const res = await context.clearChatMessages(chatId);
            if (res?.success) {
                setToast("Chat history cleared");
                refreshChat({chatCleared: Date.now()});
            } else {
                Alert.alert("Couldn’t clear the chat", res?.error || "Please try again.");
            }
        }},
    ]);

    const leave = () => Alert.alert("Leave this group?", "You won’t see its messages any more.", [
        {text: "Cancel", style: "cancel"},
        {text: "Leave", style: "destructive", onPress: async () => {
            // The backend records leave history atomically, only after permission checks pass.
            const res = await context.deleteChat(chatId);
            if (res) navigation.popToTop();
            else Alert.alert("Couldn’t leave the group", "Make someone else an admin first.");
        }},
    ]);

    const fullName = (m) => `${m.firstname || ""} ${m.lastname || ""}`.trim() || m.username;
    const memberSheet = sheet && typeof sheet === "object" ? sheet.member : null;
    const shownCandidates = (candidates || []).filter((b) => !query.trim() ||
        `${fullName(b)} ${b.username}`.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <Screen
            scroll
            header={<NavBar title="Group" onBack={() => navigation.goBack()}/>}
            overlay={<Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>}
            contentStyle={{gap: 14}}
        >
            <View style={{alignItems: "center", gap: 8}}>
                <Avatar uri={photo} size={72} category={tintFor(name)} initials={initialsFor("", "", name)}/>
                <Txt variant="heading" align="center">{name}</Txt>
                {isAdmin ? (
                    <View style={{flexDirection: "row", gap: 8}}>
                        <Button small inline variant="secondary" title="Rename" onPress={() => {
                            setDraftName(name);
                            setSheet("rename");
                        }}/>
                        <Button small inline variant="secondary" title={photo ? "Photo" : "Add photo"} loading={busy}
                                onPress={() => (photo ? setSheet("photo") : changePhoto())}/>
                    </View>
                ) : null}
            </View>

            <Txt variant="captionStrong" color={colors.ink2} style={{marginTop: 6, marginLeft: 4}}>
                Members{members ? ` · ${members.length}` : ""}
            </Txt>
            <Card style={{paddingHorizontal: 16}}>
                {members === null ? <View style={{height: 80}}><Loading/></View> : members.map((m, i) => {
                    const me = m.username === context.username;
                    return (
                        <View key={m.username}>
                            {i ? <Divider/> : null}
                            <Pressable onPress={() => (me ? null : setSheet({member: m}))} disabled={me}
                                       accessibilityRole="button"
                                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                           paddingVertical: 11, opacity: pressed ? 0.6 : 1})}>
                                <Avatar uri={m.picture} size={40} category={tintFor(m.username)}
                                        initials={initialsFor(m.firstname, m.lastname, m.username)}/>
                                <View style={{flex: 1}}>
                                    <Txt numberOfLines={1}>{me ? "You" : fullName(m)}</Txt>
                                    <Txt variant="caption" color={colors.ink2}>@{m.username}</Txt>
                                </View>
                                {m.isAdmin ? <Tag label="Admin" tone="accent"/> : null}
                                {me ? null : <Icon name="dots-three" size={20} color={colors.muted}/>}
                            </Pressable>
                        </View>
                    );
                })}
                {isAdmin && members ? (
                    <>
                        <Divider/>
                        <Pressable onPress={openAdd} accessibilityRole="button"
                                   style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                       paddingVertical: 11, opacity: pressed ? 0.6 : 1})}>
                            <IconWell icon="user-plus" color={colors.accent} bg={colors.accentTint} size={40}/>
                            <Txt variant="bodyStrong" color={colors.accent}>Add members</Txt>
                        </Pressable>
                    </>
                ) : null}
            </Card>

            <Card style={{paddingHorizontal: 16, marginTop: 6}}>
                <ListRow icon="trash" title="Clear chat history" onPress={clearHistory}/>
                <Divider/>
                <ListRow icon="sign-out" title="Leave group" color={colors.danger} onPress={leave}/>
            </Card>

            <Sheet visible={sheet === "rename"} onClose={() => setSheet(null)}>
                <Txt variant="heading">Rename group</Txt>
                <Field label="Group name" value={draftName} onChangeText={setDraftName} autoFocus maxLength={60}/>
                <Button title="Save" onPress={rename} disabled={!draftName.trim()}/>
                <Button variant="ghost" title="Cancel" onPress={() => setSheet(null)}/>
            </Sheet>

            <Sheet visible={sheet === "photo"} onClose={() => setSheet(null)} gap={6}>
                <ListRow icon="image" title="Choose a new photo" onPress={changePhoto}/>
                <Divider/>
                <ListRow icon="trash" title="Remove photo" color={colors.danger} onPress={removePhoto}/>
                <Button variant="secondary" title="Cancel" style={{marginTop: 8}} onPress={() => setSheet(null)}/>
            </Sheet>

            <Sheet visible={!!memberSheet} onClose={() => setSheet(null)} gap={6}>
                {memberSheet ? (
                    <>
                        <Txt variant="cardTitle" style={{paddingBottom: 6}}>{fullName(memberSheet)}</Txt>
                        <ListRow icon="user-circle" title="View profile" onPress={() => {
                            setSheet(null);
                            navigation.navigate("Profile", {username: memberSheet.username});
                        }}/>
                        {isAdmin ? (
                            <>
                                <Divider/>
                                <ListRow icon="shield" title={memberSheet.isAdmin ? "Remove as admin" : "Make admin"}
                                         onPress={() => setAdmin(memberSheet, !memberSheet.isAdmin)}/>
                                <Divider/>
                                <ListRow icon="user-minus" title="Remove from group" color={colors.danger}
                                         onPress={() => removeMember(memberSheet)}/>
                            </>
                        ) : null}
                        <Button variant="secondary" title="Cancel" style={{marginTop: 8}} onPress={() => setSheet(null)}/>
                    </>
                ) : null}
            </Sheet>

            <Sheet visible={sheet === "add"} onClose={() => setSheet(null)}>
                <Txt variant="heading">Add members</Txt>
                <View style={{flexDirection: "row"}}>
                    <SearchField value={query} onChangeText={setQuery} onClear={() => setQuery("")} placeholder="Search buddies"
                                 active={!!query}/>
                </View>
                <ScrollView style={{maxHeight: 320}}>
                    {candidates === null ? <View style={{height: 80}}><Loading/></View> : shownCandidates.length ? (
                        shownCandidates.map((b, i) => {
                            const on = toAdd.includes(b.username);
                            return (
                                <View key={b.username}>
                                    {i ? <Divider/> : null}
                                    <Pressable onPress={() => setToAdd((s) => (on ? s.filter((u) => u !== b.username) : [...s, b.username]))}
                                               accessibilityRole="checkbox" accessibilityState={{checked: on}}
                                               style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10}}>
                                        <Avatar uri={b.profile_picture} size={36} category={tintFor(b.username)}
                                                initials={initialsFor(b.firstname, b.lastname, b.username)}/>
                                        <Txt style={{flex: 1}} numberOfLines={1}>{fullName(b)}</Txt>
                                        <Checkbox checked={on}/>
                                    </Pressable>
                                </View>
                            );
                        })
                    ) : (
                        <Txt variant="small" color={colors.ink2} style={{paddingVertical: 12}}>
                            {candidates.length ? "No buddies match." : "All your buddies are already in this group."}
                        </Txt>
                    )}
                </ScrollView>
                <Button title={toAdd.length ? `Add ${toAdd.length}` : "Add"} disabled={!toAdd.length} onPress={addMembers}/>
            </Sheet>
        </Screen>
    );
};

export default GroupSettingsScreen;
