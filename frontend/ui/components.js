import React, {useEffect, useRef, useState} from "react";
import {ActivityIndicator, Animated, Image, Pressable, StyleSheet, Text, TextInput, View} from "react-native";
import Svg, {Circle} from "react-native-svg";
import {categories, colors, radius, size, type} from "../theme/tokens";
import Icon from "./Icon";
import Illustration from "./Illustration";
import {PressScale, motion, usePop, useReduceMotion} from "./motion";

// ---------- Text ----------

/** Text in one of the Figma text styles (variant), defaulting to Body in ink. */
// Screen-reader users jump between headings, so the big serif styles announce themselves as headings.
const HEADING_VARIANTS = new Set(["display", "title", "heading"]);

export const Txt = ({variant = "body", color = colors.ink, align, style, children, ...rest}) => (
    <Text style={[type[variant], {color}, align && {textAlign: align}, style]}
          accessibilityRole={HEADING_VARIANTS.has(variant) ? "header" : undefined} {...rest}>
        {children}
    </Text>
);

// ---------- Buttons ----------

const BUTTON_STYLES = {
    primary: {bg: colors.ink, fg: colors.onInk},
    accent: {bg: colors.accent, fg: colors.onInk},
    secondary: {bg: "transparent", fg: colors.ink, border: colors.lineStrong},
    ghost: {bg: "transparent", fg: colors.ink},
    danger: {bg: colors.dangerTint, fg: colors.danger},
};

export const Button = ({
    title, onPress, variant = "primary", small = false, icon, loading = false, disabled = false,
    inline = false, style, testID, accessibilityLabel, accessibilityHint,
}) => {
    const s = BUTTON_STYLES[variant];
    const height = small ? size.buttonSmall : size.button;
    return (
        <PressScale
            testID={testID}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={accessibilityHint}
            accessibilityState={{disabled: disabled || loading, busy: loading}}
            onPress={disabled || loading ? undefined : onPress}
            disabled={disabled || loading}
            scaleTo={0.97}
            style={[{alignSelf: inline ? "flex-start" : "stretch"}, style]}
            contentStyle={({pressed}) => [
                styles.button,
                {
                    height,
                    borderRadius: small ? 12 : radius.button,
                    paddingHorizontal: small ? 16 : 24,
                    backgroundColor: disabled ? colors.sunken : s.bg,
                    borderWidth: s.border ? 1 : 0,
                    borderColor: s.border,
                    opacity: pressed && variant === "ghost" ? 0.6 : 1,
                },
            ]}
        >
            {loading ? (
                <ActivityIndicator color={s.fg}/>
            ) : (
                <>
                    {icon && <Icon name={icon} size={small ? 18 : 20} color={disabled ? colors.muted : s.fg}/>}
                    <Txt variant={small ? "smallStrong" : "bodyStrong"} color={disabled ? colors.muted : s.fg}>
                        {title}
                    </Txt>
                </>
            )}
        </PressScale>
    );
};

export const IconButton = ({icon, onPress, filled = false, plain = false, size: s = 42, iconSize = 20,
                               color = colors.ink, weight = "regular", accessibilityLabel, accessibilityHint,
                               accessibilityState, badge, style, radius = 14}) => {
    // Filling an icon (a heart, a bell) gives it a small pop.
    const pop = usePop(weight === "fill");
    return (
        <PressScale
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel || icon}
            accessibilityHint={accessibilityHint}
            accessibilityState={accessibilityState}
            hitSlop={6}
            scaleTo={0.9}
            style={style}
            contentStyle={({pressed}) => ({
                width: s, height: s, borderRadius: radius, alignItems: "center", justifyContent: "center",
                borderWidth: plain || filled ? 0 : 1, borderColor: colors.lineStrong,
                backgroundColor: filled ? colors.canvas : "transparent",
                opacity: pressed ? 0.7 : 1,
            })}
        >
            <Animated.View style={{transform: [{scale: pop}]}}>
                <Icon name={icon} size={iconSize} color={color} weight={weight}/>
            </Animated.View>
            {badge ? (
                <View style={styles.badge}>
                    <Txt variant="micro" color={colors.onInk}>{badge}</Txt>
                </View>
            ) : null}
        </PressScale>
    );
};

