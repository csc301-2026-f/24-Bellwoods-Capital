// contexts/ThemeContext.js
import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    neutralLightTheme,
    neutralDarkTheme,
    neutralAmoledTheme,
    purpleLightTheme,
    purpleDarkTheme,
    purpleAmoledTheme,
    blueLightTheme,
    blueDarkTheme,
    blueAmoledTheme,
    greenLightTheme,
    greenDarkTheme,
    greenAmoledTheme,
    thriveLightTheme,
} from '../themes/themes';

// Default value used only when a component renders outside ThemeProvider
// (e.g. in unit tests). It matches ThemeProvider's initial state; the app
// itself always wraps everything in ThemeProvider (see App.js).
export const ThemeContext = createContext({
    currentTheme: purpleLightTheme,
    currentThemeName: 'purpleLightTheme',
    changeTheme: () => {},
});

const THEME_MAP = {
    thriveLightTheme,
    neutralLightTheme,
    neutralDarkTheme,
    neutralAmoledTheme,
    purpleLightTheme,
    purpleDarkTheme,
    purpleAmoledTheme,
    blueLightTheme,
    blueDarkTheme,
    blueAmoledTheme,
    greenLightTheme,
    greenDarkTheme,
    greenAmoledTheme,
};

export const ThemeProvider = ({ children }) => {
    const [currentThemeName, setCurrentThemeName] = useState('thriveLightTheme');
    const [currentTheme, setCurrentTheme] = useState(thriveLightTheme);

    // Load saved theme on mount
    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem('selectedTheme');
            // The redesign has a single light theme, so older saved colour themes are ignored.
            if (savedTheme === 'thriveLightTheme') {
                setCurrentThemeName(savedTheme);
                setCurrentTheme(THEME_MAP[savedTheme]);
            }
        } catch (error) {
            console.log('Error loading theme:', error);
        }
    };

    const changeTheme = async (themeName) => {
        if (THEME_MAP[themeName]) {
            setCurrentThemeName(themeName);
            setCurrentTheme(THEME_MAP[themeName]);
            try {
                await AsyncStorage.setItem('selectedTheme', themeName);
                console.log('Theme saved:', themeName);
            } catch (error) {
                console.log('Error saving theme:', error);
            }
        }
    };

    return (
        <ThemeContext.Provider value={{ currentTheme, currentThemeName, changeTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};