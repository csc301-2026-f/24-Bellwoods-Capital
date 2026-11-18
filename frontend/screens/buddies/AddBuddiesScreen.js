import React, {useCallback, useContext, useEffect, useMemo, useRef, useState} from "react";
import {ActivityIndicator, Alert, Animated, Dimensions, Easing, Pressable, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {Avatar, Button, Card, Divider, FadeIn, Icon, ListRow, Loading, NavBar, Screen, SearchField, Sheet, Toast, Txt,
    colors, initialsFor, tintFor, useReduceMotion} from "../../ui";
import {BuddyAdded, chatWithBuddy} from "./BuddyRequestsScreen";

// Add buddies (Figma: 05 Buddies → Add buddies). Shows people you may know (most relevant first), filters to
// everyone matching what you type, and lets you add or accept them right from the list: they swipe away, into
// Pending if you asked them. Below that: requests, and matching with someone new (you see who before sending
// anything).

const Label = ({children}) => (
    <Txt variant="captionStrong" color={colors.ink2} style={{marginTop: 20, marginBottom: 8, marginLeft: 4}}>
        {children}
    </Txt>
);

const SEARCH_DELAY_MS = 250;
// Suggestions shown before "Show more", so the rest of the screen stays in view, and after it.
const SUGGESTIONS_SHOWN = 3;
const SUGGESTIONS_MORE = 10;

/** Why someone is suggested: the server's reason, or mutual buddies from an older server. */
const reasonFor = (p) => p.reason || (p.mutual_count === 1 && p.mutual_names?.[0]
    ? `Buddies with ${p.mutual_names[0]}`
    : p.mutual_count > 1 ? `${p.mutual_count} mutual buddies` : null);

/** The line under a name: why they're suggested ("Buddies with Sam"), or their @username when there's no reason. */
const personMeta = (p) => reasonFor(p) || `@${p.username}`;

/** One person: tap to open their profile, or add them from the button on the right. */
export const PersonRow = ({person, onOpen, onAdd, adding}) => {
    const name = `${person.firstname || ""} ${person.lastname || ""}`.trim() || person.username;
    let right = <Icon name="caret-right" size={18} color={colors.muted}/>;
    if (person.status === "buddy") {
        right = <Txt variant="caption" color={colors.ink2}>Buddies</Txt>;
    } else if (person.status === "sent") {
        right = <Txt variant="caption" color={colors.ink2}>Requested</Txt>;
    } else if (onAdd) {
        right = <Button small inline variant={person.status === "received" ? "primary" : "secondary"}
                        title={person.status === "received" ? "Accept" : "Add"} loading={adding}
                        accessibilityLabel={`${person.status === "received" ? "Accept" : "Add"} ${name} as a buddy`}
                        onPress={() => onAdd(person)}/>;
    }
    return (
        <View style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10}}>
            <Pressable onPress={() => onOpen(person.username)} accessibilityRole="button"
                       accessibilityLabel={[name, `@${person.username}`, reasonFor(person)].filter(Boolean).join(", ")}
                       accessibilityHint="Opens their profile"
                       style={({pressed}) => ({flex: 1, flexDirection: "row", alignItems: "center", gap: 12,
                           opacity: pressed ? 0.6 : 1})}>
                <Avatar size={40} uri={person.profile_picture} category={tintFor(person.username)}
                        initials={initialsFor(person.firstname, person.lastname, person.username)}/>
                <View style={{flex: 1}}>
                    <Txt variant="bodyStrong" numberOfLines={1}>{name}</Txt>
                    <Txt variant="caption" color={colors.ink2} numberOfLines={1}>{personMeta(person)}</Txt>
                </View>
            </Pressable>
            {right}
        </View>
    );
};

const SLIDE_MS = 260;
const CLOSE_MS = 200;

/**
 * A row that can leave or arrive. Leaving: it slides off to the left, then the gap it leaves closes, then onGone.
 * Arriving (the next person filling a leaving row's place): it opens up as that gap closes. Both follow the same
 * `closing` value (0 → 1), so the list keeps exactly the same height. enterHeight is how tall a row is.
 */
