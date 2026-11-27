import React, {useContext, useEffect, useState} from "react";
import {Alert, Pressable, View} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {NetworkContext} from "../../contexts/Networking";
import {
    Avatar, Button, Card, Divider, Field, Icon, IconButton, Illustration, Loading, NavBar, Screen, Segmented, Sheet,
    Toast, Txt, QuestRow, colors, initialsFor, tintFor,
} from "../../ui";
import {chatWithBuddy} from "./BuddyRequestsScreen";
import {ACCESS} from "../../components/FormBits";
import {
    categoryForQuest, difficultyLabel, journeyByQuestId, minutesLabel, questMeta, questPhoto,
} from "../../utils/questHelpers";

// Must match MAX_BIO_LENGTH, MAX_PRONOUNS and MAX_PRONOUN_LENGTH in backend/users/views.py.
const MAX_BIO_LENGTH = 150;
const MAX_PRONOUNS = 4;
const MAX_PRONOUN_LENGTH = 10;

// Profile (Figma: 12 More screens → Buddy profile, Edit profile).
// With a `username` param (yours too), shows that person's profile as buddies see it; otherwise edits your own.

const BADGES = ["check", "star", "flame", "sun", "users", "heart", "path", "trophy"];

// Created quests only a buddie can see 
const BUDDIES_ONLY = ACCESS.find((a) => a.value === 2);

const Stat = ({value, label}) => (
    <Card style={{flex: 1, padding: 14, borderRadius: 18, gap: 2}}>
        <Txt variant="heading" numberOfLines={1}>{value ?? "–"}</Txt>
        <Txt variant="caption" color={colors.ink2}>{label}</Txt>
    </Card>
);

// One tab per section, so the profile doesn't turn into one long scroll (#134). #98 adds Favourites.
const PROFILE_TABS = ["Achievements", "Quests", "Favourites"];

const ProfileTabs = ({achievements, quests, addQuest, favourites, who, navigation}) => {
    const [tab, setTab] = useState(0);
    const tabName = PROFILE_TABS[tab];
    const journeyMap = journeyByQuestId(useContext(NetworkContext).journeys);
    return (
        <View style={{gap: 10}}>
            <Segmented options={PROFILE_TABS} value={tab} onChange={setTab}/>
            {tabName === "Achievements" ? <>
                {achievements.length ? (
                    <Card style={{paddingHorizontal: 16}}>
                        {achievements.map((a, i) => {
                            const done = a.progress === undefined || a.progress >= a.threshold;
                            return (
                                <View key={a.id || a.title || i}>
                                    {i ? <Divider/> : null}
                                    <View style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12}}>
                                        <View style={{width: 36, height: 36, borderRadius: 18, alignItems: "center",
                                            justifyContent: "center", backgroundColor: done ? colors.accentTint : colors.sunken}}>
                                            <Icon name={done ? BADGES[i % BADGES.length] : "lock-simple"} size={18}
                                                  color={done ? colors.accent : colors.muted}/>
                                        </View>
                                        <View style={{flex: 1}}>
                                            <Txt variant="bodyStrong">{a.title || a.name || "Achievement"}</Txt>
                                            {a.description ? <Txt variant="caption" color={colors.ink2}>{a.description}</Txt> : null}
                                        </View>
                                        {a.progress !== undefined && a.threshold !== undefined ? (
                                            <Txt variant="small" color={colors.ink2}>{a.progress} / {a.threshold}</Txt>
                                        ) : null}
                                    </View>
                                </View>
                            );
                        })}
                    </Card>
                ) : (
                    <Txt variant="small" color={colors.ink2}>No achievements yet.</Txt>
                )}
            </> : null}
            {tabName === "Quests" ? <>
                {quests.length ? quests.map((q, i) => (
                    <Card key={q.id || i} padded style={{gap: 8}}>
                        {questPhoto(q) ? (
                            <Illustration uri={questPhoto(q)} height={140} radius={14} style={{marginBottom: 4}}/>
                        ) : null}
                        <Txt variant="cardTitle">{q.name}</Txt>
                        <Txt variant="caption" color={colors.ink2}>
                            {[minutesLabel(q.estimated_time), difficultyLabel(q.difficulty),
                                BUDDIES_ONLY && q.access === BUDDIES_ONLY.value ? BUDDIES_ONLY.label : null].filter(Boolean).join(" · ")}
                        </Txt>
                        {q.instructions ? <Txt variant="small" color={colors.ink2} numberOfLines={4}>{q.instructions}</Txt> : null}
                        {addQuest ? <Button small inline variant="secondary" icon="plus" title="Add to my library"
                                style={{marginTop: 4}} onPress={() => addQuest(q)}/> : null}
                    </Card>
                )) : <Txt variant="small" color={colors.ink2}>No public quests yet.</Txt>}
            </> : null}
            {tabName === "Favourites" ? <>
                {!Array.isArray(favourites) ? (
                    <Txt variant="small" color={colors.ink2}>{`Only ${who}’s buddies can see their favourites.`}</Txt>
                ) : favourites.length ? (
                    <Card style={{paddingHorizontal: 16}}>
                        {favourites.map((q, i) => (
                            <View key={`${q.is_user_quest ? "made" : "built-in"}-${q.id}`}>
                                {i ? <Divider/> : null}
                                <QuestRow title={q.name} meta={questMeta(q, journeyMap)}
                                          category={categoryForQuest(q, journeyMap)} image={questPhoto(q)}
                                          onPress={() => navigation.navigate("Quest Details", {quest: q, journey: null})}/>
                            </View>
                        ))}
                    </Card>
                ) : (
                    <Txt variant="small" color={colors.ink2}>No favourites yet.</Txt>
                )}
            </> : null}
        </View>
    );
};