// ---------- Inputs ----------

/**
 * Size and position of a scroll bar thumb for a box showing `view` px of `content` px,
 * scrolled down by `offset` px. Null when everything fits (no bar needed).
 */
export const scrollThumb = (view, content, offset, minThumb = 24) => {
    if (!(view > 0) || !(content > view + 1)) return null;
    const height = Math.max(minThumb, Math.min(view, (view * view) / content));
    const progress = Math.min(1, Math.max(0, offset / (content - view)));
    return {height, top: progress * (view - height)};
};

export const Field = React.forwardRef(({
    label, value, onChangeText, placeholder, error, helper, helperColor = colors.ink2, secure = false,
    trailing, multiline = false, fixedHeight, style, inputStyle, autoFocus,
    onScroll, onContentSizeChange, onLayout, onFocus, onBlur, ...inputProps
}, ref) => {
    // fixedHeight (multiline only): the box stays this tall and its text scrolls inside it,
    // instead of growing with every line and swallowing the page's scroll gestures.
    const fixed = multiline && fixedHeight ? {height: fixedHeight, minHeight: undefined} : null;
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);
    // For the scroll bar on fixed-height boxes: visible height, text height, and scroll position.
    const [metrics, setMetrics] = useState({view: 0, content: 0, offset: 0});
    const track = (patch) => setMetrics((m) => ({...m, ...patch}));
    const thumb = fixed ? scrollThumb(metrics.view, metrics.content, metrics.offset) : null;
    const borderColor = error ? colors.danger : focused ? colors.ink : colors.lineStrong;
    return (
        <View style={[{alignSelf: "stretch"}, style]}>
            {label ? <Txt variant="small" color={colors.ink2} style={{marginBottom: 8}}>{label}</Txt> : null}
            <View
                style={[
                    styles.input,
                    {borderColor, borderWidth: error || focused ? 1.5 : 1},
                    multiline && {height: undefined, minHeight: 150, alignItems: "flex-start", paddingVertical: 14},
                    fixed,
                ]}
            >
                <TextInput
                    ref={ref}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={colors.muted}
                    secureTextEntry={secure && hidden}
                    selectionColor={colors.accent}
                    onFocus={(e) => {
                        setFocused(true);
                        onFocus?.(e);
                    }}
                    onBlur={(e) => {
                        setFocused(false);
                        onBlur?.(e);
                    }}
                    multiline={multiline}
                    textAlignVertical={multiline ? "top" : "center"}
                    scrollEnabled={fixed ? true : undefined}
                    autoFocus={autoFocus}
                    accessibilityLabel={label}
                    onLayout={(e) => {
                        if (fixed) track({view: e.nativeEvent.layout.height});
                        onLayout?.(e);
                    }}
                    onContentSizeChange={(e) => {
                        if (fixed) track({content: e.nativeEvent.contentSize.height});
                        onContentSizeChange?.(e);
                    }}
                    onScroll={(e) => {
                        if (fixed) track({offset: e.nativeEvent.contentOffset.y});
                        onScroll?.(e);
                    }}
                    style={[type.body, {flex: 1, color: colors.ink, paddingVertical: 0}, multiline && type.quote,
                        // A multi-line box is tappable anywhere, not just on its first line.
                        multiline && {alignSelf: "stretch"}, inputStyle]}
                    {...inputProps}
                />
                {thumb ? (
                    // Android never shows a scroll bar in a text box, so draw a thin one ourselves.
                    <View pointerEvents="none" testID="field-scroll-thumb"
                          style={{position: "absolute", right: 5, top: 14 + thumb.top, width: 3,
                              height: thumb.height, borderRadius: 2, backgroundColor: colors.muted}}/>
                ) : null}
                {secure ? (
                    <Pressable onPress={() => setHidden(!hidden)} hitSlop={10}
                               accessibilityLabel={hidden ? "Show password" : "Hide password"}>
                        <Icon name={hidden ? "eye" : "eye-slash"} size={22} color={colors.ink2}/>
                    </Pressable>
                ) : trailing}
            </View>
            {error || helper ? (
                <Txt variant="caption" color={error ? colors.danger : helperColor} style={{marginTop: 8}}>
                    {error || helper}
                </Txt>
            ) : null}
        </View>
    );
});

