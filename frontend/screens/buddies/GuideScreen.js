import React, {useContext, useEffect, useRef, useState} from "react";
import {ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, TextInput, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {Chip, Icon, IconButton, IconWell, Screen, Sheet, Txt, colors, radius, type} from "../../ui";

// Thrive guide (Figma: 05 Buddies → Thrive guide). The AI chatbot, restyled as a calm chat
// with suggested questions so people know what to ask.

const SUGGESTIONS = ["How do streaks work?", "A quest for stress", "How do I add a buddy?"];

// The server prepends a generic welcome to every history; the screen shows its own greeting instead.
const isServerWelcome = (msg, index) =>
    index === 0 && msg?.role === "assistant" && /welcome to thrive/i.test(msg?.content || "");

const Bubble = ({mine, children}) => (
    <View style={[styles.bubble, mine ? styles.sent : styles.received]}>
        {typeof children === "string" ? (
            <Txt color={mine ? colors.onInk : colors.ink}>{children}</Txt>
        ) : children}
    </View>
);

const GuideScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [thinking, setThinking] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const scrollRef = useRef(null);

    const first = context.userInfo?.firstname;
    const greeting = `Hi${first ? ` ${first}` : " there"}. I can help you find a quest, explain how something works, ` +
        "or suggest one for how you’re feeling.";

    useEffect(() => {
        context.getAllAIChatbotMessages()
            .then((history) => {
                if (!Array.isArray(history)) return;
                setMessages(history.filter((m, i) => !isServerWelcome(m, i))
                    .map((m) => ({role: m.role === "user" ? "user" : "assistant", content: m.content})));
            })
            .catch((e) => console.log("Thrive guide history failed", e));
    }, []);

    const send = async (raw) => {
        const content = (raw ?? text).trim();
        if (!content || thinking) return;
        setText("");
        setMessages((list) => [...list, {role: "user", content}]);
        setThinking(true);
        try {
            const result = await context.sendAIChatbotMessage(content);
            const reply = result?.response;
            setMessages((list) => [...list, {
                role: "assistant",
                content: reply || "Sorry, I couldn’t answer that just now. Please try again.",
                failed: !reply,
            }]);
        } catch (e) {
            setMessages((list) => [...list, {
                role: "assistant", content: "Sorry, I couldn’t answer that just now. Please try again.", failed: true,
            }]);
        } finally {
            setThinking(false);
        }
    };

    const clearHistory = () => {
        setMenuOpen(false);
        Alert.alert("Clear chat history?", "This removes your conversation with the Thrive guide.", [
            {text: "Cancel", style: "cancel"},
            {
                text: "Clear", style: "destructive", onPress: async () => {
                    const result = await context.clearAIChatbotMessages();
                    if (result?.success) setMessages([]);
                    else Alert.alert("Couldn’t clear the chat", result?.error || "Please try again.");
                },
            },
        ]);
    };

    const canSend = text.trim().length > 0 && !thinking;

    return (
        <Screen
            keyboard
            padded={false}
            header={(
                <View style={styles.bar}>
                    <IconButton icon="arrow-left" accessibilityLabel="Back" onPress={() => navigation.goBack()}/>
                    <View style={styles.avatar}>
                        <Icon name="sparkle" size={18} color={colors.onInk} weight="fill"/>
                    </View>
                    <View style={{flex: 1}}>
                        <Txt variant="bodyStrong" numberOfLines={1}>Thrive guide</Txt>
                        <Txt variant="caption" color={colors.ink2} numberOfLines={1}>Answers questions about the app</Txt>
                    </View>
                    <IconButton icon="dots-three" accessibilityLabel="More options" onPress={() => setMenuOpen(true)}/>
                </View>
            )}
            footer={(
                <View style={styles.composer}>
                    <TextInput
                        value={text}
                        onChangeText={setText}
                        placeholder="Ask the guide"
                        placeholderTextColor={colors.muted}
                        selectionColor={colors.accent}
                        style={[type.body, styles.input]}
                        returnKeyType="send"
                        onSubmitEditing={() => send()}
                        accessibilityLabel="Message the Thrive guide"
                    />
                    <Pressable onPress={() => send()} disabled={!canSend} accessibilityRole="button"
                               accessibilityLabel="Send" accessibilityState={{disabled: !canSend}}
                               style={({pressed}) => [styles.send, {opacity: !canSend ? 0.45 : pressed ? 0.8 : 1}]}>
                        <Icon name="paper-plane-tilt" size={20} color={colors.onInk}/>
                    </Pressable>
                </View>
            )}
        >
            <ScrollView
                ref={scrollRef}
                style={{flex: 1}}
                contentContainerStyle={styles.thread}
                keyboardShouldPersistTaps="handled"
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({animated: true})}
            >
                <Bubble>{greeting}</Bubble>
                <View style={styles.chips}>
                    {SUGGESTIONS.map((q) => (
                        <Chip key={q} small label={q} accessibilityRole="button" onPress={() => send(q)}/>
                    ))}
                </View>
                {messages.map((m, i) => (
                    <Bubble key={i} mine={m.role === "user"}>{m.content}</Bubble>
                ))}
                {thinking ? (
                    <Bubble>
                        <ActivityIndicator color={colors.ink2} accessibilityLabel="The guide is replying"/>
                    </Bubble>
                ) : null}
            </ScrollView>

            <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)} gap={6}>
                <Pressable onPress={clearHistory} accessibilityRole="button"
                           style={({pressed}) => [styles.menuRow, {opacity: pressed ? 0.6 : 1}]}>
                    <IconWell icon="trash" color={colors.danger} bg={colors.dangerTint}/>
                    <Txt variant="bodyStrong" color={colors.danger}>Clear chat history</Txt>
                </Pressable>
            </Sheet>
        </Screen>
    );
};

const styles = StyleSheet.create({
    bar: {height: 64, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20},
    avatar: {width: 40, height: 40, borderRadius: 20, backgroundColor: colors.ink, alignItems: "center",
        justifyContent: "center"},
    thread: {paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, gap: 10},
    bubble: {maxWidth: "82%", paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.card},
    received: {alignSelf: "flex-start", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line},
    sent: {alignSelf: "flex-end", backgroundColor: colors.ink},
    chips: {flexDirection: "row", flexWrap: "wrap", gap: 8},
    // Full-width hairline above the composer, as in Figma (cancels the footer's side padding).
    composer: {flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: -24, marginTop: -12,
        paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line},
    input: {flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 17, paddingVertical: 0,
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong, color: colors.ink},
    send: {width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: "center",
        justifyContent: "center"},
    menuRow: {flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10},
});

export default GuideScreen;
