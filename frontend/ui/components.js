import React, {useState} from "react";
import {ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View} from "react-native";
import Svg, {Circle} from "react-native-svg";
import {categories, colors, edge, radius, size, type} from "../theme/tokens";
import Icon from "./Icon";
import Illustration from "./Illustration";

// ---------- Text ----------

/** Text in one of the Figma text styles (variant), defaulting to Body in ink. */
export const Txt = ({variant = "body", color = colors.ink, align, style, children, ...rest}) => (
    <Text style={[type[variant], {color}, align && {textAlign: align}, style]} {...rest}>
        {children}
    </Text>
);

// ---------- Buttons ----------

// Chunky buttons: a 2 px outline and a 4 px bottom edge that flattens when pressed, like a pixel-game button.
const BUTTON_STYLES = {
    primary: {bg: colors.accent, fg: colors.onAccent, border: colors.accentDeep},
    accent: {bg: colors.honey, fg: colors.ink, border: colors.honeyDeep},
    dark: {bg: colors.ink, fg: colors.onInk, border: colors.ink},
    secondary: {bg: colors.surface, fg: colors.ink, border: colors.edge},
    ghost: {bg: "transparent", fg: colors.ink},
    danger: {bg: colors.dangerTint, fg: colors.danger, border: "#EBB8AF"},
};

export const Button = ({
    title, onPress, variant = "primary", small = false, icon, loading = false, disabled = false,
    inline = false, style, testID,
}) => {
    const s = BUTTON_STYLES[variant];
    const height = small ? size.buttonSmall : size.button;
    return (
        <Pressable
            testID={testID}
            accessibilityRole="button"
            accessibilityState={{disabled: disabled || loading}}
            onPress={disabled || loading ? undefined : onPress}
            style={({pressed}) => {
                const chunky = !!s.border && !disabled;
                const down = chunky && pressed;
                return [
                    styles.button,
                    {
                        height,
                        borderRadius: small ? 11 : radius.button,
                        paddingHorizontal: small ? 16 : 24,
                        backgroundColor: disabled ? colors.sunken : s.bg,
                        borderWidth: chunky ? edge.width : 0,
                        borderBottomWidth: chunky ? (down ? edge.pressedBottom : edge.bottom) : 0,
                        borderColor: s.border,
                        alignSelf: inline ? "flex-start" : "stretch",
                        transform: [{translateY: down ? edge.bottom - edge.pressedBottom : 0}],
                        opacity: pressed && variant === "ghost" ? 0.6 : 1,
                    },
                    style,
                ];
            }}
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
        </Pressable>
    );
};

export const IconButton = ({icon, onPress, filled = false, plain = false, size: s = 42, iconSize = 20,
                               color = colors.ink, accessibilityLabel, badge, style}) => (
    <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || icon}
        hitSlop={6}
        style={({pressed}) => [
            {
                width: s, height: s, borderRadius: radius.iconButton, alignItems: "center", justifyContent: "center",
                borderWidth: plain ? 0 : edge.width, borderBottomWidth: plain ? 0 : pressed ? edge.width : 3,
                borderColor: colors.edge,
                backgroundColor: filled ? colors.canvas : plain ? "transparent" : colors.surface,
                transform: [{translateY: !plain && pressed ? 1 : 0}],
            },
            style,
        ]}
    >
        <Icon name={icon} size={iconSize} color={color}/>
        {badge ? (
            <View style={styles.badge}>
                <Txt variant="micro" color={colors.onInk}>{badge}</Txt>
            </View>
        ) : null}
    </Pressable>
);

// ---------- Inputs ----------

