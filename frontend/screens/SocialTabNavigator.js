// SocialTabNavigator.js (or defined within Community.js)
import React, { useContext } from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Dimensions, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { ThemeContext } from '../contexts/ThemeContext';
// Import screens that will be subtabs (Assuming paths are correct)
import DisplayChats from './DisplayChats';
import Friends from './Friends';
import SeeBuddyRequest from './seeBuddyRequest';

const InnerTab = createMaterialTopTabNavigator();

const createInnerTabScreenOptions = (currentTheme) => ({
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
    tabBarLabel: ({ focused, route }) => (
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

export default function SocialTabNavigator() {
    const { currentTheme } = useContext(ThemeContext);

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: currentTheme.background,
        },
    });

    return (
        <SafeAreaView style={styles.container}>
            <InnerTab.Navigator
                initialRouteName="Friends"
                screenOptions={({ route }) => createInnerTabScreenOptions(currentTheme)}
            >
                <InnerTab.Screen name="Chats" component={DisplayChats} />
                <InnerTab.Screen name="Friends" component={Friends} />
                <InnerTab.Screen name="Requests" component={SeeBuddyRequest} />
            </InnerTab.Navigator>
        </SafeAreaView>
    );
}

// Note: The createStyles from Social.js is removed since the inner tab bar now uses LibraryScreen's styling