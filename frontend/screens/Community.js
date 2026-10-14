import React, { useContext } from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Dimensions, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import GlobalLeaderboard from './GlobalLeaderboard';
import FriendsLeaderboard from './FriendsLeaderboard';
import DisplayChats from './DisplayChats';
import Friends from './Friends';
import SeeBuddyRequest from './seeBuddyRequest';
import { ThemeContext } from '../contexts/ThemeContext';

const InnerTab = createMaterialTopTabNavigator();
const Tab = createMaterialTopTabNavigator();

// Utility function to get the styling for the sub-tab bar (from LibraryScreen.js)
// NOTE: This function now takes currentTheme and returns a function that takes the screen options object ({ route, navigation, ... })
const createInnerTabScreenOptions = (currentTheme) => ({ route }) => ({
    tabBarScrollEnabled: true,
    tabBarContentContainerStyle: {
        paddingLeft: 10,
    },
    tabBarItemStyle: {
        width: "auto",
        justifyContent: "center",
        alignItems: "center",
        marginHorizontal: 4,
        padding: 0,
    },
    // The tabBarLabel function now receives { focused } as the main argument
    tabBarLabel: ({ focused }) => (
        <View
            style={{
                backgroundColor: focused ? currentTheme.headerTitle : currentTheme.background,
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 6,
                alignItems: "center",
            }}
        >
            <Text
                style={{
                    color: focused ? currentTheme.background : currentTheme.text,
                    fontWeight: "600",
                    fontSize: 13,
                    lineHeight: 16,
                }}
            >
                {/* We use the route.name captured by the outer function scope */}
                {route.name}
            </Text>
        </View>
    ),
    tabBarIndicatorStyle: {
        height: 0,
    },
    tabBarStyle: {
        backgroundColor: currentTheme.background,
        height: 40,
        elevation: 0,
        shadowOpacity: 0,
    },
    headerShown: false,
});


// Component for the 'Social' sub-tabs
function SocialTabNavigator() {
    const { currentTheme } = useContext(ThemeContext);

    return (
        <InnerTab.Navigator
            initialRouteName="Chats"
            // Ensure screenOptions correctly handles the route prop
            screenOptions={createInnerTabScreenOptions(currentTheme)}
        >
            <InnerTab.Screen name="Chats" component={DisplayChats} />
            <InnerTab.Screen name="Friends" component={Friends} />
            <InnerTab.Screen name="Requests" component={SeeBuddyRequest} />
        </InnerTab.Navigator>
    );
}

// Component for the 'Leaderboards' sub-tabs
function LeaderboardsTabNavigator() {
    const { currentTheme } = useContext(ThemeContext);

    return (
        <InnerTab.Navigator
            initialRouteName="Global"
            // Ensure screenOptions correctly handles the route prop
            screenOptions={createInnerTabScreenOptions(currentTheme)}
        >
            <InnerTab.Screen name="Global" component={GlobalLeaderboard} />
            <InnerTab.Screen name="Friends" component={FriendsLeaderboard} />
        </InnerTab.Navigator>
    );
}


export default function Community() {
    const { currentTheme } = useContext(ThemeContext);

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: currentTheme.background,
        },
        placeholder: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: currentTheme.background,
        },
    });

    return (
        <SafeAreaView style={styles.container}>
            <Tab.Navigator
                initialRouteName="Social"
                screenOptions={({ route }) => ({
                    // Main Tab Bar Styling (retaining the original Community.js style)
                    tabBarScrollEnabled: true,
                    tabBarItemStyle: {
                        width: 'auto',
                        paddingBottom: 12,
                    },
                    tabBarIndicatorStyle: {
                        backgroundColor: currentTheme.headerTitle,
                        height: 2,
                    },
                    tabBarStyle: {
                        backgroundColor: currentTheme.background,
                        elevation: 0,
                        shadowOpacity: 0,
                        maxHeight: 40,
                        borderBottomWidth: 1,
                        borderBottomColor: currentTheme.tabBarBorder,
                    },
                    headerShown: false,
                    tabBarLabel: ({ focused }) => (
                        <Text
                            style={{
                                fontWeight: '600',
                                color: focused ? currentTheme.headerTitle : currentTheme.text,
                                textTransform: 'uppercase',
                            }}
                        >
                            {route.name}
                        </Text>
                    ),
                })}
                initialLayout={{ width: Dimensions.get('window').width }}
            >
                {/* Main Tabs */}
                <Tab.Screen name="Social" component={SocialTabNavigator} />
                <Tab.Screen name="Leaderboards" component={LeaderboardsTabNavigator} />
            </Tab.Navigator>
        </SafeAreaView>
    );
}