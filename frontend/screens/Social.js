import React from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Dimensions, SafeAreaView, StyleSheet, Text } from 'react-native';
import { ThemeContext } from "../contexts/ThemeContext";

// Import screens that will be subtabs
import DisplayChats from './DisplayChats';
import Friends from './Friends';
import SeeBuddyRequest from './seeBuddyRequest';

const Tab = createMaterialTopTabNavigator();

export default function Social() {
    return (
        <ThemeContext.Consumer>
            {({ currentTheme }) => {
                const styles = createStyles(currentTheme);

                return (
                    <SafeAreaView style={styles.container}>
                        <Tab.Navigator
                            initialRouteName="Quests"
                            screenOptions={({ route }) => ({
                                tabBarScrollEnabled: true,
                                tabBarItemStyle: {
                                    width: "auto",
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
                                            fontWeight: "600",
                                            color: focused ? currentTheme.headerTitle : currentTheme.text,
                                            textTransform: "uppercase",
                                        }}
                                    >
                                        {route.name}
                                    </Text>
                                ),
                            })}
                            initialLayout={{ width: Dimensions.get("window").width }}
                        >
                            <Tab.Screen name="Chats" component={DisplayChats} />
                            <Tab.Screen name="Friends" component={Friends} />
                            <Tab.Screen name="Requests" component={SeeBuddyRequest} />
                        </Tab.Navigator>
                    </SafeAreaView>
                );
            }}
        </ThemeContext.Consumer>
    );
}

const createStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            paddingTop: 10,
            backgroundColor: theme.background,
        },
    });
