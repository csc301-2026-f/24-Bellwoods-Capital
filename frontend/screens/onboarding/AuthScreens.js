import React, {useContext, useEffect, useRef, useState} from "react";
import {Linking, Platform, Pressable, View} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {NetworkContext} from "../../contexts/Networking";
import GoogleSignInButton from "../../components/GoogleSignInButton";
import AppleSignInButton from "../../components/AppleSignInButton";
import {
    Button, Checkbox, Field, IconButton, IconWell, Illustration, NavBar, Screen, Steps, Txt, colors,
} from "../../ui";

// "Remember me" keeps the last username or email that signed in (never the password).
export const REMEMBERED_SIGN_IN_KEY = "rememberedSignIn";
const LEGACY_KEYS = {username: "user", password: "pw", option: "option"};

/** The remembered sign-in, moving over a username saved by older versions and deleting their saved password. */
export const loadRememberedSignIn = async () => {
    try {
        await AsyncStorage.removeItem(LEGACY_KEYS.password);
        let remembered = await AsyncStorage.getItem(REMEMBERED_SIGN_IN_KEY);
        if (remembered === null) {
            remembered = await AsyncStorage.getItem(LEGACY_KEYS.username);
            if (remembered !== null) await AsyncStorage.setItem(REMEMBERED_SIGN_IN_KEY, remembered);
        }
        await AsyncStorage.multiRemove([LEGACY_KEYS.username, LEGACY_KEYS.option]);
        return remembered || "";
    } catch (e) {
        return "";
    }
};

/** "or", then Continue with Google and (on iPhone) Continue with Apple. Each hides itself when unavailable. */
const SocialSignIn = () => (
    <View style={{gap: 12, marginTop: 4}}>
        <GoogleSignInButton showDivider/>
        {Platform.OS === "ios" ? <AppleSignInButton/> : null}
    </View>
);

const LogInLink = ({navigation}) => (
    <Pressable onPress={() => navigation.navigate("LogIn")} hitSlop={10} accessibilityRole="button"
               style={{flexDirection: "row", gap: 4, alignSelf: "center"}}>
        <Txt variant="small" color={colors.ink2}>Have an account?</Txt>
        <Txt variant="smallStrong">Log in</Txt>
    </Pressable>
);

/** Back arrow, step bar and an optional Skip, used across sign-up and setup. */
export const StepBar = ({onBack, step, of, onSkip}) => (
    <View style={{height: 56, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 20}}>
        {onBack ? <IconButton icon="arrow-left" plain size={32} onPress={onBack} accessibilityLabel="Back"/> : null}
        {of ? <Steps current={step} of={of}/> : <View style={{flex: 1}}/>}
        {onSkip ? (
            <Pressable onPress={onSkip} hitSlop={10} accessibilityRole="button">
                <Txt variant="smallStrong" color={colors.ink2}>Skip</Txt>
            </Pressable>
        ) : null}
    </View>
);

// ---------- Splash ----------

