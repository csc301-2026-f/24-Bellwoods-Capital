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
    const [currentThemeName, setCurrentThemeName] = useState('purpleLightTheme');
    const [currentTheme, setCurrentTheme] = useState(purpleLightTheme);

    // Load saved theme on mount
    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem('selectedTheme');
            if (savedTheme && THEME_MAP[savedTheme]) {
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