const BuddyProfile = ({navigation, username}) => {
    const context = useContext(NetworkContext);
    const [person, setPerson] = useState(null);
    const [isBuddy, setIsBuddy] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [toast, setToast] = useState(null);
    // "sent" once you've asked them, "received" if they asked you first.
    const [requestStatus, setRequestStatus] = useState(null);
    const [requesting, setRequesting] = useState(false);

    useEffect(() => {
        (async () => {
            const [buddy, profile] = await Promise.all([
                context.fetchBuddyByUsername(context.username, username), context.fetchUserByUsername(username),
            ]);
            setIsBuddy(!!buddy);
            setRequestStatus(profile?.request_status || null);
            setPerson(profile || {});
        })();
    }, [username]);

    const addBuddy = async () => {
        if (requesting) return;
        setRequesting(true);
        try {
            const result = await context.sendBuddyRequest(username, {quiet: true});
            if (result === "sent") {
                setRequestStatus("sent");
                setToast("Buddy request sent");
            } else if (result === "buddies" || result === "already_buddies") {
                setIsBuddy(true);
                setRequestStatus(null);
                setToast(`You and ${person?.firstname || username} are now buddies`);
                // Same as accepting from Buddy requests: start a chat with them.
                if (result === "buddies") chatWithBuddy(context, username).catch(() => null);
                context.fetchBuddyRequest({notify: false});
            } else {
                Alert.alert("Couldn’t send the request", "Check your connection and try again.");
            }
        } finally {
            setRequesting(false);
        }
    };

    const message = async () => {
        setBusy(true);
        try {
            const chat = await chatWithBuddy(context, username);
            // Clear notification-only flags if navigation reuses this conversation's route.
            if (chat?.chat_id) navigation.navigate("Chat", {chat_id: chat.chat_id, name: username,
                fromNotification: false, notificationIdentifier: undefined});
        } finally {
            setBusy(false);
        }
    };

    const removeBuddy = () => {
        setMenuOpen(false);
        Alert.alert(`Remove ${person?.firstname || username}?`, "You’ll stop seeing each other’s streaks and chats.", [
            {text: "Cancel", style: "cancel"},
            {text: "Remove", style: "destructive", onPress: async () => {
                try {
                    await context.removeBuddy(username);
                    navigation.goBack();
                } catch (e) {
                    Alert.alert("Couldn’t remove buddy", "Please try again.");
                }
            }},
        ]);
    };

    const addQuest = async (quest) => {
        const resp = await context.addSharedQuest(quest.id);
        setToast(resp?.error ? resp.error : "Added to your library. You can find it in You → Shared quests.");
    };

    if (!person) {
        return <Screen header={<NavBar title="" onBack={() => navigation.goBack()}/>}><Loading/></Screen>;
    }

    const name = `${person.firstname || ""} ${person.lastname || ""}`.trim() || username;
    const achievements = Array.isArray(person.achievements) ? person.achievements : [];
    const quests = Array.isArray(person.public_quests) ? person.public_quests : [];
    // The server leaves out the level and stats when the profile is buddies-only and you aren't their buddy,
    // or when it's only-me and you aren't them.
    const locked = !!person.profile_visibility && person.profile_visibility !== "public" && person.level === undefined;
    const who = person.firstname || `@${username}`;
    const isMe = username === context.username;
    const lockedMessage = person.profile_visibility === "only_me"
        ? `${who} keeps their level, stats and achievements to themselves.`
        : `Add ${who} as a buddy to see their level, stats and achievements.`;

    return (
        <Screen
            scroll
            header={<NavBar title="" onBack={() => navigation.goBack()}
                            right={isBuddy ? <IconButton icon="dots-three" accessibilityLabel="More options"
                                                         onPress={() => setMenuOpen(true)}/> : null}/>}
            overlay={<Toast visible={!!toast} text={toast || ""} duration={4000} onHide={() => setToast(null)}/>}
            contentStyle={{gap: 18}}
        >
            <View style={{alignItems: "center", gap: 6}}>
                <Avatar uri={person.profile_picture} size={88} category={tintFor(username)}
                        initials={initialsFor(person.firstname, person.lastname, username)}/>
                <Txt variant="title" align="center" style={{marginTop: 6}}>{name}</Txt>
                <Txt variant="small" color={colors.ink2}
                     accessibilityLabel={[`@${username}`, person.pronouns?.length ? `Pronouns: ${person.pronouns.join(", ")}` : null,
                         isBuddy ? "Your buddy" : null].filter(Boolean).join(", ")}>
                    @{username}{person.pronouns?.length ? ` · ${person.pronouns.join("/")}` : ""}{isBuddy ? " · Your buddy" : ""}
                </Txt>
            </View>

            {isMe ? (
                <View style={{gap: 6}}>
                    <Button title="Edit profile" icon="pencil-simple" variant="secondary"
                            onPress={() => navigation.replace("Profile")}/>
                    <Txt variant="small" color={colors.ink2} align="center">
                        {person.profile_visibility === "only_me"
                            ? "Your profile is set to Only me, so others only see your name and bio."
                            : "This is how your buddies see your profile."}
                    </Txt>
                </View>
            ) : isBuddy ? (
                <Button title="Message" icon="chat-circle" loading={busy} onPress={message}/>
            ) : (
                requestStatus === "sent" ? (
                    <Button title="Request sent" icon="check" variant="secondary" disabled
                            accessibilityHint="Waiting for them to accept"/>
                ) : (
                    <Button title={requestStatus === "received" ? "Accept buddy request" : "Add buddy"} icon="user-plus"
                            loading={requesting} onPress={addBuddy}/>
                )
            )}

            {locked ? null : (
            <View style={{flexDirection: "row", gap: 10}}>
                <Stat value={person.level} label="Level"/>
                <Stat value={person.num_quests_completed} label="Quests done"/>
                <Stat value={person.monthly_xp} label="XP this month"/>
            </View>
            )}

            {person.bio ? (
                <Card padded style={{gap: 6}}>
                    <Txt variant="captionStrong" color={colors.ink2}>About</Txt>
                    <Txt>{person.bio}</Txt>
                </Card>
            ) : null}

            {locked ? (
                <Card padded style={{alignItems: "center", gap: 8, paddingVertical: 24}}>
                    <View style={{width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center",
                        backgroundColor: colors.sunken}}>
                        <Icon name="lock-simple" size={22} color={colors.ink2}/>
                    </View>
                    <Txt variant="bodyStrong" align="center" accessibilityRole="header">This profile is private</Txt>
                    <Txt variant="small" color={colors.ink2} align="center">{lockedMessage}</Txt>
                </Card>
            ) : (
                <ProfileTabs achievements={achievements} quests={quests} addQuest={isMe ? null : addQuest}
                             favourites={person.favourite_quests} who={who} navigation={navigation}/>
            )}

            <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)} gap={6}>
                <Pressable onPress={removeBuddy} accessibilityRole="button"
                           style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 14,
                               paddingVertical: 10, opacity: pressed ? 0.6 : 1})}>
                    <View style={{width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
                        backgroundColor: colors.dangerTint}}>
                        <Icon name="user-minus" size={20} color={colors.danger}/>
                    </View>
                    <Txt variant="bodyStrong" color={colors.danger}>Remove buddy</Txt>
                </Pressable>
                <Button variant="secondary" title="Cancel" style={{marginTop: 8}} onPress={() => setMenuOpen(false)}/>
            </Sheet>
        </Screen>
    );
};