export const Splash = () => (
    <View style={{flex: 1, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", gap: 14}}>
        <View style={{width: 34, height: 34, borderRadius: 17, backgroundColor: "#D9A55C"}}/>
        <Txt variant="numeral" color={colors.onInk}>thrive</Txt>
    </View>
);

// ---------- Welcome ----------

export const Welcome = ({navigation}) => {
    const insets = useSafeAreaInsets();
    return (
        <View style={{flex: 1, backgroundColor: colors.canvas}}>
            <View style={{flex: 1, maxHeight: 500}}>
                <Illustration name="hero" height="100%"/>
                <View style={{position: "absolute", top: insets.top + 16, left: 24, flexDirection: "row",
                    alignItems: "center", gap: 8}}>
                    <View style={{width: 14, height: 14, borderRadius: 7, backgroundColor: colors.ink}}/>
                    <Txt variant="cardTitle">thrive</Txt>
                </View>
            </View>
            <View style={{flex: 1, paddingHorizontal: 24, paddingTop: 32, gap: 12}}>
                <Txt variant="display">Small quests for happier days.</Txt>
                <Txt color={colors.ink2}>One short, science-backed activity a day. Better with a friend.</Txt>
            </View>
            <View style={{paddingHorizontal: 24, paddingBottom: Math.max(insets.bottom, 16) + 4, gap: 16,
                alignItems: "center"}}>
                <Button title="Get started" onPress={() => navigation.navigate("HowItWorks")} testID="get-started"/>
                <Pressable onPress={() => navigation.navigate("LogIn")} hitSlop={10} accessibilityRole="button"
                           style={{flexDirection: "row", gap: 4}}>
                    <Txt variant="small" color={colors.ink2}>Have an account?</Txt>
                    <Txt variant="smallStrong">Log in</Txt>
                </Pressable>
            </View>
        </View>
    );
};

// ---------- How it works ----------

const HOW = [
    ["gratitude", "One quest a day", "A five-minute activity grounded in positive psychology."],
    ["kindness", "Journeys build habits", "Themed series of quests, like Kindness or Better sleep."],
    ["relationships", "Buddies keep you going", "Share quests, compare streaks, and cheer each other on."],
];

export const HowItWorks = ({navigation}) => (
    <Screen
        header={<StepBar onBack={() => navigation.goBack()} onSkip={() => navigation.navigate("CreateAccount")}/>}
        footer={<Button title="Continue" onPress={() => navigation.navigate("CreateAccount")}/>}
        contentStyle={{gap: 28}}
    >
        <Txt variant="title">Here’s how Thrive works</Txt>
        {HOW.map(([art, title, body], i) => (
            <View key={title} style={{flexDirection: "row", gap: 16}}>
                <Illustration name={art} width={72} height={72} radius={18}/>
                <View style={{flex: 1, gap: 4}}>
                    <View style={{flexDirection: "row", gap: 8}}>
                        <Txt variant="cardTitle" color={colors.accent}>{i + 1}</Txt>
                        <Txt variant="cardTitle" style={{flex: 1}}>{title}</Txt>
                    </View>
                    <Txt variant="small" color={colors.ink2}>{body}</Txt>
                </View>
            </View>
        ))}
    </Screen>
);

// ---------- Create account ----------

const strength = (pw) => {
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
    if (pw.length >= 12 && /[A-Z]/.test(pw)) score += 1;
    return score;
};
const STRENGTH_TEXT = ["Use at least 8 characters.", "Okay. Add a number or symbol.",
    "Good. Add a number to make it strong.", "Strong password"];

export const CreateAccount = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const [first, setFirst] = useState("");
    const [last, setLast] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errors, setErrors] = useState({});
    const [checkingEmail, setCheckingEmail] = useState(false);
    const score = strength(password);

    useEffect(() => {
        if (!route?.params?.emailError) return;
        setErrors((current) => ({...current, email: route.params.emailError}));
        navigation.setParams?.({emailError: undefined});
    }, [navigation, route?.params?.emailError]);

    const validateEmail = (value) => (/^\S+@\S+\.\S+$/.test(value.trim())
        ? null
        : "Enter a valid email address");

    const clearEmailError = () => setErrors((current) => {
        if (!current.email) return current;
        const nextErrors = {...current};
        delete nextErrors.email;
        return nextErrors;
    });

    const next = async () => {
        const e = {};
        if (!first.trim()) e.first = "Enter your first name";
        const emailError = validateEmail(email);
        if (emailError) e.email = emailError;
        if (password.length < 8) e.password = "Use at least 8 characters";
        setErrors(e);
        if (Object.keys(e).length > 0) return;

        setCheckingEmail(true);
        const result = await context.checkEmailAvailability(email.trim());
        setCheckingEmail(false);
        if (result?.available === false) {
            setErrors((current) => ({...current, email: result.message || "An account is already registered with this email address."}));
            return;
        }
        navigation.navigate("Username", {first: first.trim(), last: last.trim(), email: email.trim(), password});
    };

    return (
        <Screen
            keyboard
            scroll
            header={<StepBar onBack={() => navigation.goBack()} step={1} of={2}/>}
            footer={(
                <>
                    <Button title="Continue" onPress={next} loading={checkingEmail} testID="create-continue"/>
                    <Txt variant="caption" color={colors.muted} align="center">
                        By continuing, you agree to the Terms and Privacy Policy.
                    </Txt>
                    <LogInLink navigation={navigation}/>
                </>
            )}
            contentStyle={{gap: 16}}
        >
            <Txt variant="title">Create your account</Txt>
            <View style={{flexDirection: "row", gap: 12}}>
                <Field label="First name" value={first} onChangeText={setFirst} error={errors.first}
                       autoComplete="given-name" textContentType="givenName" style={{flex: 1}}/>
                <Field label="Last name" value={last} onChangeText={setLast} autoComplete="family-name"
                       textContentType="familyName" style={{flex: 1}}/>
            </View>
            <Field label="Email" value={email} onChangeText={(value) => {
                setEmail(value);
                clearEmailError();
            }} editable={!checkingEmail} onBlur={() => {
                const emailError = validateEmail(email);
                if (emailError) setErrors((current) => ({...current, email: emailError}));
            }} error={errors.email} placeholder="you@example.com"
                   keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress"/>
            <View style={{gap: 10}}>
                <Field label="Password" value={password} onChangeText={setPassword} error={errors.password} secure
                       autoCapitalize="none" textContentType="newPassword"/>
                {password ? (
                    <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                        <View style={{flexDirection: "row", gap: 4, width: 96}}>
                            {[0, 1, 2].map((i) => (
                                <View key={i} style={{flex: 1, height: 4, borderRadius: 2,
                                    backgroundColor: i < score ? colors.accent : colors.lineStrong}}/>
                            ))}
                        </View>
                        <Txt variant="caption" color={colors.ink2} style={{flex: 1}}>{STRENGTH_TEXT[score]}</Txt>
                    </View>
                ) : null}
            </View>
            <SocialSignIn/>
        </Screen>
    );
};