export const SearchField = ({value, onChangeText, placeholder, onClear, active, accessibilityLabel, clearTestID = "clear-search"}) => (
    <View style={[styles.search, active && {borderColor: colors.ink, borderWidth: 1.5}]}>
        <Icon name="magnifying-glass" size={18} color={colors.muted}/>
        <TextInput
            accessibilityLabel={accessibilityLabel || placeholder}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.muted}
            selectionColor={colors.accent}
            style={[type.body, {flex: 1, color: colors.ink, paddingVertical: 0}]}
            returnKeyType="search"
        />
        {value ? (
            <Pressable onPress={onClear} hitSlop={10} accessibilityLabel="Clear search" testID={clearTestID}
                       style={styles.clearDot}>
                <Icon name="x" size={12} color={colors.onInk}/>
            </Pressable>
        ) : null}
    </View>
);

// ---------- Small pieces ----------

const dotColor = (dot) => (categories[dot] ? categories[dot].dot : dot);

export const Chip = ({label, selected = false, dot, small = false, onPress, testID, accessibilityRole = "checkbox"}) => (
    <PressScale
        testID={testID}
        onPress={onPress}
        accessibilityRole={accessibilityRole}
        accessibilityState={{checked: selected}}
        scaleTo={0.94}
        contentStyle={({pressed}) => [
            styles.chip,
            {
                height: small ? size.chipSmall : size.chip,
                borderRadius: small ? radius.chipSmall : radius.chip,
                paddingHorizontal: small ? 13 : 15,
                backgroundColor: selected ? colors.ink : "transparent",
                borderColor: selected ? colors.ink : colors.lineStrong,
                opacity: pressed ? 0.8 : 1,
            },
        ]}
    >
        {dot ? <View style={[styles.dot, {backgroundColor: dotColor(dot)}]}/> : null}
        <Txt variant={small ? "small" : "body"} color={selected ? colors.onInk : colors.ink}>{label}</Txt>
    </PressScale>
);

export const Tag = ({label, category, icon, tone}) => {
    const c = category && categories[category];
    const bg = c ? c.tint : tone === "accent" ? colors.accentTint : colors.sunken;
    const fg = c ? c.ink : tone === "accent" ? colors.accent : colors.ink2;
    return (
        <View style={[styles.tag, {backgroundColor: bg}]}>
            {icon ? <Icon name={icon} size={14} color={fg}/> : null}
            <Txt variant="captionStrong" color={fg}>{label}</Txt>
        </View>
    );
};

export const Card = ({children, style, padded = false, tint}) => (
    <View style={[styles.card, padded && {padding: 18}, tint && {backgroundColor: tint, borderWidth: 0}, style]}>
        {children}
    </View>
);

export const Divider = ({style}) => <View style={[{height: 1, backgroundColor: colors.line, alignSelf: "stretch"}, style]}/>;

/** Segmented control. The white pill slides to the chosen option. */
export const Segmented = ({options, value, onChange}) => {
    const [width, setWidth] = useState(0);
    const x = useRef(new Animated.Value(value)).current;
    const reduce = useReduceMotion();
    useEffect(() => {
        if (reduce) x.setValue(value);
        else Animated.spring(x, {toValue: value, useNativeDriver: true, speed: 22, bounciness: 4}).start();
    }, [value, reduce]);
    const segment = width ? (width - 8 - 4 * (options.length - 1)) / options.length : 0;
    return (
        <View style={styles.segmented} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            {segment ? (
                <Animated.View pointerEvents="none" style={[styles.segment, styles.segmentOn, {
                    position: "absolute", top: 4, left: 4, width: segment,
                    transform: [{translateX: Animated.multiply(x, segment + 4)}],
                }]}/>
            ) : null}
            {options.map((option, i) => {
                const on = i === value;
                return (
                    <Pressable
                        key={option}
                        onPress={() => onChange(i)}
                        accessibilityRole="tab"
                        accessibilityState={{selected: on}}
                        style={[styles.segment, on && !segment && styles.segmentOn]}
                    >
                        <Txt variant={on ? "smallStrong" : "small"} color={on ? colors.ink : colors.ink2}>{option}</Txt>
                    </Pressable>
                );
            })}
        </View>
    );
};

