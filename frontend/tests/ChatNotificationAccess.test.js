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
afterEach(() => jest.restoreAllMocks());

// Match the app's nested route structure so blur and retained stack screens behave realistically.
const Root = createStackNavigator();
const Tab = createBottomTabNavigator();
const Buddies = createStackNavigator();
const Today = createStackNavigator();
const Home = () => <Text>Chat list</Text>;
const TodayNavigator = () => <Today.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
    <Today.Screen name="Today" component={Home}/>
    <Today.Screen name="Chat" component={ChatScreen} getId={({params}) => params?.chat_id}/>
</Today.Navigator>;
const BuddiesNavigator = () => <Buddies.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
    <Buddies.Screen name="Buddies" component={Home}/>
    <Buddies.Screen name="Chats" component={Home}/>
    <Buddies.Screen name="Chat" component={ChatScreen} getId={({params}) => params?.chat_id}/>
</Buddies.Navigator>;
const Tabs = () => <Tab.Navigator screenOptions={{headerShown: false}}>
    <Tab.Screen name="TodayTab" component={TodayNavigator}/>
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

// Drive only Chat's interval manually; keep real navigation and promise scheduling.
const manualPolling = () => {
    let poll;
    let scheduled = false;
    const originalInterval = global.setInterval;
    const originalClearInterval = global.clearInterval;
    jest.spyOn(global, "setInterval").mockImplementation((callback, delay, ...args) => {
        if (delay !== 5000) return originalInterval(callback, delay, ...args);
        poll = callback;
        scheduled = true;
        return -1;
    });
    // A canceled timer must not appear to recover just because a test retains its callback.
    jest.spyOn(global, "clearInterval").mockImplementation(id => {
        if (id === -1) scheduled = false;
        else originalClearInterval(id);
    });
    return async () => {
        await waitFor(() => expect(poll).toEqual(expect.any(Function)));
        expect(scheduled).toBe(true);
        await act(async () => poll());
    };
};

const openFromList = (navigation, id) => navigation.navigate("Tabs", {
    screen: "BuddiesTab", params: {screen: "Chat", initial: false,
        params: {chat_id: id, name: `Group ${id}`, chat_members: chat(id).members,
            fromNotification: false, notificationIdentifier: undefined}},
});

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

it.each(["offline", "server"])("keeps a confirmed notification chat usable after a temporary %s poll failure", async failure => {
    const poll = manualPolling();
    const {network, handler, navigation, screen} = await setup();
    act(() => handler.receive(tap("A", "poll")));
    await screen.findByText("Private A");
    network.getAllChatMessages.mockRejectedValueOnce(failure === "offline" ? new TypeError("Offline")
        : Object.assign(new Error("Unavailable"), {status: 503}));
    await poll();
    expect(screen.getByText("Private A")).toBeTruthy();
    expect(screen.getByLabelText("Message")).toBeTruthy();
    expect(screen.queryByLabelText("Retry")).toBeNull();
    expect(navigation.getCurrentRoute().params.chat_id).toBe("A");
    // The same interval remains alive and the next successful poll updates the conversation.
    network.getAllChatMessages.mockResolvedValueOnce([{m_id: "new", content: "Recovered",
        sender: {username: "me"}, time_sent: "2026-11-19T10:00:00Z", message_type: "Regular"}]);
    await poll();
    await screen.findByText("Recovered");
    expect(network.getAllChatMessages).toHaveBeenCalledTimes(3);
});

it.each(["notification", "list"])("returns to Buddies on an initial 403 for a %s entry", async entry => {
    const {network, handler, navigation, screen} = await setup();
    network.getAllChatMessages.mockRejectedValueOnce(Object.assign(new Error("Forbidden"), {status: 403}));
    act(() => entry === "notification" ? handler.receive(tap("A", "denied")) : openFromList(navigation, "A"));
    await waitFor(() => expect(network.getAllChatMessages).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
    // Both entry points must carry the notice through the nested tab/stack route params.
    expect(navigation.getCurrentRoute().params.chatAccessNotice).toBe("This chat is no longer available.");
    expect(screen.queryByText("Private A")).toBeNull();
    expect(screen.queryByLabelText("Message")).toBeNull();
});

it.each(["notification", "list"])("closes a %s chat when a later poll denies access", async entry => {
    const poll = manualPolling();
    const {network, handler, navigation, screen} = await setup();
    act(() => entry === "notification" ? handler.receive(tap("A", "removal")) : openFromList(navigation, "A"));
    await screen.findByText("Private A");
    network.getAllChatMessages.mockRejectedValueOnce(Object.assign(new Error("Forbidden"), {status: 403}));
    await poll();
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
    expect(screen.queryByText("Private A")).toBeNull();
    expect(screen.queryByLabelText("Message")).toBeNull();
});

it("clears notification entry behavior when normal navigation reuses the same chat", async () => {
    const {network, handler, navigation, screen} = await setup();
    act(() => handler.receive(tap("A", "original")));
    await screen.findByText("Private A");
    const key = navigation.getCurrentRoute().key;
    // Push the list alias above Chat so the existing chat route remains available for reuse.
    act(() => navigation.navigate("Tabs", {screen: "BuddiesTab", params: {screen: "Chats"}}));
    act(() => openFromList(navigation, "A"));
    await screen.findByText("Private A");
    await waitFor(() => expect(network.getAllChatMessages).toHaveBeenCalledTimes(2));
    expect(navigation.getCurrentRoute().key).toBe(key);
    expect(navigation.getCurrentRoute().params.fromNotification).toBe(false);
    expect(navigation.getCurrentRoute().params.notificationIdentifier).toBeUndefined();
    expect(network.getChats).toHaveBeenCalledTimes(1);
});

it("retries the first message request after access is confirmed without repeating the access check", async () => {
    const poll = manualPolling();
    const {network, handler, screen} = await setup();
    network.getAllChatMessages.mockRejectedValueOnce(new TypeError("Offline"));
    act(() => handler.receive(tap("A", "initial-outage")));
    await waitFor(() => expect(network.getAllChatMessages).toHaveBeenCalledTimes(1));
    expect(screen.queryByLabelText("Retry")).toBeNull();
    await poll();
    await screen.findByText("Private A");
    expect(network.getChats).toHaveBeenCalledTimes(1);
});

it("routes a denied shared Chat in another tab stack back to the Buddies chat list", async () => {
    const {network, navigation, screen} = await setup();
    network.getAllChatMessages.mockRejectedValueOnce(Object.assign(new Error("Missing chat"), {status: 404}));
    act(() => navigation.navigate("Tabs", {screen: "TodayTab", params: {
        screen: "Chat", initial: false, params: {chat_id: "A", fromNotification: false},
    }}));
    await waitFor(() => expect(network.getAllChatMessages).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
    expect(navigation.getCurrentRoute().params.chatAccessNotice).toBe("This chat is no longer available.");
    expect(screen.queryByLabelText("Message")).toBeNull();
});