// ---------- Username (creates the account) ----------

export const Username = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const {first, last, email, password} = route.params;
    const base = `${first}${last}`.toLowerCase().replace(/[^a-z0-9._]/g, "");
    const [username, setUsername] = useState(base);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const suggestions = [`${first}.${last}`, `${first}_thrives`, `${last}.${first}`]
        .map((s) => s.toLowerCase().replace(/[^a-z0-9._]/g, ""))
        .filter((s) => s && s !== username && !s.startsWith(".") && !s.endsWith("."));

    const create = async () => {
        if (!/^[A-Za-z0-9._@+-]{3,30}$/.test(username)) {
            setError("Use 3 to 30 letters, numbers, dots, underscores, @ signs, plus signs or hyphens.");
            return;
        }
        setBusy(true);
        // The backend still requires age and sex, so blank values are sent, as the old sign-up did.
        const result = await context.signUp(username, password, email, first, last, -1, "", "", {quiet: true});
        setBusy(false);
        if (result?.ok) {
            navigation.navigate("ConfirmEmail", {email, username});
        } else if (result?.field === "email") {
            navigation.navigate("CreateAccount", {emailError: result.message});
        } else {
            setError(result?.message || "Something went wrong. Try again.");
        }
    };

    return (
        <Screen
            keyboard
            scroll
            header={<StepBar onBack={() => navigation.goBack()} step={2} of={2}/>}
            footer={(
                <>
                    <Button title="Create account" onPress={create} loading={busy} testID="create-account"/>
                    <LogInLink navigation={navigation}/>
                </>
            )}
            contentStyle={{gap: 10}}
        >
            <Txt variant="title">Pick a username</Txt>
            <Txt color={colors.ink2}>Buddies use this to find you.</Txt>
            <Field label="Username" value={username} onChangeText={(v) => {
                setUsername(v.trim());
                setError(null);
            }} error={error} autoCapitalize="none" autoCorrect={false} style={{marginTop: 14}}
                   textContentType="username"/>
            {suggestions.length ? (
                <View style={{gap: 10, marginTop: 10}}>
                    <Txt variant="caption" color={colors.ink2}>Or try one of these</Txt>
                    <View style={{flexDirection: "row", flexWrap: "wrap", gap: 8}}>
                        {suggestions.map((s) => (
                            <Pressable key={s} onPress={() => setUsername(s)}
                                       style={{height: 36, borderRadius: 12, paddingHorizontal: 13, borderWidth: 1,
                                           borderColor: colors.lineStrong, justifyContent: "center"}}>
                                <Txt variant="small">@{s}</Txt>
                            </Pressable>
                        ))}
                    </View>
                </View>
            ) : null}
        </Screen>
    );
};

// ---------- Confirm email ----------

const CheckInbox = ({title, body, onBack, footer}) => (
    <Screen header={<NavBar onBack={onBack}/>} footer={footer}
            contentStyle={{alignItems: "center", justifyContent: "center", gap: 14, paddingBottom: 60}}>
        <IconWell icon="envelope-simple" size={96} color={colors.accent} bg={colors.accentTint}/>
        <Txt variant="title" align="center" style={{marginTop: 10}}>{title}</Txt>
        <Txt color={colors.ink2} align="center" style={{maxWidth: 300}}>{body}</Txt>
    </Screen>
);

const openMail = () => Linking.openURL("message://").catch(() => Linking.openURL("mailto:"));

export const ConfirmEmail = ({navigation, route}) => (
    <CheckInbox
        title="Confirm your email"
        body={`We sent a link to ${route.params?.email}. Tap it to activate your account, then come back and log in.`}
        onBack={() => navigation.goBack()}
        footer={(
            <>
                <Button title="Open email app" onPress={openMail}/>
                <Button title="Go to log in" variant="ghost"
                        onPress={() => navigation.navigate("LogIn", {username: route.params?.username})}/>
            </>
        )}
    />
);

// ---------- Log in ----------

