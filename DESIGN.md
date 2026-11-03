---
name: Thrive
description: Small daily quests for happier days, on warm paper with quiet ink.
colors:
  evergreen: "#2F5D46"
  evergreen-tint: "#E2EADF"
  ink: "#1E2420"
  ink-2: "#5F5B52"
  muted: "#9A958A"
  canvas: "#F5F1E8"
  surface: "#FFFDF8"
  sunken: "#ECE6D9"
  line: "#1E24201A"
  line-strong: "#1E24202E"
  gold: "#B8862B"
  gold-tint: "#F4E8CF"
  danger: "#A3412E"
  danger-tint: "#F6E2DC"
  scrim: "#1E242061"
typography:
  display:
    fontFamily: "Fraunces"
    fontSize: "36px"
    fontWeight: 400
    lineHeight: "40px"
    letterSpacing: "-0.9px"
  title:
    fontFamily: "Fraunces"
    fontSize: "30px"
    fontWeight: 400
    lineHeight: "34px"
    letterSpacing: "-0.6px"
  heading:
    fontFamily: "Fraunces"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: "29px"
    letterSpacing: "-0.36px"
  card-title:
    fontFamily: "Fraunces"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: "25px"
    letterSpacing: "-0.2px"
  quote:
    fontFamily: "Fraunces"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "25px"
    letterSpacing: "-0.09px"
  numeral:
    fontFamily: "Fraunces"
    fontSize: "44px"
    fontWeight: 300
    lineHeight: "46px"
    letterSpacing: "-1.32px"
  body:
    fontFamily: "Geist"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  body-strong:
    fontFamily: "Geist"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: "24px"
  small:
    fontFamily: "Geist"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  caption:
    fontFamily: "Geist"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  label:
    fontFamily: "Geist"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "14px"
    letterSpacing: "0.055px"
rounded:
  tag: "13px"
  chip-small: "12px"
  chip: "14px"
  input: "15px"
  button: "16px"
  button-small: "12px"
  group: "20px"
  card: "22px"
  sheet: "30px"
  thumb: "15px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  card: "18px"
  screen: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.button}"
    height: "54px"
    padding: "0 24px"
  button-accent:
    backgroundColor: "{colors.evergreen}"
    textColor: "{colors.canvas}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.button}"
    height: "54px"
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.button}"
    height: "54px"
  button-small:
    rounded: "{rounded.button-small}"
    height: "40px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    height: "54px"
    padding: "0 16px"
  chip:
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    height: "42px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.canvas}"
  tag:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.tag}"
    height: "26px"
    padding: "0 10px"
---

# Design System: Thrive

## Overview

**Creative North Star: "Warm Paper, Quiet Ink"**

Thrive feels like a good paper journal on a calm morning. Screens are warm off-white paper; text is near-black ink with a hint of green; a literary serif (Fraunces) carries headlines and a quiet sans (Geist) carries everything people read and tap. One evergreen accent marks progress and success, and nothing else is coloured except the soft category scenes that give each quest its mood.

The mood is calm and warm, never loud or gamified. Hierarchy comes from type and space rather than colour: the primary button is ink, not a bright accent, and cards sit on hairline borders instead of shadows. Each quest category has a flat, softly layered illustration (sunset hills, a still lake, a night sky, a seedling on steps), so the art carries emotion and the interface stays out of the way.

This system replaces the app's old purple look and stays clear of clinical wellness apps (cold white, thin grey text, sterile blue-green) and hyper-casual games (neon, flashing rewards, pressure to keep playing).

**Key Characteristics:**
- Warm paper canvas with near-black ink; no pure white or black surfaces.
- One evergreen accent, reserved for progress and success.
- Fraunces for headlines and names, Geist for reading and controls.
- Flat cards on hairline borders; no drop shadows.
- One soft, flat illustration per quest category.

## Colors

A restrained, warm palette: paper, ink and one evergreen.