const EditProfile = ({navigation}) => {
    const context = useContext(NetworkContext);
    const info = context.userInfo || {};
    const phone = info.phoneNumber === -1 || info.phoneNumber == null ? "" : String(info.phoneNumber);
    const [form, setForm] = useState({
        first: info.firstname || "", last: info.lastname || "", username: context.username || "",
        bio: info.bio || "", email: "", phone,
    });
    const [pronouns, setPronouns] = useState(Array.isArray(info.pronouns) ? info.pronouns : []);
    const [pronounDraft, setPronounDraft] = useState("");
    const [pronounError, setPronounError] = useState(null);

    // Same rules as the server: up to 4, each 10 characters or fewer, no "/", no repeats.
    const addPronoun = () => {
        const tag = pronounDraft.trim();
        if (!tag || pronouns.length >= MAX_PRONOUNS) return;
        if (tag.includes("/")) {
            setPronounError("Add each pronoun on its own, without “/”.");
            return;
        }
        setPronounDraft("");
        setPronounError(null);
        if (pronouns.some((p) => p.toLowerCase() === tag.toLowerCase())) return;
        setPronouns([...pronouns, tag]);
    };
    const [originalEmail, setOriginalEmail] = useState("");
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [photo, setPhoto] = useState(info.profile_picture || null);
    const [toast, setToast] = useState(null);
    const set = (k) => (v) => setForm((f) => ({...f, [k]: v}));

    useEffect(() => {
        context.getUserEmail().then((e) => {
            if (e) {
                setOriginalEmail(e);
                setForm((f) => ({...f, email: e}));
            }
        });
    }, []);

    const pickPhoto = async () => {
        const {status} = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== "granted") {
            Alert.alert("Allow photo access", "Thrive needs access to your photos to change your picture.");
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 1,
        });
        if (result.canceled) return;
        const response = await context.uploadProfilePicture(result.assets[0].uri);
        if (response?.profile_picture) {
            setPhoto(response.profile_picture);
            context.getUserMeta();
            setToast("Photo updated");
        } else {
            Alert.alert("Couldn’t upload photo", response?.error || "Try a smaller image (under 1 MB).");
        }
    };

    const save = async () => {
        const next = {};
        if (!form.first.trim()) next.first = "Required";
        if (!form.last.trim()) next.last = "Required";
        if (!form.username.trim()) next.username = "Required";
        if (form.phone && !/^\d{10}$/.test(form.phone)) next.phone = "Use a 10-digit number";
        setErrors(next);
        if (Object.keys(next).length) return;

        setSaving(true);
        const problems = [];
        let emailSent = false;
        try {
            if (form.first !== (info.firstname || "") || form.last !== (info.lastname || "")) {
                const r = await context.setDisplayName(form.first.trim(), form.last.trim());
                if (r?.error) problems.push(r.error);
            }
            if (form.username.trim() !== context.username) {
                const r = await context.setUsername(form.username.trim());
                if (r?.error) problems.push(r.error);
            }
            if (form.bio !== (info.bio || "")) {
                const r = await context.setBio(form.bio);
                if (!r) problems.push("Couldn’t save your bio. Check your connection and try again.");
                else if (r.error) problems.push(r.error);
            }
            if (pronouns.join("\n") !== (Array.isArray(info.pronouns) ? info.pronouns : []).join("\n")) {
                const r = await context.setPronouns(pronouns);
                if (!r) problems.push("Couldn’t save your pronouns. Check your connection and try again.");
                else if (r.error) problems.push(r.error);
            }
            if (form.phone !== phone && form.phone) await context.setUserNumber(form.phone);
            if (form.email.trim() && form.email.trim() !== originalEmail) {
                const r = await context.requestEmailChange(form.email.trim());
                if (r?.error) problems.push(r.error);
                else emailSent = true;
            }
            await context.getUserMeta();
        } catch (e) {
            problems.push("Something went wrong. Please try again.");
        } finally {
            setSaving(false);
        }
        if (problems.length) {
            Alert.alert("Some changes weren’t saved", problems.join("\n"));
        } else {
            if (emailSent) Alert.alert("Check your email", "We sent a link to confirm your new email.");
            navigation.goBack();
        }
    };

    return (
        <Screen
            scroll
            keyboard
            header={<NavBar title="Edit profile" onBack={() => navigation.goBack()}
                            right={<Pressable onPress={save} disabled={saving} hitSlop={10} accessibilityRole="button"
                                              style={{width: 42, alignItems: "flex-end"}}>
                                <Txt variant="smallStrong" color={saving ? colors.muted : colors.accent}>Save</Txt>
                            </Pressable>}/>}
            overlay={<Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>}
            contentStyle={{gap: 16}}
        >
            <View style={{alignItems: "center", gap: 4}}>
                <Avatar uri={photo} size={80} initials={initialsFor(form.first, form.last, form.username)}/>
                <Button small inline variant="ghost" icon="camera" title="Change photo" onPress={pickPhoto}/>
            </View>
            <View style={{flexDirection: "row", gap: 10}}>
                <Field label="First name" value={form.first} onChangeText={set("first")} error={errors.first}
                       style={{flex: 1}} autoComplete="given-name"/>
                <Field label="Last name" value={form.last} onChangeText={set("last")} error={errors.last}
                       style={{flex: 1}} autoComplete="family-name"/>
            </View>
            <Field label="Username" value={form.username} onChangeText={set("username")} error={errors.username}
                   autoCapitalize="none" autoCorrect={false}
                   trailing={<Txt color={colors.muted}>@</Txt>}/>
            <View style={{gap: 8}}>
                <Txt variant="small" color={colors.ink2}>Pronouns</Txt>
                {pronouns.length ? (
                    <View style={{flexDirection: "row", flexWrap: "wrap", gap: 8}}>
                        {pronouns.map((p) => (
                            <View key={p} style={{flexDirection: "row", alignItems: "center", gap: 6, height: 34,
                                paddingLeft: 13, paddingRight: 6, borderRadius: 17, backgroundColor: colors.sunken}}>
                                <Txt variant="small">{p}</Txt>
                                <Pressable onPress={() => setPronouns(pronouns.filter((x) => x !== p))} hitSlop={8}
                                           accessibilityRole="button" accessibilityLabel={`Remove ${p}`}
                                           style={{width: 22, height: 22, borderRadius: 11, alignItems: "center",
                                               justifyContent: "center"}}>
                                    <Icon name="x" size={12} color={colors.ink2}/>
                                </Pressable>
                            </View>
                        ))}
                    </View>
                ) : null}
                <Field value={pronounDraft} onChangeText={(v) => {
                    setPronounDraft(v);
                    setPronounError(null);
                }} onSubmitEditing={addPronoun} blurOnSubmit={false} returnKeyType="done" autoCapitalize="none"
                       autoCorrect={false} maxLength={MAX_PRONOUN_LENGTH} editable={pronouns.length < MAX_PRONOUNS}
                       accessibilityLabel="New pronoun" error={pronounError}
                       placeholder={pronouns.length >= MAX_PRONOUNS ? "That’s the most you can add (4)" : "Add one, e.g. they"}
                       helper={pronouns.length ? null : "Optional. Shown next to your username."}
                       trailing={pronounDraft.trim() && pronouns.length < MAX_PRONOUNS ? (
                           <Pressable onPress={addPronoun} hitSlop={8} accessibilityRole="button"
                                      accessibilityLabel="Add pronoun">
                               <Txt variant="smallStrong" color={colors.accent}>Add</Txt>
                           </Pressable>
                       ) : null}/>
            </View>
            <Field label="Bio" value={form.bio} onChangeText={set("bio")} multiline placeholder="Tell your buddies about yourself"
                   maxLength={MAX_BIO_LENGTH} helper={`${form.bio.length} / ${MAX_BIO_LENGTH}`}
                   helperColor={colors.muted}/>
            <Field label="Email" value={form.email} onChangeText={set("email")} keyboardType="email-address"
                   autoCapitalize="none" helper="We’ll send a link to confirm a new email."/>
            <Field label="Phone number" value={form.phone} onChangeText={(v) => set("phone")(v.replace(/[^\d]/g, ""))}
                   keyboardType="number-pad" maxLength={10} error={errors.phone}
                   helper="Optional."/>
            <Button title="Save changes" loading={saving} onPress={save} style={{marginTop: 4}}/>
        </Screen>
    );
};

const ProfileScreen = ({navigation, route}) => {
    const username = route.params?.username;
    return username
        ? <BuddyProfile navigation={navigation} username={username}/>
        : <EditProfile navigation={navigation}/>;
};

export default ProfileScreen;
