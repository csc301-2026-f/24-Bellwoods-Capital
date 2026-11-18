import "react-native-gesture-handler/jestSetup";
import React from "react";
import {Text} from "react-native";
import {act, fireEvent, render, waitFor} from "@testing-library/react-native";
import {NavigationContainer, createNavigationContainerRef} from "@react-navigation/native";
import {createStackNavigator} from "@react-navigation/stack";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {enableScreens} from "react-native-screens";
import {NetworkContext} from "../contexts/Networking";
import ChatScreen from "../screens/buddies/ChatScreen";
import {createNotificationNavigation} from "../utils/notificationNavigation";

// Mock native boundaries while exercising the real Chat screen, router, and navigation lifecycle.
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-notifications", () => ({}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));
jest.mock("../screens/Achievements", () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));
// Real navigation/animation events and a full polling interval are part of these regressions.
jest.useRealTimers();
jest.setTimeout(20000);
enableScreens(false);

// Match the app's nested route structure so blur and retained stack screens behave realistically.
const Root = createStackNavigator();
const Tab = createBottomTabNavigator();
const Buddies = createStackNavigator();
const Home = () => <Text>Chat list</Text>;
const BuddiesNavigator = () => <Buddies.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
    <Buddies.Screen name="Buddies" component={Home}/>
    <Buddies.Screen name="Chat" component={ChatScreen} getId={({params}) => params?.chat_id}/>
</Buddies.Navigator>;
const Tabs = () => <Tab.Navigator screenOptions={{headerShown: false}}>
    <Tab.Screen name="TodayTab" component={Home}/>
    <Tab.Screen name="BuddiesTab" component={BuddiesNavigator}/>
</Tab.Navigator>;
// Let each test resolve a membership lookup after another navigation event has already happened.
const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return {promise, resolve, reject};
};
// Distinct groups and notification IDs make cross-chat and duplicate-tap mistakes observable.
const chat = (id) => ({chat_id: id, name: `Group ${id}`, members: [
    {username: "me"}, {username: "sam"}, {username: "alex"},
], admins: ["me"]});
const tap = (id, identifier) => ({notification: {request: {identifier,
    content: {data: {type: "chat_message", chat_id: id}},
}}});

async function setup() {
    // Each test receives fresh navigation and networking mocks without replacing the Chat component.
    const navigation = createNavigationContainerRef();
    const handler = createNotificationNavigation(() => navigation);
    const network = {
        username: "me", token: "test-token",
        getChats: jest.fn().mockResolvedValue([chat("A"), chat("B")]),
        getAllChatMessages: jest.fn(async id => [{m_id: id, content: `Private ${id}`,
            sender: {username: "me"}, time_sent: "2026-11-18T10:00:00Z", message_type: "Regular"}]),
        updateChatLastAccessTime: jest.fn(), fetchUserByUsername: jest.fn().mockResolvedValue(null),
    };
    const screen = render(<NetworkContext.Provider value={network}>
        <NavigationContainer ref={navigation}>
            <Root.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
                <Root.Screen name="Tabs" component={Tabs}/>
            </Root.Navigator>
        </NavigationContainer>
    </NetworkContext.Provider>);
    await waitFor(() => expect(navigation.isReady()).toBe(true));
    return {navigation, handler, network, screen};
}

it("never reads or renders messages before membership is confirmed, then redirects a removed recipient", async () => {
    // Hold the lookup open to expose any eager message fetch before membership is known.
    const {network, handler, navigation, screen} = await setup();
    const membership = deferred();
    network.getChats.mockReturnValueOnce(membership.promise);
    act(() => handler.receive(tap("A", "removed")));
    await waitFor(() => expect(network.getChats).toHaveBeenCalledTimes(1));
    expect(network.getAllChatMessages).not.toHaveBeenCalled();
    expect(screen.queryByText("Private A")).toBeNull();
    expect(screen.queryByLabelText("Message")).toBeNull();
    // The saved notification remains, but the server's accessible-chat list no longer includes A.
    await act(async () => membership.resolve([]));
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
    expect(network.getAllChatMessages).not.toHaveBeenCalled();
});

