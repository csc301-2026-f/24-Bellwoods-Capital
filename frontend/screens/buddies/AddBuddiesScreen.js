import React, {useCallback, useContext, useEffect, useRef, useState} from "react";
import {Alert, Linking, Pressable, View} from "react-native";
import * as Contacts from "expo-contacts";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {Avatar, Card, Divider, Icon, IconWell, ListRow, Loading, NavBar, Screen, SearchField, Txt, colors,
    initialsFor, tintFor} from "../../ui";

// Add buddies (Figma: 05 Buddies → Add buddies). Search by username, review requests, find buddies
// from your contacts, invite contacts who aren't on Thrive, or send a request to someone new.

const INVITE = "You should check out this app called Thrive!\n" +
    "App Store download: https://apps.apple.com/ca/app/thrive-happy-habits/id6473956994";

const Label = ({children}) => (
    <Txt variant="captionStrong" color={colors.ink2} style={{marginTop: 20, marginBottom: 8, marginLeft: 4}}>
        {children}
    </Txt>
);

const AddBuddiesScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [requests, setRequests] = useState(0);
    const [contacts, setContacts] = useState(null); // {linked, unlinked} or "denied"
    const [showInvite, setShowInvite] = useState(false);
    const searchId = useRef(0);

    useFocusEffect(useCallback(() => {
        context.fetchBuddyRequest().then((r) => setRequests(Array.isArray(r) ? r.length : 0));
    }, [context.token]));

    // Contacts: phone numbers linked to a Thrive account become buddy suggestions.
    useEffect(() => {
        (async () => {
            try {
                const {status} = await Contacts.requestPermissionsAsync();
                if (status !== "granted") {
                    setContacts("denied");
                    return;
                }
                const {data} = await Contacts.getContactsAsync({fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name]});
                const linked = [];
                const unlinked = [];
                for (const c of data.filter((x) => x.phoneNumbers?.length)) {
                    const phone = c.phoneNumbers[0].number;
                    const result = await context.numberIsConnected(phone.replace(/[^\d]/g, ""));
                    const entry = {id: c.id, name: c.name || "Unknown", phone};
                    if (result?.linked) linked.push({...entry, username: result.username});
                    else unlinked.push(entry);
                }
                setContacts({linked, unlinked});
            } catch (e) {
                console.log("Contacts failed to load", e);
                setContacts({linked: [], unlinked: []});
            }
        })();
    }, []);

    const search = async (text) => {
        setQuery(text);
        const id = ++searchId.current;
        if (!text.trim()) {
            setResults([]);
            return;
        }
        try {
            const users = (await context.updateSuggestedUsers(text)) || [];
            const named = await Promise.all(users.slice(0, 5).map(async (u) => ({username: u, name: await context.getRealName(u)})));
            if (id === searchId.current) setResults(named);
        } catch (e) {
            console.log("Buddy search failed", e);
        }
    };

    const invite = (contact) => Alert.alert("Invite to Thrive?", `Send ${contact.name} a text with a link to the app.`, [
        {text: "Cancel", style: "cancel"},
        {text: "Invite", onPress: () => Linking.openURL(`sms:${contact.phone}?body=${encodeURIComponent(INVITE)}`)
            .catch(() => Alert.alert("Couldn’t open Messages", "Please try again."))},
    ]);

    const openProfile = (username) => navigation.navigate("Profile", {username});
    const q = query.trim().toLowerCase();
    const match = (c) => !q || c.name.toLowerCase().includes(q) || c.phone.includes(q) ||
        (c.username || "").toLowerCase().includes(q);
    const linked = contacts && contacts !== "denied" ? contacts.linked.filter(match) : [];
    const unlinked = contacts && contacts !== "denied" ? contacts.unlinked.filter(match) : [];

    return (
        <Screen scroll header={<NavBar title="Add buddies" onBack={() => navigation.goBack()}/>}
                contentStyle={{paddingTop: 8}}>
            <View style={{flexDirection: "row"}}>
                <SearchField value={query} onChangeText={search} onClear={() => search("")} active={!!query}
                             placeholder="Search by username"/>
            </View>

            {results.length ? (
                <Card style={{paddingHorizontal: 16, marginTop: 12}}>
                    {results.map((u, i) => (
                        <View key={u.username}>
                            {i ? <Divider/> : null}
                            <Pressable onPress={() => openProfile(u.username)} accessibilityRole="button"
                                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                           paddingVertical: 12, opacity: pressed ? 0.6 : 1})}>
                                <Avatar size={40} category={tintFor(u.username)} initials={initialsFor("", "", u.name || u.username)}/>
                                <View style={{flex: 1}}>
                                    <Txt variant="bodyStrong" numberOfLines={1}>{u.name || u.username}</Txt>
                                    <Txt variant="caption" color={colors.ink2}>@{u.username}</Txt>
                                </View>
                                <Icon name="caret-right" size={18} color={colors.muted}/>
                            </Pressable>
                        </View>
                    ))}
                </Card>
            ) : null}

            <Label>Requests</Label>
            <Card style={{paddingHorizontal: 16}}>
                <ListRow icon="user-plus" title="Buddy requests" value={requests || "None"}
                         onPress={() => navigation.navigate("SeeBuddyRequest")}/>
            </Card>

            <Label>From your contacts</Label>
            <Card style={{paddingHorizontal: 16}}>
                {contacts === null ? <View style={{height: 80}}><Loading/></View> : contacts === "denied" ? (
                    <ListRow icon="users" title="Allow access to contacts"
                             subtitle="Find friends who are already on Thrive." onPress={() => Linking.openSettings()}/>
                ) : linked.length ? linked.map((c, i) => (
                    <View key={c.id}>
                        {i ? <Divider/> : null}
                        <Pressable onPress={() => openProfile(c.username)} accessibilityRole="button"
                                   style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                       paddingVertical: 12, opacity: pressed ? 0.6 : 1})}>
                            <Avatar size={40} category={tintFor(c.username)} initials={initialsFor("", "", c.name)}/>
                            <View style={{flex: 1}}>
                                <Txt variant="bodyStrong" numberOfLines={1}>{c.name}</Txt>
                                <Txt variant="caption" color={colors.ink2}>@{c.username} · on Thrive</Txt>
                            </View>
                            <Icon name="caret-right" size={18} color={colors.muted}/>
                        </Pressable>
                    </View>
                )) : (
                    <Txt variant="small" color={colors.ink2} style={{paddingVertical: 14}}>
                        None of your contacts are on Thrive yet.
                    </Txt>
                )}
            </Card>

            {contacts && contacts !== "denied" && contacts.unlinked.length ? (
                <>
                    <Label>Invite friends</Label>
                    <Card style={{paddingHorizontal: 16}}>
                        <ListRow icon="paper-plane-tilt" title={showInvite ? "Hide contacts" : "Invite a contact"}
                                 subtitle="Text them a link to Thrive" onPress={() => setShowInvite(!showInvite)}
                                 right={<Icon name={showInvite ? "caret-down" : "caret-right"} size={18} color={colors.muted}/>}/>
                        {showInvite ? unlinked.slice(0, 50).map((c) => (
                            <View key={c.id}>
                                <Divider/>
                                <ListRow title={c.name} subtitle={c.phone} onPress={() => invite(c)}
                                         right={<Txt variant="smallStrong" color={colors.accent}>Invite</Txt>}/>
                            </View>
                        )) : null}
                    </Card>
                </>
            ) : null}

            <Label>Meet someone new</Label>
            <Card style={{paddingHorizontal: 16}}>
                <ListRow icon="sparkle" title="Send a random buddy request"
                         subtitle="We’ll pair you with someone who isn’t your buddy yet."
                         onPress={() => context.sendRandomNonBuddyRequest()}/>
            </Card>
        </Screen>
    );
};

export default AddBuddiesScreen;