/** On/off switch. The knob slides and the track colour fades between grey and green. */
export const Toggle = ({value, onValueChange, accessibilityLabel, disabled = false}) => {
    const t = useRef(new Animated.Value(value ? 1 : 0)).current;
    const reduce = useReduceMotion();
    useEffect(() => {
        if (reduce) t.setValue(value ? 1 : 0);
        else Animated.timing(t, {toValue: value ? 1 : 0, duration: motion.fast, easing: motion.ease,
            useNativeDriver: false}).start();
    }, [value, reduce]);
    return (
        <Pressable
            onPress={() => onValueChange(!value)}
            disabled={disabled}
            accessibilityRole="switch"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{checked: value, disabled}}
            hitSlop={8}
        >
            <Animated.View style={[styles.toggle, {
                backgroundColor: t.interpolate({inputRange: [0, 1], outputRange: [colors.lineStrong, colors.accent]}),
            }]}>
                <Animated.View style={[styles.knob, {
                    transform: [{translateX: t.interpolate({inputRange: [0, 1], outputRange: [0, 20]})}],
                }]}/>
            </Animated.View>
        </Pressable>
    );
};

export const Radio = ({selected}) => (
    <View style={{width: 22, height: 22, borderRadius: 11, backgroundColor: colors.surface,
        borderWidth: selected ? 6.5 : 1.5, borderColor: selected ? colors.ink : colors.lineStrong}}/>
);

export const Checkbox = ({checked}) => {
    const pop = usePop(checked, 1.15);
    return (
        <Animated.View style={{width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center",
            backgroundColor: checked ? colors.accent : "transparent", borderWidth: checked ? 0 : 1.5,
            borderColor: colors.lineStrong, transform: [{scale: pop}]}}>
            {checked ? <Icon name="check" size={14} color={colors.onInk}/> : null}
        </Animated.View>
    );
};

export const initialsFor = (first = "", last = "", fallback = "") =>
    (`${(first || "")[0] || ""}${(last || "")[0] || ""}` || (fallback || "?").slice(0, 2)).toUpperCase();

export const Avatar = ({initials, uri, size: d = 44, category = "accent"}) => {
    const c = categories[category];
    const bg = c ? c.tint : colors.accentTint;
    const fg = c ? c.ink : colors.accent;
    if (uri) {
        return <Image source={{uri}} style={{width: d, height: d, borderRadius: d / 2, backgroundColor: bg}}/>;
    }
    return (
        <View style={{width: d, height: d, borderRadius: d / 2, backgroundColor: bg, alignItems: "center",
            justifyContent: "center"}}>
            <Txt variant={d >= 64 ? "heading" : d >= 40 ? "smallStrong" : "captionStrong"} color={fg}>{initials}</Txt>
        </View>
    );
};

// Picks a stable avatar tint from a name, so each buddy keeps the same colour.
const AVATAR_TINTS = ["kindness", "mindfulness", "optimism", "movement", "relationships", "sleep", "focus"];
export const tintFor = (name = "") =>
    AVATAR_TINTS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_TINTS.length];