it.each(["reject", "invalid"])("fails closed on %s membership lookup without reading or polling", async failure => {
    // Both a rejected promise and a resolved error object must keep conversation content hidden.
    const {network, handler, screen} = await setup();
    if (failure === "reject") network.getChats.mockRejectedValueOnce(new Error("Offline"));
    else network.getChats.mockResolvedValueOnce({detail: "Unavailable"});
    act(() => handler.receive(tap("A", failure)));
    await screen.findByText("Unable to confirm access to this chat. Please try again.");
    expect(screen.queryByText("Private A")).toBeNull();
    expect(screen.queryByLabelText("Message")).toBeNull();
    // No timer should later bypass the failed check.
    await act(async () => new Promise(resolve => setTimeout(resolve, 5100)));
    expect(network.getAllChatMessages).not.toHaveBeenCalled();
});

it.each(["missing", "present", "reject"])("ignores a delayed %s lookup for A after B takes focus", async result => {
    // A stays mounted underneath B; its late success, denial, or error must have no navigation effect.
    const {network, handler, navigation, screen} = await setup();
    const first = deferred();
    network.getChats.mockReturnValueOnce(first.promise);
    act(() => handler.receive(tap("A", "first")));
    await waitFor(() => expect(network.getChats).toHaveBeenCalledTimes(1));
    act(() => handler.receive(tap("B", "second")));
    await screen.findByText("Private B");
    await act(async () => {
        if (result === "reject") first.reject(new Error("Offline"));
        else first.resolve(result === "missing" ? [] : [chat("A")]);
    });
    expect(navigation.getCurrentRoute().params.chat_id).toBe("B");
    expect(screen.getByText("Private B")).toBeTruthy();
    expect(network.getAllChatMessages.mock.calls.every(([id]) => id === "B")).toBe(true);
});

it("refreshes a focused chat for a new tap and ignores duplicate delivery", async () => {
    // Preserve the existing refresh/deduplication behavior while adding the access gate.
    const {network, handler, navigation, screen} = await setup();
    act(() => handler.receive(tap("A", "message-1")));
    await screen.findByText("Private A");
    const key = navigation.getCurrentRoute().key;
    act(() => handler.receive(tap("A", "message-2")));
    await waitFor(() => expect(network.getAllChatMessages).toHaveBeenCalledTimes(2));
    expect(network.getChats).toHaveBeenCalledTimes(2);
    expect(navigation.getCurrentRoute().key).toBe(key);
    await act(async () => handler.receive(tap("A", "message-2")));
    expect(network.getChats).toHaveBeenCalledTimes(2);
    expect(network.getAllChatMessages).toHaveBeenCalledTimes(2);
});

it("retries a failed lookup before loading the conversation", async () => {
    // Retry must repeat membership confirmation rather than bypassing straight to message reads.
    const {network, handler, screen} = await setup();
    network.getChats.mockRejectedValueOnce(new Error("Offline"));
    act(() => handler.receive(tap("A", "retry")));
    await screen.findByText("Unable to confirm access to this chat. Please try again.");
    expect(network.getAllChatMessages).not.toHaveBeenCalled();
    fireEvent.press(screen.getByLabelText("Retry"));
    await screen.findByText("Private A");
    expect(network.getChats).toHaveBeenCalledTimes(2);
    expect(network.getAllChatMessages).toHaveBeenCalledTimes(1);
});

it("hides previously loaded messages when returning to a chat and rechecks membership", async () => {
    // Returning to a retained screen must not reveal its cached messages while checking access again.
    const {network, handler, navigation, screen} = await setup();
    act(() => handler.receive(tap("A", "first")));
    await screen.findByText("Private A");
    act(() => handler.receive(tap("B", "second")));
    await screen.findByText("Private B");
    const check = deferred();
    network.getChats.mockReturnValueOnce(check.promise);
    act(() => navigation.goBack());
    await waitFor(() => expect(network.getChats).toHaveBeenCalledTimes(3));
    expect(screen.queryByText("Private A")).toBeNull();
    await act(async () => check.resolve([]));
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
    expect(network.getAllChatMessages).toHaveBeenCalledTimes(2);
});
