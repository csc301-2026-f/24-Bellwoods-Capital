import React, {useEffect, useRef, useState} from "react";
import {
    Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View,
} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {colors, space} from "../theme/tokens";
import Icon from "./Icon";
import {IconButton, Txt} from "./components";
import {useReduceMotion} from "./motion";

/**
 * A full screen on the canvas background.
 * - header: rendered above the content (usually a NavBar), below the status bar
 * - footer: pinned to the bottom (buttons), above the home indicator
 * - scroll: wraps content in a ScrollView
 * - tab: true when a tab bar sits below the screen, so no bottom inset is added
 * - overlay: absolutely positioned elements (toasts) drawn over everything
 */
export const Screen = ({
    children, header, footer, scroll = false, padded = true, tab = false, bg = colors.canvas,
    contentStyle, keyboard = false, refreshControl, scrollRef, topInset = true, overlay,
}) => {
    const insets = useSafeAreaInsets();
    const pad = padded ? {paddingHorizontal: space.screen} : null;
    const body = scroll ? (
        <ScrollView
            ref={scrollRef}
            style={{flex: 1}}
            contentContainerStyle={[pad, {paddingTop: 8, paddingBottom: 32}, contentStyle]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={refreshControl}
        >
            {children}
        </ScrollView>
    ) : (
        <View style={[{flex: 1, paddingTop: 8}, pad, contentStyle]}>{children}</View>
    );
    const inner = (
        <>
            {header}
            {body}
            {footer ? (
                <View style={{paddingHorizontal: space.screen, paddingTop: 12,
                    paddingBottom: tab ? 12 : Math.max(insets.bottom, 16) + 4, gap: 12}}>
                    {footer}
                </View>
            ) : !tab ? <View style={{height: insets.bottom}}/> : null}
        </>
    );
    return (
        <View style={{flex: 1, backgroundColor: bg, paddingTop: topInset ? insets.top : 0}}>
            {keyboard ? (
                <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                    {inner}
                </KeyboardAvoidingView>
            ) : inner}
            {overlay}
        </View>
    );
};

/** Top bar with a back (or close) button, centred title, and an optional right element. */
export const NavBar = ({title, onBack, backIcon = "arrow-left", right, style}) => (
    <View style={[styles.nav, style]}>
        {onBack ? <IconButton icon={backIcon} onPress={onBack} accessibilityLabel="Back"/> : <View style={{width: 42}}/>}
        <Txt variant="bodyStrong" align="center" style={{flex: 1}} numberOfLines={1} accessibilityRole="header">{title}</Txt>
        {right || <View style={{width: 42}}/>}
    </View>
);

/** Large screen title row used on tab roots ("Explore", "Buddies"). */
export const TitleRow = ({title, right}) => (
    <View style={{flexDirection: "row", alignItems: "center", marginBottom: 14}}>
        <Txt variant="title" style={{flex: 1}} accessibilityRole="header">{title}</Txt>
        {right}
    </View>
);

/** Bottom sheet over a scrim. Tapping the scrim closes it. */
/**
 * A bottom sheet over a dimmed screen. It slides up from just below the screen edge (its measured height),
 * easing out so it settles without a bounce, and slides back down before it unmounts. `onClosed` runs once
 * it's fully down, e.g. to bring it back up with new content.
 */
export const Sheet = ({visible, onClose, onClosed, children, gap = 14}) => {
    const insets = useSafeAreaInsets();
    const reduce = useReduceMotion();
    const [mounted, setMounted] = useState(visible);
    const [height, setHeight] = useState(0);
    // Android shows a Modal in its own window, a moment after it mounts. Sliding before that window is on screen
    // would play most of the slide where nobody can see it, so it waits for both the window and the first layout.
    const [windowShown, setWindowShown] = useState(false);
    const t = useRef(new Animated.Value(0)).current;
    const closedRef = useRef(onClosed);
    closedRef.current = onClosed;
    useEffect(() => {
        if (visible) {
            setMounted(true);
            if (height && windowShown) open();
        } else if (mounted) {
            Animated.timing(t, {toValue: 0, duration: reduce ? 0 : 220, easing: SHEET_EASE_IN, useNativeDriver: true})
                .start(({finished}) => {
                    if (!finished) return;
                    setMounted(false);
                    setHeight(0);
                    setWindowShown(false);
                    closedRef.current?.();
                });
        }
    }, [visible]);
    useEffect(() => {
        if (visible && height && windowShown) open();
    }, [height, windowShown]);
    // In case a platform never reports the window as shown, slide anyway shortly after the first layout.
    useEffect(() => {
        if (!height || windowShown) return undefined;
        const fallback = setTimeout(() => setWindowShown(true), 250);
        return () => clearTimeout(fallback);
    }, [height, windowShown]);
    const open = () => Animated.timing(t, {toValue: 1, duration: reduce ? 0 : 320, easing: SHEET_EASE_OUT,
        useNativeDriver: true}).start();
    if (!mounted) return null;
    return (
        <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent
               onShow={() => setWindowShown(true)}>
            <View style={{flex: 1, justifyContent: "flex-end"}}>
                <Animated.View style={[StyleSheet.absoluteFill, {backgroundColor: colors.scrim, opacity: t}]}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close"/>
                </Animated.View>
                <Animated.View accessibilityViewIsModal
                               onLayout={(e) => {
                                   if (!height) setHeight(e.nativeEvent.layout.height);
                               }}
                               style={[styles.sheet, {paddingBottom: Math.max(insets.bottom, 16) + 8,
                                   opacity: reduce ? t : (height ? 1 : 0),
                                   transform: [{translateY: t.interpolate({inputRange: [0, 1],
                                       outputRange: [reduce ? 0 : (height || 600) + 24, 0]})}]}]}>
                    <View style={styles.grab}/>
                    <View style={{gap}}>{children}</View>
                </Animated.View>
            </View>
        </Modal>
    );
};

// Decelerates into place, and accelerates away, like the system sheets.
const SHEET_EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
const SHEET_EASE_IN = Easing.bezier(0.4, 0, 1, 1);

export const Toast = ({visible, text, onHide, duration, bottom = 24, action}) => {
    const opacity = useRef(new Animated.Value(0)).current;
    const wait = duration ?? (action ? 4000 : 2600);
    useEffect(() => {
        if (!visible) return;
        Animated.timing(opacity, {toValue: 1, duration: 180, useNativeDriver: true}).start();
        const t = setTimeout(() => {
            Animated.timing(opacity, {toValue: 0, duration: 180, useNativeDriver: true}).start(() => onHide?.());
        }, wait);
        return () => clearTimeout(t);
    }, [visible, text]);
    if (!visible) return null;
    return (
        <Animated.View pointerEvents={action ? "box-none" : "none"} accessibilityLiveRegion="polite"
                       accessibilityRole="alert" style={[styles.toast, {bottom, opacity,
            transform: [{translateY: opacity.interpolate({inputRange: [0, 1], outputRange: [12, 0]})}]}]}>
            <Icon name="check-circle" size={20} color={colors.accentTint} weight="fill"/>
            <Txt variant="small" color={colors.onInk} style={{flex: 1}}>{text}</Txt>
            {action ? (
                <Pressable onPress={action.onPress} hitSlop={12} accessibilityRole="button">
                    <Txt variant="smallStrong" color={colors.accentTint}>{action.label}</Txt>
                </Pressable>
            ) : null}
        </Animated.View>
    );
};

/** Seven circles for the last seven days: done, today (pending), or empty. */
export const StreakWeek = ({days}) => (
    <View style={{flexDirection: "row", justifyContent: "space-between"}}>
        {days.map((d, i) => (
            <View key={i} style={{alignItems: "center", gap: 6}}>
                <Txt variant="micro" color={d.today ? colors.ink : colors.muted}>{d.label}</Txt>
                {d.done ? (
                    <View style={[styles.day, {backgroundColor: colors.accent}]}>
                        <Icon name="check" size={14} color={colors.onInk} weight="bold"/>
                    </View>
                ) : d.today ? (
                    <View style={[styles.day, {borderWidth: 1.5, borderColor: colors.accent, borderStyle: "dashed"}]}/>
                ) : (
                    <View style={[styles.day, {backgroundColor: colors.sunken}]}/>
                )}
            </View>
        ))}
    </View>
);

const styles = StyleSheet.create({
    nav: {height: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20},
    sheet: {backgroundColor: colors.canvas, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 10,
        paddingHorizontal: space.screen, maxHeight: "92%"},
    grab: {width: 38, height: 5, borderRadius: 3, backgroundColor: colors.lineStrong, alignSelf: "center",
        marginBottom: 18},
    toast: {position: "absolute", left: space.screen, right: space.screen, flexDirection: "row", alignItems: "center",
        gap: 10, padding: 14, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.ink},
    day: {width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center"},
});