const SwipeAway = ({leaving, onGone, entering, enterHeight, closing, onMeasure, children}) => {
    const reduce = useReduceMotion();
    const slide = useRef(new Animated.Value(0)).current;
    const [height, setHeight] = useState(null);
    useEffect(() => {
        if (!leaving) return undefined;
        if (reduce) {
            onGone();
            return undefined;
        }
        const animation = Animated.sequence([
            Animated.timing(slide, {toValue: 1, duration: SLIDE_MS, easing: Easing.in(Easing.cubic),
                useNativeDriver: true}),
            Animated.timing(closing, {toValue: 1, duration: CLOSE_MS, easing: Easing.inOut(Easing.cubic),
                useNativeDriver: false}),
        ]);
        animation.start(({finished}) => finished && onGone());
        return () => animation.stop();
    }, [leaving]);
    let frame = null;
    if (leaving && height !== null && !reduce) {
        frame = {overflow: "hidden", height: closing.interpolate({inputRange: [0, 1], outputRange: [height, 0]})};
    } else if (entering && enterHeight && !reduce) {
        frame = {overflow: "hidden", height: closing.interpolate({inputRange: [0, 1], outputRange: [0, enterHeight]})};
    }
    return (
        <Animated.View style={frame} onLayout={(e) => {
            if (height !== null || entering) return;
            setHeight(e.nativeEvent.layout.height);
            onMeasure?.(e.nativeEvent.layout.height);
        }}>
            <Animated.View style={{
                opacity: slide.interpolate({inputRange: [0, 0.7, 1], outputRange: [1, 0.6, 0]}),
                transform: [{translateX: slide.interpolate({inputRange: [0, 1],
                    outputRange: [0, -Dimensions.get("window").width]})}],
            }}>
                {children}
            </Animated.View>
        </Animated.View>
    );
};

/** "Show more" / "Show less" under a list that's cut short. */
const ShowMore = ({open, onToggle}) => (
    <Pressable onPress={onToggle} hitSlop={8} accessibilityRole="button"
               style={{alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 4, marginTop: 10,
                   marginLeft: 4}}>
        <Txt variant="captionStrong" color={colors.ink2}>{open ? "Show less" : "Show more"}</Txt>
        <Icon name={open ? "caret-up" : "caret-down"} size={14} color={colors.ink2}/>
    </Pressable>
);

/**
 * A card of people. `shown` is how many to show; rows in `leaving` don't count toward it, so the next person is
 * already there to open up as a leaving row closes.
 */
const PeopleCard = ({people, shown = people.length, onOpen, onAdd, adding, leaving = {}, onGone, fadeIn}) => {
    const [rowHeight, setRowHeight] = useState(0);
    const going = people.filter((p) => leaving[p.username]).map((p) => p.username);
    const goingCount = going.length;
    const visible = people.slice(0, shown + goingCount);
    // A fresh 0 → 1 "gap closing" value each time someone starts leaving, shared by them and whoever replaces them.
    const closing = useMemo(() => new Animated.Value(0), [going.join("\n")]);
    return (
        <Card style={{paddingHorizontal: 16, overflow: "hidden"}}>
            {visible.map((p, i) => {
                const row = (
                    <SwipeAway leaving={!!leaving[p.username]} onGone={() => onGone?.(p.username)}
                               entering={i >= shown && goingCount > 0} enterHeight={rowHeight} closing={closing}
                               onMeasure={(h) => !rowHeight && setRowHeight(h)}>
                        {i ? <Divider/> : null}
                        <PersonRow person={p} onOpen={onOpen} onAdd={onAdd} adding={adding === p.username}/>
                    </SwipeAway>
                );
                return fadeIn ? <FadeIn key={p.username}>{row}</FadeIn> : <View key={p.username}>{row}</View>;
            })}
        </Card>
    );
};

/**
 * "Meet someone new": shows who we matched you with, so you choose whether to send the request.
 * match is {none: true} when there's no one left, or the person's profile. It stays set while the sheet
 * slides down, so the sheet doesn't empty out on the way.
 */
