// Design tokens for the Thrive redesign.
// Copied from design/handoff/tokens.js. Source of truth: Figma "Thrive Redesign Proposal", sections 08 Foundations and 09 Components
// https://www.figma.com/design/9R0KLFtgDUibM6N6OSAuh1
// Values match the Figma variables and text styles one to one.

// "Mascot style": colours taken from the pixel-art golden retriever and the grass field it lives in.
// Text pairs meet WCAG AA: ink on canvas 12.8:1, ink2 on canvas 6.6:1, onAccent on accent 5.0:1.
export const colors = {
    canvas: "#F7F0E2",      // screen background (warm cream, like the dog's muzzle)
    surface: "#FFFAF0",     // cards, inputs, sheet content
    sunken: "#EFE4CF",      // segmented control track, tags, icon wells
    ink: "#3B2416",         // primary text, selected chips (the dog's dark-brown outline)
    ink2: "#6B4F3C",        // secondary text
    muted: "#8E7563",       // placeholders, inactive tabs (decorative or large text only)
    line: "#3B24161A",      // hairlines and dividers (10% ink)
    lineStrong: "#3B24162E",// input borders (18% ink)
    edge: "#D9C6A6",        // chunky card and button outlines (the 4 px "pixel" bottom edge)
    edgeStrong: "#B99C76",  // outlines on pressed or focused controls
    accent: "#3E7A26",      // grass green: primary buttons, progress, streaks, toggles, success
    accentDeep: "#2A5418",  // bottom edge of green buttons
    accentTint: "#E4F0CC",
    grass: "#AACF5C",       // decorative grass (illustrations, celebrations); not for text
    onAccent: "#FFFAF0",    // text and icons on accent
    onInk: "#FFFAF0",       // text and icons on ink
    honey: "#F6A54A",       // second accent from the fur: coins, flame, highlights (ink text on it)
    honeyDeep: "#D9822E",
    honeyTint: "#FDEBCF",
    honeyInk: "#9A520E",    // honey-coloured text on honeyTint or canvas
    danger: "#B8322F",      // tongue red
    dangerTint: "#FBE3DE",
    gold: "#E08A2C",        // coin and flame icons (kept for older screens)
    goldTint: "#FDEBCF",
    scrim: "#3B241661",     // behind bottom sheets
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
    pixel: "PixelifySans_600SemiBold", // big headings and numbers only
    sans: "Geist_400Regular",
    sansMedium: "Geist_500Medium",
    sansSemiBold: "Geist_600SemiBold",
};

// Text styles, named as in Figma. letterSpacing is in px (Figma uses percent of font size).
export const type = {
    display: {fontFamily: fonts.pixel, fontSize: 36, lineHeight: 42},
    title: {fontFamily: fonts.pixel, fontSize: 30, lineHeight: 36},
    // Quest and journey names: long, user-facing text, so a readable sans instead of the pixel face.
    nameTitle: {fontFamily: fonts.sansSemiBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5},
    heading: {fontFamily: fonts.sansSemiBold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3},
    cardTitle: {fontFamily: fonts.sansSemiBold, fontSize: 19, lineHeight: 25, letterSpacing: -0.2},
    quote: {fontFamily: fonts.serifItalic, fontSize: 18, lineHeight: 25, letterSpacing: -0.09},
    numeral: {fontFamily: fonts.pixel, fontSize: 44, lineHeight: 50},
    stat: {fontFamily: fonts.pixel, fontSize: 24, lineHeight: 30},
    body: {fontFamily: fonts.sans, fontSize: 16, lineHeight: 24},
    bodyStrong: {fontFamily: fonts.sansSemiBold, fontSize: 16, lineHeight: 24},
    small: {fontFamily: fonts.sans, fontSize: 14, lineHeight: 20},
    smallStrong: {fontFamily: fonts.sansSemiBold, fontSize: 14, lineHeight: 20},
    caption: {fontFamily: fonts.sans, fontSize: 13, lineHeight: 18},
    captionStrong: {fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 18},
    micro: {fontFamily: fonts.sansMedium, fontSize: 11, lineHeight: 14, letterSpacing: 0.055},
};

// Slightly tighter corners than before, so shapes feel blockier next to the pixel art.
export const radius = {
    tag: 10,          // tags, 26 tall
    chipSmall: 10,    // 36 tall
    chip: 12,         // 42 tall
    iconButton: 12,   // 42 x 42
    input: 12,        // 54 tall
    button: 14,       // 54 tall; small buttons (40 tall) use 11
    segmented: 12,    // track; selected segment uses 9
    card: 18,
    group: 18,        // settings-style grouped lists
    sheet: 26,        // top corners of bottom sheets
    thumb: 12,        // 56 x 56 quest thumbnails
};

// Chunky outlines: every card and button has a 2 px outline and a thicker bottom edge.
export const edge = {width: 2, bottom: 4, pressedBottom: 2};

export const space = {
    screen: 24,       // horizontal padding on every screen
    xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32,
    rowPaddingY: 12,  // list rows
    cardPadding: 18,
};

export const size = {
    button: 54, buttonSmall: 40,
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
    activeTint: colors.accent,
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
