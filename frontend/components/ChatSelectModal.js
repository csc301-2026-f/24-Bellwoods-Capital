import React, {useContext, useEffect, useState} from "react";
import {Pressable, ScrollView, View} from "react-native";
import {NetworkContext} from "../contexts/Networking";
import {Avatar, Divider, Icon, Loading, Sheet, Txt, colors, initialsFor, tintFor} from "../ui";

// "Share with…" sheet: lists your chats; tapping one calls onPressChatRoom(chat). Same props and chat list as before,
// now drawn as a bottom sheet in the redesign style.

const processChats = async (context, chats, metadata) => {
    const list = [];
    for (const chat of chats || []) {
        chat.admins = chat.admins || [];
        if (chat.members.length === 1) continue;
        if (chat.name && chat.name.includes(context.username)) {
            chat.name = chat.name.split(", ").filter((m) => m !== context.username).join(", ");
        }
        chat.profile_picture = chat.profile_picture || chat.members[0]?.avatar;
        if (chat.members.length === 2) {
            const username = chat.name;
            const buddy = context.fetchUserByUsername ? await context.fetchUserByUsername(username) : null;
            if (buddy) {
                chat.profile_picture = buddy.profile_picture;
                chat.name = `${buddy.firstname || ""} ${buddy.lastname || ""}`.trim() || username;
            }
            chat.username = username;
        }
        const meta = metadata?.[chat.chat_id];
        chat.time = meta && meta.latest_message_time !== -1 ? new Date(meta.latest_message_time).getTime() : 0;
        chat.numUnreadMessages = meta?.num_unread_messages || 0;
        list.push(chat);
    }
    return list.sort((a, b) => b.time - a.time);
};

export const ChatSelectModal = ({onPressChatRoom, title, visible, setVisible}) => {
    const context = useContext(NetworkContext);
    const [chats, setChats] = useState(null);

    useEffect(() => {
        if (!visible) return;
        setChats(null);
        (async () => {
            try {
                const [fetched, metadata] = await Promise.all([context.getChats(), context.getAllChatMetadata()]);
                setChats(await processChats(context, fetched, metadata));
            } catch (e) {
                console.error("Error fetching chats:", e);
                setChats([]);
            }
        })();
    }, [visible]);

    return (
        <Sheet visible={!!visible} onClose={() => setVisible(false)}>
            <View style={{flexDirection: "row", alignItems: "flex-start", gap: 12}}>
                <Txt variant="cardTitle" style={{flex: 1}}>{title || "Share with"}</Txt>
                <Pressable hitSlop={12} onPress={() => setVisible(false)} accessibilityRole="button" accessibilityLabel="Close">
                    <Icon name="x" size={20} color={colors.ink2}/>
                </Pressable>
            </View>
            {chats === null ? <View style={{height: 120}}><Loading/></View> : chats.length ? (
                <ScrollView style={{maxHeight: 380}}>
                    {chats.map((chat, i) => {
                        const group = chat.members.length > 2;
                        const name = chat.name || "Chat";
                        return (
                            <View key={chat.chat_id || i}>
                                {i ? <Divider/> : null}
                                <Pressable testID={"chat" + i} onPress={() => onPressChatRoom(chat)} accessibilityRole="button"
                                           accessibilityLabel={`Send to ${name}`}
                                           style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                               paddingVertical: 11, opacity: pressed ? 0.7 : 1})}>
                                    <Avatar uri={chat.profile_picture} size={44} category={tintFor(chat.username || name)}
                                            initials={initialsFor("", "", name)}/>
                                    <View style={{flex: 1}}>
                                        <Txt variant="bodyStrong" numberOfLines={1}>{name}</Txt>
                                        {group ? <Txt variant="caption" color={colors.ink2}>{chat.members.length} members</Txt> : null}
                                    </View>
                                    <View style={{width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accentTint,
                                        alignItems: "center", justifyContent: "center"}}>
                                        <Icon name="paper-plane-tilt" size={17} color={colors.accent}/>
                                    </View>
                                </Pressable>
                            </View>
                        );
                    })}
                </ScrollView>
            ) : (
                <Txt variant="small" color={colors.ink2} style={{paddingBottom: 8}}>
                    You don’t have any chats yet. Add a buddy to share quests with them.
                </Txt>
            )}
        </Sheet>
    );
};