export const LogIn = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const [username, setUsername] = useState(route.params?.username || "");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const passwordRef = useRef(null);

    useEffect(() => {
        // Fill in the last remembered username or email, unless sign-up just passed one in.
        if (route.params?.username) return;
        loadRememberedSignIn().then((v) => v && setUsername((current) => current || v));
    }, []);

    const submit = async () => {
        if (busy) return;
        const identifier = username.trim();
        if (!identifier || !password) {
            setError({field: !identifier ? "username" : "password", text: "Fill in both fields."});
            return;
        }
        setBusy(true);
        const result = await context.signIn(identifier, password, {quiet: true});
        setBusy(false);
        if (result === "ok") {
            // Only remember a sign-in the server accepted.
            try {
                if (remember) await AsyncStorage.setItem(REMEMBERED_SIGN_IN_KEY, identifier);
                else await AsyncStorage.removeItem(REMEMBERED_SIGN_IN_KEY);
            } catch (e) {
                // Remembering is a convenience; ignore storage errors.
            }
        }
        if (result === "wrong") setError({field: "password", text: "That username or email and password don’t match. Try again or reset it."});
        else if (result === "inactive") setError({field: "username", text: "Confirm your email first. Check your inbox for the link."});
        else if (result === "network") setError({field: "password", text: "Couldn’t reach Thrive. Check your connection."});
    };

    return (
        <Screen
            keyboard
            scroll
            header={<NavBar onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}/>}
            footer={(
                <>
                    <Button title="Log in" onPress={submit} loading={busy} testID="log-in"/>
                    <Pressable onPress={() => navigation.navigate("CreateAccount")} hitSlop={10}
                               style={{flexDirection: "row", gap: 4, alignSelf: "center"}}>
                        <Txt variant="small" color={colors.ink2}>New to Thrive?</Txt>
                        <Txt variant="smallStrong">Create an account</Txt>
                    </Pressable>
                </>
            )}
            contentStyle={{gap: 16}}
        >
            <View style={{gap: 8}}>
                <Txt variant="title">Welcome back</Txt>
                <Txt color={colors.ink2}>Log in to keep your streak going.</Txt>
            </View>
            <Field label="Username or email" value={username} autoCapitalize="none" autoCorrect={false}
                   textContentType="username" returnKeyType="next" testID="username"
                   onSubmitEditing={() => passwordRef.current?.focus()}
                   error={error?.field === "username" ? error.text : null}
                   onChangeText={(v) => {
                       setUsername(v);
                       setError(null);
                   }}/>
            <Field label="Password" value={password} secure autoCapitalize="none" textContentType="password"
                   ref={passwordRef} returnKeyType="go" onSubmitEditing={submit} testID="password"
                   error={error?.field === "password" ? error.text : null}
                   onChangeText={(v) => {
                       setPassword(v);
                       setError(null);
                   }}/>
            <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                <Pressable onPress={() => setRemember(!remember)} style={{flexDirection: "row", alignItems: "center",
                    gap: 10, flex: 1}} accessibilityRole="checkbox" accessibilityState={{checked: remember}}>
                    <Checkbox checked={remember}/>
                    <Txt variant="small">Remember me</Txt>
                </Pressable>
                <Pressable onPress={() => navigation.navigate("ForgotPassword")} hitSlop={10}>
                    <Txt variant="smallStrong">Forgot password?</Txt>
                </Pressable>
            </View>
            <SocialSignIn/>
        </Screen>
    );
};

// ---------- Forgot password ----------

export const ForgotPassword = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [email, setEmail] = useState("");
    const [error, setError] = useState(null);
    const [sent, setSent] = useState(false);
    const [busy, setBusy] = useState(false);

    const send = async () => {
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
            setError("Enter the email on your account.");
            return;
        }
        setBusy(true);
        await context.forgotPassword(email.trim(), {quiet: true});
        setBusy(false);
        setSent(true);
    };

    if (sent) {
        return (
            <CheckInbox
                title="Check your email"
                body={`If ${email.trim()} has an account, we sent a link to reset its password.`}
                onBack={() => setSent(false)}
                footer={(
                    <>
                        <Button title="Open email app" onPress={openMail}/>
                        <Button title="Back to log in" variant="ghost" onPress={() => navigation.navigate("LogIn")}/>
                    </>
                )}
            />
        );
    }

    return (
        <Screen keyboard header={<NavBar onBack={() => navigation.goBack()}/>}
                footer={<Button title="Send reset link" onPress={send} loading={busy}/>} contentStyle={{gap: 16}}>
            <View style={{gap: 8}}>
                <Txt variant="title">Reset your password</Txt>
                <Txt color={colors.ink2}>Enter the email on your account and we’ll send you a link to reset it.</Txt>
            </View>
            <Field label="Email" value={email} autoFocus keyboardType="email-address" autoCapitalize="none"
                   textContentType="emailAddress" error={error} onChangeText={(v) => {
                       setEmail(v);
                       setError(null);
                   }}/>
        </Screen>
    );
};