const MatchSheet = ({visible, match, onClose, onClosed, onAdd, onAnother, adding}) => {
    const name = match?.username
        ? `${match.firstname || ""} ${match.lastname || ""}`.trim() || match.username : "";
    const meta = match?.username
        ? [`@${match.username}`, match.level != null ? `Level ${match.level}` : null].filter(Boolean).join(" · ") : "";
    return (
        <Sheet visible={visible} onClose={onClose} onClosed={onClosed} gap={10}>
            {match?.none ? (
                <>
                    <Txt variant="heading" align="center" style={{marginTop: 8}}>No one new right now</Txt>
                    <Txt variant="small" color={colors.ink2} align="center">
                        Everyone is already your buddy or has a request from you.
                    </Txt>
                    <Button variant="secondary" title="Close" style={{marginTop: 12}} onPress={onClose}/>
                </>
            ) : match ? (
                <>
                    <Txt variant="captionStrong" color={colors.ink2} align="center">We matched you with</Txt>
                    <View style={{alignItems: "center", gap: 4, marginTop: 4}}>
                        <Avatar uri={match.profile_picture} size={72} category={tintFor(match.username)}
                                initials={initialsFor(match.firstname, match.lastname, match.username)}/>
                        <Txt variant="title" align="center" style={{marginTop: 6}}>{name}</Txt>
                        <Txt variant="small" color={colors.ink2} align="center">{meta}</Txt>
                        {match.bio ? (
                            <Txt variant="small" align="center" numberOfLines={3} style={{marginTop: 6}}>{match.bio}</Txt>
                        ) : null}
                    </View>
                    <Button title="Add buddy" icon="user-plus" loading={adding} style={{marginTop: 12}}
                            accessibilityLabel={`Send ${name} a buddy request`} onPress={() => onAdd(match)}/>
                    <Button variant="secondary" title="Cancel" onPress={onClose}/>
                    <Button variant="ghost" small title="Show me someone else" onPress={onAnother}/>
                </>
            ) : null}
        </Sheet>
    );
};

const AddBuddiesScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState(null); // people matching the query; null while it loads
    const [suggested, setSuggested] = useState(null); // people you may know; null while loading, [] if none
    const [pending, setPending] = useState([]); // people you've asked who haven't answered
    const [showAllSuggested, setShowAllSuggested] = useState(false);
    const [showAllPending, setShowAllPending] = useState(false);
    // Suggestions on their way out: {username: {person, to: "pending" | "buddies"}}.
    const [leaving, setLeaving] = useState({});
    const [newBuddy, setNewBuddy] = useState(null); // {id, name} while the "New buddy" card shows
    const [match, setMatch] = useState(null); // who "Meet someone new" picked
    const [matchOpen, setMatchOpen] = useState(false);
    const [finding, setFinding] = useState(false);
    const sheetClosed = useRef(null);
    const [toast, setToast] = useState(null);
    const [adding, setAdding] = useState(null);
    const searchId = useRef(0);
    const searchTimer = useRef(null);
    const requests = Array.isArray(context.buddy_requests) ? context.buddy_requests.length : 0;

    useFocusEffect(useCallback(() => {
        context.fetchBuddyRequest({notify: false});
        loadSuggestions().then((data) => {
            setSuggested(data.users);
            setPending(data.pending);
        }).catch(() => setSuggested([]));
    }, [context.token]));

    useEffect(() => () => clearTimeout(searchTimer.current), []);

    // Older servers don't have the suggestions list: suggest the most active users who aren't your buddies.
    const loadSuggestions = async () => {
        const data = await context.getSuggestedBuddies();
        if (data !== null) return data;
        const [everyone, buddies] = await Promise.all([context.fetchAllUsers(), context.fetchBuddy()]);
        const skip = new Set([context.username, ...(Array.isArray(buddies) ? buddies : []).map((b) => b.username)]);
        const users = (Array.isArray(everyone) ? everyone : [])
            .filter((u) => u?.username && !skip.has(u.username))
            .sort((a, b) => (b.monthly_xp || 0) - (a.monthly_xp || 0))
            .slice(0, SUGGESTIONS_MORE)
            .map((u) => ({...u, status: null, reason: null}));
        return {users, pending: []};
    };

    // Older servers don't have the suggestions list, so searching falls back to the plain username search.
    const fallbackSearch = async (text) => {
        const users = (await context.updateSuggestedUsers(text)) || [];
        return Promise.all(users.slice(0, 8).map(async (u) => {
            const name = await context.getRealName(u);
            return {username: u, firstname: typeof name === "string" ? name : "", lastname: "", status: null};
        }));
    };

    const search = (text) => {
        setQuery(text);
        clearTimeout(searchTimer.current);
        const id = ++searchId.current;
        if (!text.trim()) {
            setResults(null);
            return;
        }
        setResults(null);
        searchTimer.current = setTimeout(async () => {
            try {
                const data = await context.getSuggestedBuddies(text);
                const people = data === null ? await fallbackSearch(text.trim()) : data.users;
                if (id === searchId.current) setResults(people);
            } catch (e) {
                console.log("Buddy search failed", e);
                if (id === searchId.current) setResults([]);
            }
        }, SEARCH_DELAY_MS);
    };

    const setStatus = (username, status) => {
        const update = (list) => list && list.map((p) => (p.username === username ? {...p, status} : p));
        setSuggested(update);
        setResults(update);
    };

    const toPending = (person) => setPending((list) =>
        [{...person, status: "sent"}, ...list.filter((p) => p.username !== person.username)]);
    const dropSuggestion = (username) => setSuggested((list) => list && list.filter((p) => p.username !== username));

    // A suggestion has finished swiping away: it leaves the list, into Pending if you asked them.
    const gone = (username) => {
        const leavingNow = leaving[username];
        dropSuggestion(username);
        if (leavingNow?.to === "pending") toPending(leavingNow.person);
        setLeaving(({[username]: _done, ...rest}) => rest);
    };

    // Sends the request (or accepts theirs). Returns "sent", "buddies", or null when it failed.
    const request = async (person) => {
        const result = await context.sendBuddyRequest(person.username, {quiet: true});
        const name = person.firstname || person.username;
        if (result === "sent") {
            setStatus(person.username, "sent");
            return "sent";
        }
        if (result === "buddies" || result === "already_buddies") {
            setStatus(person.username, "buddy");
            if (result === "buddies") {
                setNewBuddy({id: Date.now(), name});
                // Same as accepting from Buddy requests: start a chat with them.
                chatWithBuddy(context, person.username).catch(() => null);
            }
            context.fetchBuddyRequest({notify: false});
            return "buddies";
        }
        Alert.alert("Couldn’t send the request", "Check your connection and try again.");
        return null;
    };

    const add = async (person) => {
        if (adding) return;
        setAdding(person.username);
        try {
            const result = await request(person);
            if (!result) return;
            const suggestion = !query.trim() && (suggested || []).some((p) => p.username === person.username);
            if (suggestion) {
                setLeaving((all) => ({...all, [person.username]: {person, to: result === "sent" ? "pending" : "buddies"}}));
            } else {
                // From search results: the row just changes in place.
                dropSuggestion(person.username);
                if (result === "sent") toPending(person);
            }
        } finally {
            setAdding(null);
        }
    };

    // Who "Meet someone new" picks, with their profile; null when it fails.
    const lookUpMatch = async (avoid) => {
        let found = await context.getRandomNonBuddy();
        // It's random, so it can pick the same person twice in a row.
        if (avoid && found?.username === avoid) found = await context.getRandomNonBuddy();
        if (!found || found.none) return found;
        const profile = await context.fetchUserByUsername(found.username).catch(() => null);
        return {...(profile || {}), username: found.username};
    };

    // Loads first, then slides the sheet up already filled in, so it doesn't change size on the way.
    const findMatch = async () => {
        if (finding) return;
        setFinding(true);
        try {
            const next = await lookUpMatch();
            if (!next) {
                Alert.alert("Couldn’t find anyone", "Check your connection and try again.");
                return;
            }
            setMatch(next);
            setMatchOpen(true);
        } finally {
            setFinding(false);
        }
    };

    // Slides the sheet down, then back up with someone new.
    const anotherMatch = async () => {
        if (finding) return;
        setFinding(true);
        const closed = new Promise((resolve) => {
            sheetClosed.current = resolve;
            setTimeout(resolve, 1000); // in case the sheet never reports it closed
        });
        setMatchOpen(false);
        try {
            const [next] = await Promise.all([lookUpMatch(match?.username), closed]);
            if (!next) {
                Alert.alert("Couldn’t find anyone", "Check your connection and try again.");
                return;
            }
            setMatch(next);
            setMatchOpen(true);
        } finally {
            setFinding(false);
        }
    };

    const addMatch = async (person) => {
        if (adding) return;
        setAdding(person.username);
        try {
            const result = await request(person);
            if (!result) return;
            dropSuggestion(person.username);
            if (result === "sent") {
                toPending(person);
                setToast(`Buddy request sent to ${person.firstname || person.username}`);
            }
            setMatchOpen(false);
        } finally {
            setAdding(null);
        }
    };

    const openProfile = (username) => navigation.navigate("Profile", {username});

    return (
        <Screen scroll header={<NavBar title="Add buddies" onBack={() => navigation.goBack()}/>}
                overlay={<>
                    <Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>
                    {newBuddy ? <BuddyAdded key={newBuddy.id} name={newBuddy.name} onDone={() => setNewBuddy(null)}/> : null}
                </>}
                contentStyle={{paddingTop: 8}}>
            <View style={{flexDirection: "row"}}>
                <SearchField value={query} onChangeText={search} onClear={() => search("")} active={!!query}
                             placeholder="Search by name or username"/>
            </View>

            {query.trim() ? (
                <>
                    <Label>Results</Label>
                    {results === null ? <View style={{height: 80}}><Loading/></View> : results.length ? (
                        <PeopleCard people={results} onOpen={openProfile} onAdd={add} adding={adding}/>
                    ) : (
                        <Txt variant="small" color={colors.ink2} style={{marginLeft: 4}}>
                            No one matches “{query.trim()}”.
                        </Txt>
                    )}
                </>
            ) : suggested === null ? (
                <View style={{height: 120}}><Loading/></View>
            ) : (
                <>
                    {/* Most relevant first, so the label follows whoever leads the list. */}
                    <Label>{suggested[0] && reasonFor(suggested[0]) ? "People you may know" : "Other users"}</Label>
                    {suggested.length ? (
                        <>
                            <PeopleCard people={suggested} shown={showAllSuggested ? SUGGESTIONS_MORE : SUGGESTIONS_SHOWN}
                                        onOpen={openProfile} onAdd={add} adding={adding} leaving={leaving}
                                        onGone={gone}/>
                            {suggested.length - Object.keys(leaving).length > SUGGESTIONS_SHOWN ? (
                                <ShowMore open={showAllSuggested} onToggle={() => setShowAllSuggested(!showAllSuggested)}/>
                            ) : null}
                        </>
                    ) : (
                        <Card padded>
                            <Txt variant="small" color={colors.ink2}>
                                No one to suggest yet. Search by name or username above to find someone.
                            </Txt>
                        </Card>
                    )}
                </>
            )}

            {!query.trim() && pending.length ? (
                <>
                    <Label>Pending</Label>
                    <PeopleCard people={pending} shown={showAllPending ? SUGGESTIONS_MORE : SUGGESTIONS_SHOWN}
                                onOpen={openProfile} fadeIn/>
                    {pending.length > SUGGESTIONS_SHOWN ? (
                        <ShowMore open={showAllPending} onToggle={() => setShowAllPending(!showAllPending)}/>
                    ) : null}
                </>
            ) : null}

            <Label>Requests</Label>
            <Card style={{paddingHorizontal: 16}}>
                <ListRow icon="user-plus" title="Buddy requests" value={requests || "None"}
                         onPress={() => navigation.navigate("SeeBuddyRequest")}/>
            </Card>

            <Label>Meet someone new</Label>
            <Card style={{paddingHorizontal: 16}}>
                <ListRow icon="sparkle" title="Match me with someone" subtitle="You’ll see who it is first"
                         onPress={findMatch}
                         right={finding && !matchOpen ? <ActivityIndicator color={colors.ink2}/> : undefined}/>
            </Card>
            <MatchSheet visible={matchOpen} match={match} onClose={() => setMatchOpen(false)}
                        onClosed={() => sheetClosed.current?.()} onAdd={addMatch} onAnother={anotherMatch}
                        adding={!!match?.username && adding === match.username}/>
        </Screen>
    );
};

export default AddBuddiesScreen;
