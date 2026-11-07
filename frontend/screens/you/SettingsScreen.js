import React, {useContext, useEffect, useState} from "react";
import {Alert, Pressable, View} from "react-native";
import TimePicker from "../../ui/TimePicker";
import {NetworkContext} from "../../contexts/Networking";
import {Card, Divider, ListRow, NavBar, Screen, Toast, Toggle, Txt, colors} from "../../ui";

const toDate = (hms) => {
    const [h, m] = (hms || "09:00:00").split(":").map(Number);
    const d = new Date();
    d.setHours(h || 0, m || 0, 0, 0);
    return d;
};
const toHms = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:00`;
const label = (hms) => toDate(hms).toLocaleTimeString("en-US", {hour: "numeric", minute: "2-digit"}).toLowerCase();

/** Settings (Figma: 06 Settings): streak reminder, account and log out. */
const SettingsScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [settings, setSettings] = useState(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [email, setEmail] = useState("");
    const [toast, setToast] = useState(null);
    // The value being saved, so the switch shows it right away and can't be flipped again until it's done.
    const [privacySaving, setPrivacySaving] = useState(null);

    useEffect(() => {
        (async () => {
            const [s, e] = await Promise.all([context.getStreakReminderSettings(), context.getUserEmail()]);
            setSettings(s || {enabled: true, time: "09:00:00"});
            setEmail(e || "");
        })();
        context.getUserMeta();
    }, []);

    const save = async (change) => {
        const prev = settings;
        setSettings({...settings, ...change});
        const result = await context.setStreakReminderSettings(change);
        if (!result) {
            setSettings(prev);
            setToast("Couldn’t save. Try again.");
        }
    };

    const setPrivate = async (isPrivate) => {
        if (privacySaving !== null) return;
        setPrivacySaving(isPrivate);
        const result = await context.setProfilePrivacy(isPrivate);
        setPrivacySaving(null);
        if (!result) setToast("Couldn’t update your privacy setting. Check your connection and try again.");
        else if (result.error) setToast(result.error);
    };

    const resetPassword = () => {
        if (!email) return;
        Alert.alert("Reset your password?", `We’ll send a reset link to ${email}.`, [
            {text: "Cancel", style: "cancel"},
            {text: "Send link", onPress: async () => {
                const ok = await context.forgotPassword(email, {quiet: true});
                setToast(ok ? "Reset link sent. Check your email." : "Couldn’t send the link. Try again.");
            }},
        ]);
    };

    const deleteAccount = () => Alert.alert(
        "Delete your account?",
        "This permanently removes your quests, history and buddies. It can’t be undone.",
        [{text: "Cancel", style: "cancel"}, {text: "Delete", style: "destructive", onPress: () => context.deleteUser()}],
    );

    return (
        <Screen
            scroll
            header={<NavBar title="Settings" onBack={() => navigation.goBack()}/>}
            overlay={<Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>}
        >
            <Group label="Reminders">
                <ListRow title="Streak reminders"
                         right={<Toggle value={!!settings?.enabled} accessibilityLabel="Streak reminders"
                                        onValueChange={(v) => settings && save({enabled: v})}/>}/>
                <Divider/>
                <ListRow title="Reminder time" value={settings ? label(settings.time) : ""}
                         onPress={() => settings && setPickerOpen(true)}/>
            </Group>
            <Txt variant="caption" color={colors.ink2} style={{marginTop: 8, marginHorizontal: 4}}>
                Sent only if your streak would end tonight. Uses your phone’s time zone.
            </Txt>

            <Group label="Privacy">
                <ListRow title="Private profile"
                         right={<Toggle value={privacySaving ?? !!context.userInfo?.is_private}
                                        accessibilityLabel="Private profile"
                                        disabled={privacySaving !== null}
                                        onValueChange={setPrivate}/>}/>
            </Group>
            <Txt variant="caption" color={colors.ink2} style={{marginTop: 8, marginHorizontal: 4}}>
                Only your buddies can see your level, stats and achievements.
            </Txt>

            <Group label="Account">
                <ListRow title="Edit profile" onPress={() => navigation.navigate("Profile")}/>
                <Divider/>
                <ListRow title="Email" value={email}/>
                <Divider/>
                <ListRow title="Reset password" onPress={resetPassword}/>
            </Group>

            <Pressable onPress={() => context.signOut()} style={{alignItems: "center", padding: 16, marginTop: 16}}
                       accessibilityRole="button" testID="log-out">
                <Txt variant="bodyStrong" color={colors.danger}>Log out</Txt>
            </Pressable>
            <Pressable onPress={deleteAccount} style={{alignItems: "center", padding: 8}} accessibilityRole="button">
                <Txt variant="small" color={colors.ink2}>Delete account</Txt>
            </Pressable>

            <TimePicker
                visible={pickerOpen}
                value={toDate(settings?.time)}
                onConfirm={(d) => {
                    setPickerOpen(false);
                    save({time: toHms(d)});
                }}
                onCancel={() => setPickerOpen(false)}
            />
        </Screen>
    );
};

const Group = ({label: title, children}) => (
    <View>
        <Txt variant="captionStrong" color={colors.muted} style={{marginTop: 20, marginBottom: 8, marginHorizontal: 4}}>
            {title}
        </Txt>
        <Card style={{paddingHorizontal: 16}}>{children}</Card>
    </View>
);

export default SettingsScreen;
