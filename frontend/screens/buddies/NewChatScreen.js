import React, {useContext, useEffect, useState} from "react";
import {Alert, FlatList, Image, Pressable, View} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {NetworkContext} from "../../contexts/Networking";
import {
    Avatar, Button, Checkbox, Chip, Divider, EmptyState, Field, Icon, Loading, NavBar, Screen, SearchField, Txt, colors,
    initialsFor, tintFor,
} from "../../ui";
import {chatWithBuddy} from "./BuddyRequestsScreen";

// New chat (Figma: 12 More screens → New group). Replaces the old New chat list and Create group chat:
// pick one buddy to open your chat with them, or two or more to start a group.

const asPerson = (b) => (typeof b === "string" ? {username: b, firstname: "", lastname: ""} : b);
const nameOf = (p) => `${p.firstname || ""} ${p.lastname || ""}`.trim() || p.username;

const NewChatScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [buddies, setBuddies] = useState(null);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState([]);
    const [groupName, setGroupName] = useState("");
    const [photo, setPhoto] = useState(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        context.fetchBuddy()
            .then((list) => setBuddies((Array.isArray(list) ? list : []).map(asPerson)))
            .catch(() => setBuddies([]));
    }, []);

    const toggle = (username) => setSelected((s) => (s.includes(username) ? s.filter((u) => u !== username) : [...s, username]));
    const isGroup = selected.length >= 2;

    const pickPhoto = async () => {
        const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
            Alert.alert("Allow photo access", "Thrive needs access to your photos to add a group photo.");
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.8,
        });
        if (!result.canceled) setPhoto(result.assets[0].uri);
    };

    const start = async () => {
        if (!selected.length || busy) return;
        setBusy(true);
        try {
            if (!isGroup) {
                const chat = await chatWithBuddy(context, selected[0]);
                if (chat?.chat_id) navigation.replace("Chat", {chat_id: chat.chat_id, name: selected[0],
                    fromNotification: false, notificationIdentifier: undefined});
                return;
            }
            const members = [...selected.map((username) => ({username})), {username: context.username}];
            const name = groupName.trim() || [...selected, context.username].join(", ");
            const chat = await context.createChat(name, members);
            if (chat?.chat_id) {
                if (photo) await context.uploadChatProfilePicture(chat.chat_id, photo);
                // Creation owns the push; keep history silent and preserve normal-entry params.
                await context.sendSystemMessage(chat.chat_id, `${context.username} created the group chat`, {notifyMembers: false});
                // Normal entry should not inherit any saved notification flags.
                navigation.replace("Chat", {chat_id: chat.chat_id, name, chat_members: chat.members, chat_admins: chat.admins,
                    fromNotification: false, notificationIdentifier: undefined});
            } else {
                Alert.alert("Couldn’t create the group", "Please try again.");
            }
        } finally {
            setBusy(false);
        }
    };

    const q = query.trim().toLowerCase();
    const shown = (buddies || []).filter((b) => !q || nameOf(b).toLowerCase().includes(q) || b.username.toLowerCase().includes(q));
    const byName = Object.fromEntries((buddies || []).map((b) => [b.username, b]));

    return (
        <Screen
            padded={false}
            keyboard
            header={<NavBar title={isGroup ? "New group" : "New chat"} backIcon="x" onBack={() => navigation.goBack()}/>}
            footer={buddies?.length ? (
                <Button
                    title={!selected.length ? "Choose a buddy" : isGroup ? `Create group with ${selected.length} buddies`
                        : `Message ${nameOf(byName[selected[0]] || {username: selected[0]})}`}
                    disabled={!selected.length} loading={busy} onPress={start}/>
            ) : null}
        >
            {buddies === null ? <Loading/> : (
                <FlatList
                    data={shown}
                    keyExtractor={(b) => b.username}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 24}}
                    ItemSeparatorComponent={Divider}
                    ListHeaderComponent={buddies.length ? (
                        <View style={{gap: 14, paddingTop: 8, paddingBottom: 8}}>
                            {isGroup ? (
                                <View style={{flexDirection: "row", alignItems: "flex-end", gap: 14}}>
                                    <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="Add a group photo"
                                               style={{width: 54, height: 54, borderRadius: 27, overflow: "hidden",
                                                   backgroundColor: colors.sunken, alignItems: "center", justifyContent: "center"}}>
                                        {photo ? <Image source={{uri: photo}} style={{width: 54, height: 54}}/>
                                            : <Icon name="camera" size={22} color={colors.ink2}/>}
                                    </Pressable>
                                    <Field label="Group name" value={groupName} onChangeText={setGroupName}
                                           placeholder="Optional" style={{flex: 1}}/>
                                </View>
                            ) : null}
                            {selected.length ? (
                                <View style={{flexDirection: "row", flexWrap: "wrap", gap: 8}}>
                                    {selected.map((u) => (
                                        <Chip key={u} small selected label={`${nameOf(byName[u] || {username: u})}  ×`}
                                              accessibilityRole="button" onPress={() => toggle(u)}/>
                                    ))}
                                </View>
                            ) : (
                                <Txt variant="small" color={colors.ink2}>
                                    Pick one buddy to message them, or a few to start a group.
                                </Txt>
                            )}
                            <View style={{flexDirection: "row"}}>
                                <SearchField value={query} onChangeText={setQuery} onClear={() => setQuery("")}
                                             placeholder="Search buddies" active={!!query}/>
                            </View>
                        </View>
                    ) : null}
                    renderItem={({item}) => {
                        const on = selected.includes(item.username);
                        return (
                            <Pressable onPress={() => toggle(item.username)} accessibilityRole="checkbox"
                                       accessibilityState={{checked: on}}
                                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                           paddingVertical: 12, opacity: pressed ? 0.7 : 1})}>
                                <Avatar uri={item.profile_picture} size={40} category={tintFor(item.username)}
                                        initials={initialsFor(item.firstname, item.lastname, item.username)}/>
                                <View style={{flex: 1}}>
                                    <Txt variant="bodyStrong" numberOfLines={1}>{nameOf(item)}</Txt>
                                    <Txt variant="caption" color={colors.ink2}>@{item.username}</Txt>
                                </View>
                                <Checkbox checked={on}/>
                            </Pressable>
                        );
                    }}
                    ListEmptyComponent={buddies.length ? (
                        <Txt variant="small" color={colors.ink2} style={{paddingVertical: 16}}>No buddies match “{query}”.</Txt>
                    ) : (
                        <EmptyState icon="users" title="No buddies yet" body="Add a buddy to start chatting."
                                    action={<Button small inline title="Add buddies"
                                                    onPress={() => navigation.navigate("AddBuddy")}/>}/>
                    )}
                />
            )}
        </Screen>
    );
};

export default NewChatScreen;