/** Progress bar. The fill grows smoothly to its new value. */
export const ProgressBar = ({progress = 0, height = 6, style, accessibilityLabel, accessibilityValue}) => {
    const target = Math.max(0, Math.min(1, progress));
    const fill = useRef(new Animated.Value(target)).current;
    const reduce = useReduceMotion();
    useEffect(() => {
        if (reduce) fill.setValue(target);
        else Animated.timing(fill, {toValue: target, duration: 500, easing: motion.ease, useNativeDriver: false}).start();
    }, [target, reduce]);
    return (
        <View style={[{height, borderRadius: height / 2, backgroundColor: colors.line, overflow: "hidden"}, style]}
              accessible={!!accessibilityLabel} accessibilityRole={accessibilityLabel ? "progressbar" : undefined}
              accessibilityLabel={accessibilityLabel}
              accessibilityValue={accessibilityValue || (accessibilityLabel
                  ? {min: 0, max: 100, now: Math.round(target * 100)} : undefined)}>
            <Animated.View style={{height, borderRadius: height / 2, backgroundColor: colors.accent,
                width: fill.interpolate({inputRange: [0, 1], outputRange: ["0%", "100%"]})}}/>
        </View>
    );
};

export const Steps = ({current, of}) => (
    <View style={{flexDirection: "row", gap: 6, flex: 1}}>
        {Array.from({length: of}).map((_, i) => (
            <View key={i} style={{flex: 1, height: 4, borderRadius: 2,
                backgroundColor: i < current ? colors.ink : colors.lineStrong}}/>
        ))}
    </View>
);

export const Ring = ({size: d = 104, progress = 0, thickness = 5, children, accessibilityLabel, accessibilityValue}) => {
    const r = (d - thickness) / 2;
    const c = 2 * Math.PI * r;
    return (
        <View style={{width: d, height: d, alignItems: "center", justifyContent: "center"}}
              accessible={!!accessibilityLabel} accessibilityRole={accessibilityLabel ? "progressbar" : undefined}
              accessibilityLabel={accessibilityLabel} accessibilityValue={accessibilityValue}>
            <Svg width={d} height={d} style={StyleSheet.absoluteFill}>
                <Circle cx={d / 2} cy={d / 2} r={r} stroke={colors.line} strokeWidth={thickness} fill="none"/>
                <Circle cx={d / 2} cy={d / 2} r={r} stroke={colors.accent} strokeWidth={thickness} fill="none"
                        strokeLinecap="round" strokeDasharray={`${c} ${c}`}
                        strokeDashoffset={c * (1 - Math.max(0, Math.min(1, progress)))}
                        transform={`rotate(-90 ${d / 2} ${d / 2})`}/>
            </Svg>
            {children}
        </View>
    );
};

export const Coins = ({amount}) => (
    <View style={styles.coins}>
        <Icon name="coin" size={16} color={colors.gold} weight="fill"/>
        <Txt variant="smallStrong">{amount ?? "–"}</Txt>
    </View>
);

export const IconWell = ({icon, color = colors.ink2, bg = colors.sunken, size: d = 40}) => (
    <View style={{width: d, height: d, borderRadius: 12, backgroundColor: bg, alignItems: "center",
        justifyContent: "center"}}>
        <Icon name={icon} size={d * 0.5} color={color}/>
    </View>
);

/** One row in a quest list: category thumbnail, title, meta line, and a trailing element. */
export const QuestRow = ({title, meta, category = "focus", image, onPress, onLongPress, right, titleColor, testID,
                             accessibilityLabel, accessibilityHint, accessibilityRole, accessibilityState}) => (
    <PressScale
        testID={testID}
        accessibilityRole={accessibilityRole || (onPress ? "button" : undefined)}
        accessibilityState={accessibilityState}
        accessibilityLabel={accessibilityLabel || (onPress ? `View quest: ${title}${meta ? `, ${meta}` : ""}` : undefined)}
        accessibilityHint={accessibilityHint || (onLongPress ? "Long press for more options" : undefined)}
        accessibilityActions={onLongPress ? [{name: "longpress", label: "More options"}] : undefined}
        onAccessibilityAction={onLongPress ? (e) => e.nativeEvent.actionName === "longpress" && onLongPress() : undefined}
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={350}
        disabled={!onPress && !onLongPress}
        scaleTo={0.98}
        contentStyle={({pressed}) => [styles.questRow, {opacity: pressed ? 0.75 : 1}]}
    >
        <Illustration name={category} uri={image} width={56} height={56} radius={radius.thumb}/>
        <View style={{flex: 1, gap: 2}}>
            <Txt variant="bodyStrong" color={titleColor} numberOfLines={1}>{title}</Txt>
            {meta ? <Txt variant="caption" color={colors.ink2} numberOfLines={1}>{meta}</Txt> : null}
        </View>
        {right === undefined ? <Icon name="caret-right" size={20} color={colors.muted}/> : right}
    </PressScale>
);