### Primary
- **Evergreen** (#2F5D46): progress only: streak days, progress bars and rings, toggles, success and "done" states, the welcome-back and empty-state icon wells.
- **Evergreen Tint** (#E2EADF): success backgrounds, "In progress" tags, accent icon wells.

### Secondary
- **Gold** (#B8862B) on **Gold Tint** (#F4E8CF): coins and the streak flame only.

### Neutral
- **Ink** (#1E2420): primary text, primary buttons, selected chips, the active tab, toasts.
- **Ink 2** (#5F5B52): secondary text, captions and meta lines.
- **Muted** (#9A958A): placeholders, inactive tabs and decorative labels; not for text people must read.
- **Canvas** (#F5F1E8): every screen background and bottom sheet; also text on ink and evergreen.
- **Surface** (#FFFDF8): cards, inputs and sheet content.
- **Sunken** (#ECE6D9): segmented-control tracks, tags, icon wells, empty streak days.
- **Line** (#1E24201A) and **Line Strong** (#1E24202E): card borders and dividers; input, chip and secondary-button outlines.
- **Danger** (#A3412E) on **Danger Tint** (#F6E2DC): errors, destructive actions, log out.
- **Scrim** (#1E242061): behind bottom sheets.

### Category colours
Each quest category has a dot, tint and ink trio (gratitude, kindness, mindfulness, sleep, movement, relationships, optimism, productivity, and a grey "focus" fallback for quests with no journey), used for tags, filter dots and the matching illustration. Defined in `frontend/theme/tokens.js` under `categories`.

### Named Rules
**The Quiet Ink Rule.** The main action on a screen is an ink button, not a coloured one. Colour is earned by progress.

**The One Accent Rule.** Evergreen means "you made progress". It is never decoration and never a second call to action.

## Typography

**Display Font:** Fraunces (Regular, Light, Italic)
**Body Font:** Geist (Regular, Medium, SemiBold)

**Character:** A warm, literary serif for moments and names, paired with a plain sans that keeps controls and reading text calm.

### Hierarchy
- **Display** (Fraunces 400, 36/40, -0.9px): welcome and completion headlines.
- **Title** (Fraunces 400, 30/34, -0.6px): tab and screen titles, greetings, quest and journey names on detail screens.
- **Heading** (Fraunces 400, 24/29) and **Card Title** (Fraunces 400, 20/25): section headings, quest names in cards, sheet titles.
- **Numeral** (Fraunces 300, 44/46): big numbers such as coins.
- **Quote** (Fraunces Italic, 18/25): the user's own reflection after a quest.
- **Body** (Geist 400, 16/24) and **Body Strong** (Geist 500, 16/24): reading text and button labels.
- **Small** (14/20), **Caption** (13/18) and **Label** (Geist 500, 11/14): meta lines, helper text, tab labels.

### Named Rules
**The Serif For Moments Rule.** Fraunces is for headlines, names and quotes; anything people tap or scan is Geist.

## Layout

A single phone column with 24px side padding on every screen and an 8px rhythm (4 / 8 / 12 / 16 / 24 / 32). Cards pad 18px inside; list rows have 12px vertical padding with hairline dividers. Tab roots open with a large title row; pushed screens use a 56px nav bar with a back button. Primary actions sit in a footer above the home indicator. Four bottom tabs: Today, Explore, Buddies, You.

Illustrations fill their box like CSS `cover`. Banners inside cards use a 2:1 ratio (journey cards 2.4:1); thumbnails are 56px squares.

## Elevation & Depth

Flat. Cards are separated from the canvas by a lighter surface and a 1px hairline, not by shadow. The only shadow is a faint 1px lift under the selected segment of a segmented control and the toggle knob. Bottom sheets sit over a warm scrim.

### Named Rules
**The Paper Rule.** Surfaces lie flat like paper on a desk; a hairline separates them, never a cast shadow.

## Shapes

Soft, generous corners: tags 13px, small chips 12px, chips and icon buttons 14px, inputs and thumbnails 15px, buttons 16px (small 12px), grouped lists 20px, cards 22px, sheet tops 30px. Streak days, avatars and toggles are round. Images clip to their container's corners.

## Components

### Buttons
Calm and confident.
- **Shape:** soft corners (16px; small buttons 40px tall at 12px).
- **Primary:** Ink with Canvas text, 54px tall, 24px side padding.
- **Accent:** Evergreen with Canvas text, for progress moments only.
- **Secondary:** transparent with a 1px Line Strong outline. **Ghost:** text only, fading to 60% when pressed. **Danger:** Danger on Danger Tint.
- **Pressed:** scales to 98%. **Disabled:** Sunken fill with Muted text.

### Chips
- **Style:** transparent with a 1px Line Strong outline (42px, or 36px small), optional category dot.
- **Selected:** Ink fill with Canvas text.

### Tags
26px pills in a category's tint and ink, Sunken and Ink 2 for neutral facts like time or difficulty, or Evergreen Tint for "In progress".

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** Surface, or a category or Evergreen tint with no border.
- **Shadow Strategy:** none; see the Paper Rule.
- **Border:** 1px Line.
- **Internal Padding:** 18px.

### Inputs / Fields
- **Style:** Surface, 54px tall, 15px corners, 1px Line Strong outline; label in Ink 2 above.
- **Focus:** 1.5px Ink outline.
- **Error:** 1.5px Danger outline and a Danger caption below.

### Navigation
Bottom tab bar on Canvas with a hairline top border. Phosphor icons at 24px, filled and Ink when active, outlined and Muted when inactive, with Label-size captions. Segmented controls are a Sunken track with the selected segment as a Surface pill.

### Quest Illustration
The signature component: one flat, softly layered illustration per quest category (`frontend/ui/Illustration.js`), used as the banner on quest cards and detail screens, the 56px thumbnail in lists, and the welcome-screen hero.

## Do's and Don'ts

### Do:
- **Do** make the main action an Ink (#1E2420) button and keep Evergreen (#2F5D46) for progress and success.
- **Do** set headlines, quest names and quotes in Fraunces, and everything people read or tap in Geist.
- **Do** separate surfaces with a 1px hairline (#1E24201A) and the Surface colour, not shadows.
- **Do** keep text pairs at WCAG AA or better; Ink 2 (#5F5B52) for secondary text.
- **Do** respect the phone's Reduce Motion setting in every animation.

### Don't:
- **Don't** bring back the old purple app: no purple gradients or generic floating white cards.
- **Don't** drift toward clinical wellness apps: no cold white screens, thin grey text or sterile blue-green palettes.
- **Don't** drift toward hyper-casual games: no neon colours, flashing rewards or pressure to keep playing.
- **Don't** add drop shadows or a second accent colour.
- **Don't** use Muted (#9A958A) for text people must read.
