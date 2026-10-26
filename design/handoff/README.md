# Thrive redesign handoff

Figma: [Thrive Redesign Proposal](https://www.figma.com/design/9R0KLFtgDUibM6N6OSAuh1)

- **Screens:** sections 01 to 06. Every screen has a status label under it: Ready, Waiting on another story, or Needs backend work.
- **Section 10 Build notes:** for each screen, the file to start from, the endpoints it uses, the backend changes still needed, and a suggested build order. Checked against `main` on October 22, 2026.
- **Section 08 Foundations and 09 Components:** colours, type and reusable parts. `tokens.js` here has the same values as code.

## Setup

```bash
cd frontend
npx expo install expo-font @expo-google-fonts/fraunces @expo-google-fonts/geist phosphor-react-native
```

`react-native-svg`, which `phosphor-react-native` needs, is already installed.

## Getting started

1. Copy `tokens.js` into `frontend/themes/`.
2. Load the fonts in `App.js` with `useFonts`. The font names are listed in `tokens.js`.
3. Add `thriveLightTheme` to `THEME_MAP` in `contexts/ThemeContext.js` and make it the default. Existing screens pick up the new palette right away, before they are restyled one by one.
4. Build in the order given in section 10.

## Things the designs assume

- Interests and the streak reminder step come after the first log-in. New accounts can't log in until they tap the activation email.
- Notification permission is requested on the streak reminder step, not at log-in.
- Hiding quests comes from the `hide-quests` branch, which isn't on `main` yet.
