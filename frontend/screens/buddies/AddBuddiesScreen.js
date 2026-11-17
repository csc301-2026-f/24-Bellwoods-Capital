import React, {useCallback, useContext, useEffect, useRef, useState} from "react";
import {Linking, Pressable, View} from "react-native";
import * as Contacts from "expo-contacts";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {Avatar, Button, Card, Divider, ListRow, Loading, NavBar, Screen, SearchField, Txt, colors,
    initialsFor, tintFor} from "../../ui";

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
    const [loading, setLoading] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [nextPage, setNextPage] = useState(null);
    const [contactsState, setContactsState] = useState("idle");
    const [contacts, setContacts] = useState([]);
    const [busy, setBusy] = useState(null);
    const [actionErrors, setActionErrors] = useState({});
    const searchId = useRef(0);
    const timer = useRef(null);
    const busyRef = useRef(false);
    const requestLoadRef = useRef(false);
    const contactsLoadRef = useRef(false);
    const pageLoadRef = useRef(false);
    const queryRef = useRef("");
    const contactsNumbersRef = useRef(null);
    const requestFetcher = context.fetchBuddyRequest;
    const candidateSearch = context.searchBuddyCandidates;
    const contactMatcher = context.matchBuddyContacts;

    // Each search gets an id so a slower response cannot replace newer results.
    const loadSearch = useCallback(async (text, page = 1, append = false) => {
        if (append && pageLoadRef.current) return;
        if (append) pageLoadRef.current = true;
        const id = ++searchId.current;
        setLoading(true);
        setLoadFailed(false);
        try {
            const data = await candidateSearch(text, page);
            if (id !== searchId.current) return;
            const items = Array.isArray(data.results) ? data.results : [];
            setResults((current) => append ? [...current, ...items.filter((item) => !current.some((row) => row.username === item.username))] : items);
            setNextPage(data.next_page);
        } catch {
            if (id === searchId.current) setLoadFailed(true);
        } finally {
            if (append) pageLoadRef.current = false;
            if (id === searchId.current) setLoading(false);
        }
    }, [candidateSearch]);

    const onSearch = (text) => {
        setQuery(text);
        queryRef.current = text;
        if (timer.current) clearTimeout(timer.current);
        ++searchId.current;
        if (!text.trim()) {
            setResults([]);
            setNextPage(null);
            setLoadFailed(false);
            setLoading(false);
            return;
        }
        timer.current = setTimeout(() => loadSearch(text.trim()), 300);
    };

    useEffect(() => () => {
        if (timer.current) clearTimeout(timer.current);
        ++searchId.current;
    }, []);

    const refreshContacts = useCallback(async () => {
        if (contactsNumbersRef.current === null || contactsLoadRef.current) return;
        contactsLoadRef.current = true;
        try {
            const matched = contactsNumbersRef.current.length ? await contactMatcher(contactsNumbersRef.current) : {results: []};
            setContacts(Array.isArray(matched.results) ? matched.results : []);
            setContactsState("ready");
        } catch {
            setContactsState("error");
        } finally {
            contactsLoadRef.current = false;
        }
    }, [contactMatcher]);

    useFocusEffect(useCallback(() => {
        if (requestLoadRef.current) return;
        let active = true;
        const queryOnFocus = queryRef.current.trim();
        const shouldRefreshContacts = contactsNumbersRef.current !== null;
        requestLoadRef.current = true;
        requestFetcher().then((r) => {
            if (!active) return;
            if (Array.isArray(r)) setRequests(r.length);
            if (queryOnFocus) loadSearch(queryOnFocus);
            if (shouldRefreshContacts) refreshContacts();
        }).catch(() => {
            // Keep the last known count when the inbox cannot be refreshed.
        }).finally(() => {
            requestLoadRef.current = false;
        });
        return () => { active = false; };
    }, [requestFetcher, loadSearch, refreshContacts]));

    const findContacts = async () => {
        if (contactsLoadRef.current) return;
        contactsLoadRef.current = true;
        setContactsState("loading");
        try {
            const permission = await Contacts.requestPermissionsAsync();
            if (permission.status !== "granted") {
                setContactsState("denied");
                return;
            }
            const {data} = await Contacts.getContactsAsync({fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name]});
            const numbers = [...new Set(data.flatMap((contact) => (contact.phoneNumbers || [])
                .map((phone) => (phone.number || "").replace(/\D/g, "")).filter(Boolean)))];
            contactsNumbersRef.current = numbers;
            contactsLoadRef.current = false;
            await refreshContacts();
        } catch (e) {
            console.log("Contacts failed to load", e);
            setContactsState("error");
        } finally { contactsLoadRef.current = false; }
    };

    const showContacts = async () => {
        if (contactsState === "idle" || contactsState === "denied" || contactsState === "error") await findContacts();
        else setContactsState("idle");
    };

    const applyRelationship = (username, relationship) => {
        const update = (items) => items.map((item) => item.username === username ? {...item, relationship} : item);
        setResults(update);
        setContacts(update);
    };

    const act = async (person, action) => {
        if (busyRef.current) return;
        busyRef.current = true;
        setBusy(person.username);
        setActionErrors((current) => ({...current, [person.username]: false}));
        try {
            let success = false;
            let responseCode = null;
            if (action === "add") {
                const result = await context.sendBuddyRequest(person.username);
                success = result?.ok;
                responseCode = result?.code;
            } else if (action === "accept") {
                success = await context.acceptBuddyRequest(person.username);
            } else {
                success = await context.rejectBuddyRequest(person.username);
            }
            // Resolve races such as a crossed request or an action completed from another screen.
            const relationship = await context.fetchBuddyRelationship(person.username);
            if (action === "accept" && relationship === "buddies") {
                setResults((current) => current.filter((item) => item.username !== person.username));
                setContacts((current) => current.filter((item) => item.username !== person.username));
            } else if (["none", "incoming", "outgoing", "buddies"].includes(relationship)) {
                applyRelationship(person.username, relationship);
            } else if (success) {
                const confirmedState = action === "accept" ? "buddies" : action === "decline" ? "none" :
                    ["now_buddies", "already_buddies"].includes(responseCode) ? "buddies" : "outgoing";
                if (action === "accept") {
                    setResults((current) => current.filter((item) => item.username !== person.username));
                    setContacts((current) => current.filter((item) => item.username !== person.username));
                } else applyRelationship(person.username, confirmedState);
            }
            if (action !== "add") {
                const pending = await context.fetchBuddyRequest();
                if (Array.isArray(pending)) setRequests(pending.length);
            }
            const resolved = relationship === "buddies" ||
                (action === "add" && ["outgoing", "incoming"].includes(relationship)) ||
                (action === "accept" && relationship === "buddies") ||
                (action === "decline" && relationship !== "incoming");
            if (!success && !resolved) setActionErrors((current) => ({...current, [person.username]: action}));
            else setActionErrors((current) => ({...current, [person.username]: false}));
        } catch {
            setActionErrors((current) => ({...current, [person.username]: action}));
        } finally {
            busyRef.current = false;
            setBusy(null);
        }
    };

    const ResultRows = ({items}) => (
        <Card style={{paddingHorizontal: 16, marginTop: 12}}>
            {items.map((person, index) => <View key={person.username}>
                {index ? <Divider/> : null}
                <View style={{flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10}}>
                    <Pressable onPress={() => navigation.navigate("Profile", {username: person.username})}
                               accessibilityRole="button" style={({pressed}) => ({flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10, opacity: pressed ? 0.6 : 1})}>
                        <Avatar uri={person.profile_picture} size={38} category={tintFor(person.username)}
                                initials={initialsFor("", "", person.name || person.username)}/>
                        <View style={{flex: 1, minWidth: 0}}>
                            <Txt variant="bodyStrong" numberOfLines={1} ellipsizeMode="tail">{person.name || person.username}</Txt>
                            <Txt variant="caption" color={colors.ink2} numberOfLines={1} ellipsizeMode="middle">@{person.username}</Txt>
                        </View>
                    </Pressable>
                    {person.relationship === "none" ? <Button compact inline title="Add" loading={busy === person.username}
                        disabled={!!busy && busy !== person.username} onPress={() => act(person, "add")}
                        style={{minWidth: 52, alignSelf: "center"}}/> : null}
                    {person.relationship === "outgoing" ? <Button compact inline title="Requested" variant="ghost" disabled
                        style={{minWidth: 76, opacity: 0.65, alignSelf: "center"}}/> : null}
                    {person.relationship === "buddies" ? <Button compact inline title="Your buddy" variant="ghost" disabled
                        style={{minWidth: 76, opacity: 0.65, alignSelf: "center"}}/> : null}
                    {person.relationship === "incoming" ? <View style={{flexDirection: "row", alignItems: "center", alignSelf: "center", gap: 5}}>
                        <Button compact inline title="Accept" loading={busy === person.username} disabled={!!busy && busy !== person.username}
                                onPress={() => act(person, "accept")} style={{minWidth: 58}}/>
                        <Button compact inline title="Decline" variant="secondary" disabled={!!busy}
                                onPress={() => act(person, "decline")} style={{minWidth: 58}}/>
                    </View> : null}
                </View>
                {person.relationship === "incoming" ? <View style={{alignSelf: "flex-start", marginLeft: 48, marginTop: -4,
                    marginBottom: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: colors.accentTint}}>
                    <Txt variant="micro" color={colors.accent} numberOfLines={1}>Wants to be your buddy</Txt>
                </View> : null}
                {actionErrors[person.username] ? <View style={{paddingBottom: 10}}>
                    <Txt variant="caption" color={colors.danger}>Couldn’t update this request.</Txt>
                    <Pressable onPress={() => act(person, actionErrors[person.username] || (person.relationship === "incoming" ? "accept" : "add"))}>
                        <Txt variant="captionStrong" color={colors.accent}>Try again</Txt>
                    </Pressable>
                </View> : null}
            </View>)}
        </Card>
    );

    const showingSearch = !!query.trim();
    const showingContacts = !showingSearch && contactsState === "ready";

    return (
        <Screen scroll header={<NavBar title="Add buddies" onBack={() => navigation.goBack()}/>} contentStyle={{paddingTop: 8}}>
            <View style={{flexDirection: "row"}}>
                <SearchField value={query} onChangeText={onSearch} onClear={() => onSearch("")} active={!!query}
                             placeholder="Search by name or username"/>
            </View>

            {requests > 0 ? <Card style={{paddingHorizontal: 16, marginTop: 12}}>
                <ListRow icon="user-plus" title="Incoming requests" value={requests}
                         onPress={() => navigation.navigate("SeeBuddyRequest")}/>
            </Card> : null}

            {showingSearch ? <>
                {loading && !results.length ? <View style={{height: 90}}><Loading/></View> : null}
                {loadFailed ? <Card padded style={{marginTop: 12, alignItems: "flex-start", gap: 8}}>
                    <Txt variant="small" color={colors.ink2}>Couldn’t load search results.</Txt>
                    <Button small inline title="Try again" onPress={() => loadSearch(query.trim())}/>
                </Card> : null}
                {!loading && !loadFailed && !results.length ? <Txt variant="small" color={colors.ink2} style={{paddingVertical: 18}}>No people found.</Txt> : null}
                {results.length ? <ResultRows items={results}/> : null}
                {results.length && nextPage ? <View style={{alignItems: "center", marginTop: 12}}>
                    <Button small inline title="Load more" loading={loading} onPress={() => loadSearch(query.trim(), nextPage, true)}/>
                </View> : null}
            </> : <>
                <Label>Find people in your contacts</Label>
                <Card style={{paddingHorizontal: 16}}>
                    {contactsState === "idle" ? <ListRow icon="users" title="Find people in your contacts"
                        subtitle="Find contacts who already have Thrive accounts." onPress={showContacts}/> : null}
                    {contactsState === "loading" ? <View style={{height: 72}}><Loading/></View> : null}
                    {contactsState === "denied" ? <View style={{paddingVertical: 12, gap: 8}}>
                        <Txt variant="small" color={colors.ink2}>Contacts access is needed to match people who already use Thrive.</Txt>
                        <Button small inline title="Open settings" onPress={() => Linking.openSettings()}/>
                    </View> : null}
                    {contactsState === "error" ? <View style={{paddingVertical: 12, gap: 8}}>
                        <Txt variant="small" color={colors.ink2}>Couldn’t look up your contacts.</Txt>
                        <Button small inline title="Try again" onPress={findContacts}/>
                    </View> : null}
                    {showingContacts && !contacts.length ? <View style={{paddingVertical: 14}}>
                        <Txt variant="small" color={colors.ink2}>No contacts on Thrive yet.</Txt>
                    </View> : null}
                </Card>
                {showingContacts && contacts.length ? <ResultRows items={contacts}/> : null}
                <Label>Meet someone new</Label>
                <Card style={{paddingHorizontal: 16}}>
                    <ListRow icon="sparkle" title="Send a random buddy request"
                             subtitle="We’ll pair you with someone who isn’t your buddy yet."
                             onPress={() => context.sendRandomNonBuddyRequest()}/>
                </Card>
            </>}
        </Screen>
    );
};

export default AddBuddiesScreen;