export const Field = React.forwardRef(({
    label, value, onChangeText, placeholder, error, helper, helperColor = colors.ink2, secure = false,
    trailing, multiline = false, style, inputStyle, autoFocus, ...inputProps
}, ref) => {
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(true);
    const borderColor = error ? colors.danger : focused ? colors.accent : colors.edge;
    return (
        <View style={[{alignSelf: "stretch"}, style]}>
            {label ? <Txt variant="small" color={colors.ink2} style={{marginBottom: 8}}>{label}</Txt> : null}
            <View
                style={[
                    styles.input,
                    {borderColor, borderWidth: edge.width},
                    multiline && {height: undefined, minHeight: 150, alignItems: "flex-start", paddingVertical: 14},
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
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    multiline={multiline}
                    textAlignVertical={multiline ? "top" : "center"}
                    autoFocus={autoFocus}
                    style={[type.body, {flex: 1, color: colors.ink, paddingVertical: 0}, multiline && type.quote,
                        inputStyle]}
                    {...inputProps}
                />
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

export const SearchField = ({value, onChangeText, placeholder, onClear, active}) => (
    <View style={[styles.search, active && {borderColor: colors.accent}]}>
        <Icon name="magnifying-glass" size={18} color={colors.muted}/>
        <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={colors.muted}
            selectionColor={colors.accent}
            style={[type.body, {flex: 1, color: colors.ink, paddingVertical: 0}]}
            returnKeyType="search"
        />
        {value ? (
            <Pressable onPress={onClear} hitSlop={10} accessibilityLabel="Clear search" testID="clear-search"
                       style={styles.clearDot}>
                <Icon name="x" size={12} color={colors.onInk}/>
            </Pressable>
        ) : null}
    </View>
);

// ---------- Small pieces ----------

const dotColor = (dot) => (categories[dot] ? categories[dot].dot : dot);

export const Chip = ({label, selected = false, dot, small = false, onPress, testID, accessibilityRole = "checkbox"}) => (
    <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole={accessibilityRole}
        accessibilityState={{checked: selected}}
        style={({pressed}) => [
            styles.chip,
            {
                height: small ? size.chipSmall : size.chip,
                borderRadius: small ? radius.chipSmall : radius.chip,
                paddingHorizontal: small ? 13 : 15,
                backgroundColor: selected ? colors.ink : colors.surface,
                borderColor: selected ? colors.ink : colors.edge,
                opacity: pressed ? 0.75 : 1,
            },
        ]}
    >
        {dot ? <View style={[styles.dot, {backgroundColor: dotColor(dot)}]}/> : null}
        <Txt variant={small ? "small" : "body"} color={selected ? colors.onInk : colors.ink}>{label}</Txt>
    </Pressable>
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
    <View style={[styles.card, padded && {padding: 18}, tint && {backgroundColor: tint, borderColor: "#00000014"}, style]}>
        {children}
    </View>
);

export const Divider = ({style}) => <View style={[{height: 1, backgroundColor: colors.line, alignSelf: "stretch"}, style]}/>;

export const Segmented = ({options, value, onChange}) => (
    <View style={styles.segmented} accessibilityRole="tablist">
        {options.map((option, i) => {
            const on = i === value;
            return (
                <Pressable
                    key={option}
                    onPress={() => onChange(i)}
                    accessibilityRole="tab"
                    accessibilityState={{selected: on}}
                    style={[styles.segment, on && styles.segmentOn]}
                >
                    <Txt variant={on ? "smallStrong" : "small"} color={on ? colors.ink : colors.ink2}>{option}</Txt>
                </Pressable>
            );
        })}
    </View>
);

export const Toggle = ({value, onValueChange, accessibilityLabel}) => (
    <Pressable
        onPress={() => onValueChange(!value)}
        accessibilityRole="switch"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{checked: value}}
        hitSlop={8}
        style={[styles.toggle, {backgroundColor: value ? colors.accent : colors.lineStrong,
            alignItems: value ? "flex-end" : "flex-start"}]}
    >
        <View style={styles.knob}/>
    </Pressable>
);

export const Radio = ({selected}) => (
    <View style={{width: 22, height: 22, borderRadius: 11, backgroundColor: colors.surface,
        borderWidth: selected ? 6.5 : 1.5, borderColor: selected ? colors.ink : colors.lineStrong}}/>
);

export const Checkbox = ({checked}) => (
    <View style={{width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center",
        backgroundColor: checked ? colors.accent : "transparent", borderWidth: checked ? 0 : 1.5,
        borderColor: colors.lineStrong}}>
        {checked ? <Icon name="check" size={14} color={colors.onInk}/> : null}
    </View>
);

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

export const ProgressBar = ({progress = 0, height = 6, style}) => (
    <View style={[{height, borderRadius: height / 2, backgroundColor: colors.line, overflow: "hidden"}, style]}>
        <View style={{width: `${Math.max(0, Math.min(1, progress)) * 100}%`, height, borderRadius: height / 2,
            backgroundColor: colors.accent}}/>
    </View>
);

export const Steps = ({current, of}) => (
    <View style={{flexDirection: "row", gap: 6, flex: 1}}>
        {Array.from({length: of}).map((_, i) => (
            <View key={i} style={{flex: 1, height: 4, borderRadius: 2,
                backgroundColor: i < current ? colors.ink : colors.lineStrong}}/>
        ))}
    </View>
);

export const Ring = ({size: d = 104, progress = 0, thickness = 5, children}) => {
    const r = (d - thickness) / 2;
    const c = 2 * Math.PI * r;
    return (
        <View style={{width: d, height: d, alignItems: "center", justifyContent: "center"}}>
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
        <Icon name="coin" size={16} color={colors.honeyDeep} weight="fill"/>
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
export const QuestRow = ({title, meta, category = "focus", onPress, onLongPress, right, titleColor, testID}) => (
    <Pressable
        testID={testID}
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={350}
        style={({pressed}) => [styles.questRow, {opacity: pressed ? 0.7 : 1}]}
    >
        <Illustration name={category} width={56} height={56} radius={radius.thumb}/>
        <View style={{flex: 1, gap: 2}}>
            <Txt variant="bodyStrong" color={titleColor} numberOfLines={1}>{title}</Txt>
            {meta ? <Txt variant="caption" color={colors.ink2} numberOfLines={1}>{meta}</Txt> : null}
        </View>
        {right === undefined ? <Icon name="caret-right" size={20} color={colors.muted}/> : right}
    </Pressable>
);

/** Settings-style row inside a grouped Card. */
export const ListRow = ({icon, title, value, onPress, right, color = colors.ink, subtitle}) => (
    <Pressable onPress={onPress} disabled={!onPress}
               style={({pressed}) => [styles.listRow, {opacity: pressed ? 0.6 : 1}]}>
        {icon ? <IconWell icon={icon} size={36}/> : null}
        <View style={{flex: 1}}>
            <Txt color={color}>{title}</Txt>
            {subtitle ? <Txt variant="caption" color={colors.ink2}>{subtitle}</Txt> : null}
        </View>
        {value !== undefined && value !== null ? <Txt variant="small" color={colors.ink2}>{value}</Txt> : null}
        {right === undefined ? (onPress ? <Icon name="caret-right" size={18} color={colors.muted}/> : null) : right}
    </Pressable>
);

export const EmptyState = ({icon = "sparkle", title, body, action}) => (
    <View style={{alignItems: "center", paddingVertical: 40, paddingHorizontal: 12, gap: 10}}>
        <IconWell icon={icon} size={56} color={colors.accent} bg={colors.accentTint}/>
        <Txt variant="cardTitle" align="center">{title}</Txt>
        {body ? <Txt variant="small" color={colors.ink2} align="center">{body}</Txt> : null}
        {action ? <View style={{marginTop: 6}}>{action}</View> : null}
    </View>
);

export const Loading = () => (
    <View style={{flex: 1, alignItems: "center", justifyContent: "center", padding: 40}}>
        <ActivityIndicator color={colors.ink}/>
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
        height: size.input, borderRadius: radius.input, backgroundColor: colors.surface, borderBottomWidth: 3,
        flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10,
    },
    search: {
        flex: 1, height: 48, borderRadius: radius.input, paddingHorizontal: 14, flexDirection: "row", alignItems: "center",
        gap: 10, backgroundColor: colors.surface, borderWidth: edge.width, borderBottomWidth: 3, borderColor: colors.edge,
    },
    clearDot: {width: 20, height: 20, borderRadius: 10, backgroundColor: colors.muted, alignItems: "center",
        justifyContent: "center"},
    chip: {flexDirection: "row", alignItems: "center", gap: 8, borderWidth: edge.width},
    dot: {width: 8, height: 8, borderRadius: 4},
    tag: {height: 26, borderRadius: radius.tag, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 5,
        alignSelf: "flex-start"},
    card: {backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: edge.width,
        borderBottomWidth: edge.bottom, borderColor: colors.edge, overflow: "hidden"},
    segmented: {flexDirection: "row", backgroundColor: colors.sunken, borderRadius: radius.segmented, padding: 4, gap: 4},
    segment: {flex: 1, height: 38, borderRadius: 9, alignItems: "center", justifyContent: "center"},
    segmentOn: {backgroundColor: colors.surface, borderWidth: edge.width, borderBottomWidth: 3, borderColor: colors.edge},
    toggle: {width: 50, height: 30, borderRadius: 15, padding: 3, justifyContent: "center"},
    knob: {
        width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white, borderWidth: edge.width,
        borderColor: "#00000022",
    },
    coins: {height: 36, borderRadius: 12, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6,
        backgroundColor: colors.honeyTint, borderWidth: edge.width, borderBottomWidth: 3, borderColor: "#F2CC91"},
    questRow: {flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12},
    listRow: {flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, minHeight: 52},
});