/** Settings-style row inside a grouped Card. */
export const ListRow = ({icon, title, value, onPress, right, color = colors.ink, subtitle, accessibilityLabel}) => (
    <PressScale onPress={onPress} disabled={!onPress} scaleTo={0.98}
                accessibilityRole={onPress ? "button" : undefined}
                accessibilityLabel={accessibilityLabel || (onPress
                    ? [title, subtitle, value].filter((x) => x !== undefined && x !== null && x !== "").join(", ")
                    : undefined)}
                contentStyle={({pressed}) => [styles.listRow, {opacity: pressed ? 0.65 : 1}]}>
        {icon ? <IconWell icon={icon} size={36}/> : null}
        <View style={{flex: 1}}>
            <Txt color={color}>{title}</Txt>
            {subtitle ? <Txt variant="caption" color={colors.ink2}>{subtitle}</Txt> : null}
        </View>
        {value !== undefined && value !== null ? <Txt variant="small" color={colors.ink2}>{value}</Txt> : null}
        {right === undefined ? (onPress ? <Icon name="caret-right" size={18} color={colors.muted}/> : null) : right}
    </PressScale>
);

export const EmptyState = ({icon = "sparkle", title, body, action}) => (
    <View style={{alignItems: "center", paddingVertical: 40, paddingHorizontal: 12, gap: 10}}>
        <IconWell icon={icon} size={56} color={colors.accent} bg={colors.accentTint}/>
        <Txt variant="cardTitle" align="center">{title}</Txt>
        {body ? <Txt variant="small" color={colors.ink2} align="center">{body}</Txt> : null}
        {action ? <View style={{marginTop: 6}}>{action}</View> : null}
    </View>
);

export const Loading = ({label = "Loading"}) => (
    <View style={{flex: 1, alignItems: "center", justifyContent: "center", padding: 40}}>
        <ActivityIndicator color={colors.ink} accessibilityLabel={label}/>
    </View>
);

const styles = StyleSheet.create({
    button: {flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8},
    badge: {
        position: "absolute", top: -5, right: -5, minWidth: 18, height: 18, borderRadius: 9,
        backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", paddingHorizontal: 5,
        borderWidth: 2, borderColor: colors.canvas,
    },
    input: {
        height: size.input, borderRadius: radius.input, backgroundColor: colors.surface,
        flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10,
    },
    search: {
        flex: 1, height: 48, borderRadius: 14, paddingHorizontal: 14, flexDirection: "row", alignItems: "center",
        gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong,
    },
    clearDot: {width: 20, height: 20, borderRadius: 10, backgroundColor: colors.muted, alignItems: "center",
        justifyContent: "center"},
    chip: {flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1},
    dot: {width: 8, height: 8, borderRadius: 4},
    tag: {height: 26, borderRadius: 13, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 5,
        alignSelf: "flex-start"},
    card: {backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line,
        overflow: "hidden"},
    segmented: {flexDirection: "row", backgroundColor: colors.sunken, borderRadius: 14, padding: 4, gap: 4},
    segment: {flex: 1, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center"},
    segmentOn: {
        backgroundColor: colors.surface, shadowColor: "#1E2420", shadowOpacity: 0.1, shadowRadius: 2,
        shadowOffset: {width: 0, height: 1}, elevation: 1,
    },
    toggle: {width: 50, height: 30, borderRadius: 15, padding: 3, justifyContent: "center"},
    knob: {
        width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white, shadowColor: "#000",
        shadowOpacity: 0.18, shadowRadius: 3, shadowOffset: {width: 0, height: 1}, elevation: 2,
    },
    coins: {height: 34, borderRadius: 17, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6,
        backgroundColor: colors.goldTint},
    questRow: {flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12},
    listRow: {flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, minHeight: 52},
});
