import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TUTORIAL_COMPLETED_KEY = 'hasCompletedTutorial';

export const useTutorial = () => {
    const [showTutorial, setShowTutorial] = useState(false);
    const [isChecking, setIsChecking] = useState(true);

    useEffect(() => {
        checkTutorialStatus();
    }, []);

    const checkTutorialStatus = async () => {
        try {
            const hasCompleted = await AsyncStorage.getItem(TUTORIAL_COMPLETED_KEY);
            setShowTutorial(!hasCompleted);
        } catch (error) {
            console.log('Error checking tutorial status:', error);
            setShowTutorial(true); // Show tutorial by default if there's an error
        } finally {
            setIsChecking(false);
        }
    };

    const completeTutorial = async () => {
        try {
            await AsyncStorage.setItem(TUTORIAL_COMPLETED_KEY, 'true');
            setShowTutorial(false);
        } catch (error) {
            console.log('Error completing tutorial:', error);
        }
    };

    const resetTutorial = async () => {
        try {
            await AsyncStorage.removeItem(TUTORIAL_COMPLETED_KEY);
            setShowTutorial(true);
        } catch (error) {
            console.log('Error resetting tutorial:', error);
        }
    };

    return {
        showTutorial,
        isChecking,
        completeTutorial,
        resetTutorial,
    };
};