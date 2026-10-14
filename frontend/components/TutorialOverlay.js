import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    Modal,
    TouchableOpacity,
    Dimensions,
    StyleSheet,
    Animated,
    StatusBar,
} from 'react-native';
import { ThemeContext } from '../contexts/ThemeContext';

const { width, height } = Dimensions.get('window');

const TUTORIAL_STEPS = [
    {
        id: '1',
        title: 'Welcome to Thrive!',
        description: 'Your personal wellness journey starts here. Track your progress and complete quests to level up.',
        icon: '🌟',
    },
    {
        id: '2',
        title: 'Complete Quests',
        description: 'Take on daily challenges and build healthy habits. Each quest brings you closer to your goals.',
        icon: '🎯',
    },
    {
        id: '3',
        title: 'Join Journeys',
        description: 'Follow curated paths with themed quests that tell a story and guide your growth.',
        icon: '🗺️',
    },
    {
        id: '4',
        title: 'Connect with Buddies',
        description: 'Add friends to stay motivated together and share your progress.',
        icon: '👥',
    },
    {
        id: '5',
        title: 'Climb to the top of the Leaderboard',
        description: 'Complete Quests and Journeys to gain experience and climb the leaderboard to motivate yourself and your buddies.',
        icon: '🥇',
    },
    {
        id: '6',
        title: 'Build Your Personal Library',
        description: 'Create custom collections of your favorite quests and journeys.',
        icon: '📖',
    },
];

export const TutorialOverlay = ({ visible, onComplete }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const fadeAnim = useState(new Animated.Value(0))[0];
    const themeContext = useContext(ThemeContext);
    const { currentTheme } = themeContext;

    React.useEffect(() => {
        if (visible) {
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }).start();
        } else {
            // Reset index when modal closes
            setCurrentIndex(0);
        }
    }, [visible]);

    const handleNext = () => {
        if (currentIndex < TUTORIAL_STEPS.length - 1) {
            setCurrentIndex(currentIndex + 1);
        } else {
            onComplete();
        }
    };

    const handleSkip = () => {
        onComplete();
    };

    const renderCurrentSlide = () => {
        const step = TUTORIAL_STEPS[currentIndex];
        return (
            <View style={styles(currentTheme).slide}>
                <Text style={styles(currentTheme).icon}>{step.icon}</Text>
                <Text style={styles(currentTheme).title}>{step.title}</Text>
                <Text style={styles(currentTheme).description}>{step.description}</Text>
            </View>
        );
    };

    if (!visible) return null;

    return (
        <Modal transparent={true} visible={visible} animationType="fade">
            <StatusBar backgroundColor="rgba(0,0,0,0.7)" />
            <Animated.View style={[styles(currentTheme).container, { opacity: fadeAnim }]}>
                <View style={styles(currentTheme).content}>
                    {/* Progress Dots */}
                    <View style={styles(currentTheme).dotsContainer}>
                        {TUTORIAL_STEPS.map((_, index) => (
                            <View
                                key={index}
                                style={[
                                    styles(currentTheme).dot,
                                    index === currentIndex ? styles(currentTheme).activeDot : styles(currentTheme).inactiveDot,
                                ]}
                            />
                        ))}
                    </View>

                    {/* Tutorial Content - Simple View instead of FlatList */}
                    <View style={styles(currentTheme).carouselContainer}>
                        {renderCurrentSlide()}
                    </View>

                    {/* Action Buttons */}
                    <View style={styles(currentTheme).buttonsContainer}>
                        <TouchableOpacity style={styles(currentTheme).skipButton} onPress={handleSkip}>
                            <Text style={styles(currentTheme).skipButtonText}>Skip</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles(currentTheme).nextButton} onPress={handleNext}>
                            <Text style={styles(currentTheme).nextButtonText}>
                                {currentIndex === TUTORIAL_STEPS.length - 1 ? "Get Started" : "Next"}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Animated.View>
        </Modal>
    );
};

const styles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        backgroundColor: theme.cardBackground,
        borderRadius: 20,
        padding: 24,
        margin: 20,
        width: width - 40,
        maxHeight: height * 0.7,
        justifyContent: 'space-between',
    },
    carouselContainer: {
        height: 300,
        justifyContent: 'center',
        alignItems: 'center',
    },
    slide: {
        width: width - 80,
        height: 280,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    icon: {
        fontSize: 64,
        marginBottom: 20,
        textAlign: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 16,
        color: theme.text,
    },
    description: {
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 22,
        color: theme.text,
        paddingHorizontal: 10,
        opacity: 0.8,
    },
    dotsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: 20,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginHorizontal: 4,
    },
    activeDot: {
        backgroundColor: theme.headerTitle,
        width: 20,
    },
    inactiveDot: {
        backgroundColor: theme.inactiveTint || '#DDD',
    },
    buttonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
        paddingHorizontal: 10,
    },
    skipButton: {
        padding: 12,
        paddingHorizontal: 20,
    },
    skipButtonText: {
        color: theme.inactiveTint || '#666',
        fontSize: 16,
        fontWeight: '500',
    },
    nextButton: {
        backgroundColor: theme.headerTitle,
        padding: 12,
        paddingHorizontal: 24,
        borderRadius: 20,
        minWidth: 100,
        alignItems: 'center',
    },
    nextButtonText: {
        color: theme.background,
        fontSize: 16,
        fontWeight: '600',
    },
});