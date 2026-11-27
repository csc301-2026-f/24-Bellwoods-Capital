import "react-native-gesture-handler/jestSetup";
import React from "react";
import {FlatList, Text} from "react-native";
import {act, render, waitFor} from "@testing-library/react-native";
import {NavigationContainer, createNavigationContainerRef} from "@react-navigation/native";
import {createStackNavigator} from "@react-navigation/stack";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {enableScreens} from "react-native-screens";
import {NetworkContext} from "../contexts/Networking";
import BuddyRequestsScreen from "../screens/buddies/BuddyRequestsScreen";
import {createNotificationNavigation} from "../utils/notificationNavigation";

jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-notifications", () => ({}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));
jest.mock("../screens/Achievements", () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));
jest.useRealTimers();
enableScreens(false);

const Root = createStackNavigator();
const Tab = createBottomTabNavigator();
const Buddies = createStackNavigator();
const Placeholder = () => <Text>Home</Text>;
const BuddiesNavigator = () => (
    <Buddies.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
        <Buddies.Screen name="Buddies" component={Placeholder}/>
        <Buddies.Screen name="SeeBuddyRequest" component={BuddyRequestsScreen}/>
    </Buddies.Navigator>
);
const Tabs = () => (
    <Tab.Navigator screenOptions={{headerShown: false}}>
        <Tab.Screen name="TodayTab" component={Placeholder}/>
        <Tab.Screen name="BuddiesTab" component={BuddiesNavigator}/>
    </Tab.Navigator>
);
const tap = identifier => ({notification: {request: {
    identifier, content: {data: {type: "buddy_request"}},
}}});

const deferred = () => {
    let resolve;
    const promise = new Promise(done => {resolve = done;});
    return {promise, resolve};
};

const renderRequests = async network => {
    const navigation = createNavigationContainerRef();
    const handler = createNotificationNavigation(() => navigation);
    const screen = render(
        <NetworkContext.Provider value={network}>
            <NavigationContainer ref={navigation}>
                <Root.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
                    <Root.Screen name="Tabs" component={Tabs}/>
                </Root.Navigator>
            </NavigationContainer>
        </NetworkContext.Provider>,
    );
    await waitFor(() => expect(navigation.isReady()).toBe(true));
    return {screen, navigation, handler};
};

it("refreshes the same focused screen for a distinct tap, but ignores duplicate delivery", async () => {
    const navigation = createNavigationContainerRef();
    const handler = createNotificationNavigation(() => navigation);
    const network = {
        username: "me", token: "test-token",
        fetchBuddyRequest: jest.fn().mockResolvedValueOnce(["sam"])
            .mockResolvedValueOnce(["sam", "alex"]),
        fetchUserByUsername: jest.fn(async username => ({username, firstname: username})),
    };
    const screen = render(
        <NetworkContext.Provider value={network}>
            <NavigationContainer ref={navigation}>
                <Root.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
                    <Root.Screen name="Tabs" component={Tabs}/>
                </Root.Navigator>
            </NavigationContainer>
        </NetworkContext.Provider>,
    );
    await waitFor(() => expect(navigation.isReady()).toBe(true));

    act(() => handler.receive(tap("request-1")));
    await screen.findByTestId("sam");
    expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(1);
    const firstScreenKey = navigation.getCurrentRoute().key;

    // Includes tapping after returning from the background with this screen still focused:
    // navigation has not changed focus, but the tap represents a different notification.
    act(() => handler.receive(tap("request-2")));
    await screen.findByTestId("alex");
    expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(2);
    expect(navigation.getCurrentRoute().key).toBe(firstScreenKey);

    await act(async () => handler.receive(tap("request-2")));
    expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(2);
    expect(navigation.getCurrentRoute().key).toBe(firstScreenKey);
});

it.each(["request list", "profile lookup"])(
    "keeps the newer notification result when an older %s finishes last",
    async delayedStage => {
        const older = deferred();
        const network = {
            username: "me", token: "test-token",
            fetchBuddyRequest: jest.fn()
                .mockImplementationOnce(() => delayedStage === "request list" ? older.promise : Promise.resolve(["sam"]))
                .mockResolvedValueOnce(["sam", "alex"]),
            fetchUserByUsername: jest.fn(async username => ({username, firstname: username})),
        };
        if (delayedStage === "profile lookup") {
            network.fetchUserByUsername.mockImplementationOnce(() => older.promise);
        }
        const {screen, navigation, handler} = await renderRequests(network);
        act(() => handler.receive(tap("request-a")));
        await waitFor(() => expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(1));
        if (delayedStage === "profile lookup") {
            await waitFor(() => expect(network.fetchUserByUsername).toHaveBeenCalledWith("sam"));
        }
        const screenKey = navigation.getCurrentRoute().key;

        act(() => handler.receive(tap("request-b")));
        await screen.findByTestId("alex");
        await act(async () => older.resolve(delayedStage === "request list"
            ? ["sam"] : {username: "sam", firstname: "sam"}));

        expect(screen.getByTestId("alex")).toBeTruthy();
        expect(screen.getByTestId("sam")).toBeTruthy();
        expect(navigation.getCurrentRoute().key).toBe(screenKey);
        expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(2);
    },
);

it.each(["older first", "newer first"])(
    "only the latest pull-to-refresh controls the list and spinner (%s)",
    async order => {
        const older = deferred();
        const newer = deferred();
        const network = {
            username: "me", token: "test-token",
            fetchBuddyRequest: jest.fn().mockResolvedValueOnce(["sam"])
                .mockImplementationOnce(() => older.promise)
                .mockImplementationOnce(() => newer.promise),
            fetchUserByUsername: jest.fn(async username => ({username, firstname: username})),
        };
        const {screen, handler} = await renderRequests(network);
        act(() => handler.receive(tap("initial")));
        await screen.findByTestId("sam");
        const refreshControl = () => screen.UNSAFE_getByType(FlatList).props.refreshControl.props;
        act(() => refreshControl().onRefresh());
        act(() => refreshControl().onRefresh());
        expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(3);
        expect(refreshControl().refreshing).toBe(true);

        if (order === "older first") {
            await act(async () => older.resolve(["sam"]));
            expect(refreshControl().refreshing).toBe(true);
        }
        await act(async () => newer.resolve(["sam", "alex"]));
        expect(screen.getByTestId("alex")).toBeTruthy();
        expect(refreshControl().refreshing).toBe(false);
        if (order === "newer first") {
            await act(async () => older.resolve(["sam"]));
            expect(screen.getByTestId("alex")).toBeTruthy();
            expect(refreshControl().refreshing).toBe(false);
        }
    },
);
