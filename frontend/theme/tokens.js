// Design tokens for the Thrive redesign.
// Copied from design/handoff/tokens.js. Source of truth: Figma "Thrive Redesign Proposal", sections 08 Foundations and 09 Components
// https://www.figma.com/design/9R0KLFtgDUibM6N6OSAuh1
// Values match the Figma variables and text styles one to one.

export const colors = {
    canvas: "#F5F1E8",      // screen background
    surface: "#FFFDF8",     // cards, inputs, sheets content
    sunken: "#ECE6D9",      // segmented control track, tags, icon wells
    ink: "#1E2420",         // primary text, primary button, active tab
    ink2: "#5F5B52",        // secondary text
    muted: "#6A665C",       // placeholders, inactive tabs, captions (4.5:1+ on canvas, surface and sunken)
    line: "#1E24201A",      // hairlines and dividers (10% ink)
    lineStrong: "#1E24202E",// input and secondary button borders (18% ink)
    accent: "#2F5D46",      // progress only: streaks, completion, toggles, success
    accentTint: "#E2EADF",
    onInk: "#F5F1E8",       // text and icons on ink or accent
    danger: "#A3412E",
    dangerTint: "#F6E2DC",
    gold: "#B8862B",        // coins, streak flame
    goldTint: "#F4E8CF",
    scrim: "#1E242061",     // behind bottom sheets
    white: "#FFFFFF",
};

// Each journey category has a dot colour, a tint for tag backgrounds and an ink for tag text.
export const categories = {
    gratitude: {dot: "#D9A55C", tint: "#F3E6CF", ink: "#7A5418"},
    kindness: {dot: "#C98872", tint: "#F3DFD7", ink: "#8A3E2C"},
    mindfulness: {dot: "#7F9DB6", tint: "#DFE7EE", ink: "#2E5470"},
    sleep: {dot: "#8C82B8", tint: "#E6E2F0", ink: "#4A4270"},
    movement: {dot: "#8EA874", tint: "#E4EBDA", ink: "#3D5A22"},
    relationships: {dot: "#C98B99", tint: "#F3E0E4", ink: "#7D3446"},
    optimism: {dot: "#D4AE4E", tint: "#F5EBCB", ink: "#735A0E"},
    productivity: {dot: "#8EA874", tint: "#E4EBDA", ink: "#3D5A22"},
    focus: {dot: "#A49D8F", tint: "#E9E5DD", ink: "#4A4740"}, // grey fallback for quests with no journey
};

// Maps a journey name to a category key. Quests with no journey ("Other quests") use the grey focus.
export const categoryForJourney = (name = "") => {
    const n = (name || "").toLowerCase();
    if (n.includes("grat")) return "gratitude";
    if (n.includes("kind")) return "kindness";
    if (n.includes("empath") || n.includes("mind")) return "mindfulness";
    if (n.includes("sleep")) return "sleep";
    if (n.includes("exercise") || n.includes("move") || n.includes("fitness")) return "movement";
    if (n.includes("relation") || n.includes("romantic") || n.includes("connect")) return "relationships";
    if (n.includes("productiv")) return "productivity";
    if (n.includes("optim") || n.includes("welcome")) return "optimism";
    return "focus"; // anything unmatched
};

// Pass to useFonts() from expo-font. Packages: @expo-google-fonts/fraunces, @expo-google-fonts/geist
// import {Fraunces_300Light, Fraunces_400Regular, Fraunces_400Regular_Italic} from "@expo-google-fonts/fraunces";
// import {Geist_400Regular, Geist_500Medium, Geist_600SemiBold} from "@expo-google-fonts/geist";
export const fonts = {
    serif: "Fraunces_400Regular",
    serifItalic: "Fraunces_400Regular_Italic",
    serifLight: "Fraunces_300Light",
    sans: "Geist_400Regular",
    sansMedium: "Geist_500Medium",
    sansSemiBold: "Geist_600SemiBold",
};

// Text styles, named as in Figma. letterSpacing is in px (Figma uses percent of font size).
export const type = {
    display: {fontFamily: fonts.serif, fontSize: 36, lineHeight: 40, letterSpacing: -0.9},
    title: {fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, letterSpacing: -0.6},
    heading: {fontFamily: fonts.serif, fontSize: 24, lineHeight: 29, letterSpacing: -0.36},
    cardTitle: {fontFamily: fonts.serif, fontSize: 20, lineHeight: 25, letterSpacing: -0.2},
    quote: {fontFamily: fonts.serifItalic, fontSize: 18, lineHeight: 25, letterSpacing: -0.09},
    numeral: {fontFamily: fonts.serifLight, fontSize: 44, lineHeight: 46, letterSpacing: -1.32},
    body: {fontFamily: fonts.sans, fontSize: 16, lineHeight: 24},
    bodyStrong: {fontFamily: fonts.sansMedium, fontSize: 16, lineHeight: 24},
    small: {fontFamily: fonts.sans, fontSize: 14, lineHeight: 20},
    smallStrong: {fontFamily: fonts.sansMedium, fontSize: 14, lineHeight: 20},
    caption: {fontFamily: fonts.sans, fontSize: 13, lineHeight: 18},
    captionStrong: {fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 18},
    micro: {fontFamily: fonts.sansMedium, fontSize: 11, lineHeight: 14, letterSpacing: 0.055},
};

export const radius = {
    tag: 13,          // pill tags, 26 tall
    chipSmall: 12,    // 36 tall
    chip: 14,         // 42 tall
    iconButton: 14,   // 42 x 42
    input: 15,        // 54 tall
    button: 16,       // 54 tall; small buttons (40 tall) use 12
    segmented: 14,    // track; selected segment uses 11
    card: 22,
    group: 20,        // settings-style grouped lists
    sheet: 30,        // top corners of bottom sheets
    thumb: 15,        // 56 x 56 quest thumbnails
};

export const space = {
    screen: 24,       // horizontal padding on every screen
    xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32,
    rowPaddingY: 12,  // list rows
    cardPadding: 18,
};

export const size = {
    button: 54, buttonSmall: 40, buttonCompact: 32,
    input: 54,
    chip: 42, chipSmall: 36,
    iconButton: 42,
    tabIcon: 24, icon: 20, iconSmall: 16,
    questThumb: 56,
    navBar: 56,
};

// Icons: phosphor-react-native, weight "regular". Active tab icons use weight "fill".
// Tabs: Today = Sun, Explore = Compass, Buddies = Users, You = UserCircle.

// Drop-in theme with the same keys as the themes in frontend/themes/themes.js,
// so existing screens pick up the new palette before they are restyled.
// Add it to THEME_MAP in contexts/ThemeContext.js and make it the default.
export const thriveLightTheme = {
    background: colors.canvas,
    text: colors.ink,
    text2: colors.ink,
    tabBarBackground: colors.canvas,
    tabBarBorder: colors.line,
    activeTint: colors.ink,
    inactiveTint: colors.muted,
    headerTitle: colors.ink,
    iconBackground: colors.sunken,
    tabDivider: colors.ink,
    cardBackground: colors.surface,
    progressCardBackground: colors.surface,
    unfilledProgressBar: colors.line,
    filledProgressBar1: colors.accent,
    filledProgressBar2: colors.accent,
    chatBubble: colors.ink,
    statusBar: "dark-content",
    navigationBar: "dark",
};
