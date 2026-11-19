import "react-native-gesture-handler/jestSetup";
import React from "react";
import {Text} from "react-native";
import {act, render, waitFor} from "@testing-library/react-native";
import {NavigationContainer, createNavigationContainerRef} from "@react-navigation/native";
import {createStackNavigator} from "@react-navigation/stack";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {enableScreens} from "react-native-screens";
import {NetworkContext} from "../contexts/Networking";
import ChatScreen from "../screens/buddies/ChatScreen";
import {createNotificationNavigation} from "../utils/notificationNavigation";

jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-notifications", () => ({}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));
jest.useRealTimers();
enableScreens(false);

const Root = createStackNavigator();
const Tab = createBottomTabNavigator();
const Buddies = createStackNavigator();
const Placeholder = () => <Text>Home</Text>;
const BuddiesNavigator = () => (
    <Buddies.Navigator screenOptions={{headerShown: false, animationEnabled: false}}>
        <Buddies.Screen name="Buddies" component={Placeholder}/>
        {/* Match production: distinct chat IDs retain separate mounted stack entries. */}
        <Buddies.Screen name="Chat" component={ChatScreen} getId={({params}) => params?.chat_id}/>
        <Buddies.Screen name="chat" component={ChatScreen} getId={({params}) => params?.chat_id}/>
        <Buddies.Screen name="Group Settings" component={Placeholder}/>
    </Buddies.Navigator>
);
const Tabs = () => (
    <Tab.Navigator screenOptions={{headerShown: false}}>
        <Tab.Screen name="TodayTab" component={Placeholder}/>
        <Tab.Screen name="BuddiesTab" component={BuddiesNavigator}/>
    </Tab.Navigator>
);
const tap = (chat_id, identifier) => ({notification: {request: {
    identifier, content: {data: {type: "chat_member_added", chat_id}},
}}});
const deferred = () => {
    let resolve;
    const promise = new Promise((finish) => { resolve = finish; });
    return {promise, resolve};
};
// Use real group membership so a repeated tap exercises a valid hydrated chat.
const chat = (chat_id, name = chat_id) => ({chat_id, name,
    members: [{username: "me"}, {username: "sam"}, {username: "pat"}], admins: ["me"]});

async function setup() {
    const navigation = createNavigationContainerRef();
    const handler = createNotificationNavigation(() => navigation);
    const network = {
        username: "me", token: "test-token",
        getChats: jest.fn(),
        getAllChatMessages: jest.fn().mockResolvedValue([]),
        updateChatLastAccessTime: jest.fn(),
        fetchUserByUsername: jest.fn().mockResolvedValue({}),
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
    const stack = () => {
        const tabs = navigation.getRootState().routes[0].state;
        return tabs.routes.find((route) => route.name === "BuddiesTab").state;
    };
    return {navigation, handler, network, screen, stack};
}

it("keeps accessible chat B open when blurred chat A's missing-access response arrives late", async () => {
    const {navigation, handler, network, stack} = await setup();
    const pendingA = deferred();
    network.getChats.mockReturnValueOnce(pendingA.promise).mockResolvedValue([chat("B")]);
    act(() => handler.receive(tap("A", "tap-a")));
    await waitFor(() => expect(network.getChats).toHaveBeenCalledTimes(1));
    act(() => handler.receive(tap("B", "tap-b")));
    await waitFor(() => expect(navigation.getCurrentRoute().params?.name).toBe("B"));
    // A is still mounted below B; only a blur-aware lookup prevents its late navigation.
    expect(stack().routes.filter((route) => route.name === "Chat").map((route) => route.params.chat_id))
        .toEqual(["A", "B"]);
    await act(async () => { pendingA.resolve([chat("B")]); });
    expect(navigation.getCurrentRoute().name).toBe("Chat");
    expect(navigation.getCurrentRoute().params.chat_id).toBe("B");
    expect(stack().routes.some((route) => route.params?.chat_id === "A" && route.params?.name)).toBe(false);
});

it("ignores a pending chat lookup after switching to a different tab", async () => {
    const {navigation, handler, network} = await setup();
    const pending = deferred();
    network.getChats.mockReturnValue(pending.promise);
    act(() => handler.receive(tap("A", "tap-a")));
    await waitFor(() => expect(network.getChats).toHaveBeenCalledTimes(1));
    act(() => navigation.navigate("Tabs", {screen: "TodayTab"}));
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("TodayTab"));
    await act(async () => { pending.resolve([]); });
    expect(navigation.getCurrentRoute().name).toBe("TodayTab");
});

it("still returns to Buddies when the focused notification chat is inaccessible", async () => {
    const {navigation, handler, network} = await setup();
    network.getChats.mockResolvedValue([]);
    act(() => handler.receive(tap("missing", "tap-missing")));
    await waitFor(() => expect(network.getChats).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
    expect(navigation.getCurrentRoute().params.chatAccessNotice).toBe("This chat is no longer available.");
});

it.each(["Chat", "chat"])("preserves %s identity and Back behavior for ordinary app navigation", async (routeName) => {
    // Match Buddies/Profile navigate calls and verify how a retained chat behaves below settings.
    const {navigation, network, stack} = await setup();
    const open = (screen, params) => navigation.navigate("Tabs", {screen: "BuddiesTab", params: {
        screen, initial: false, params,
    }});
    const params = (id) => ({chat_id: id, name: id, chat_members: chat(id).members});
    act(() => open(routeName, params("A")));
    await waitFor(() => expect(navigation.getCurrentRoute().params?.chat_id).toBe("A"));
    const firstKey = navigation.getCurrentRoute().key;
    act(() => open(routeName, params("B")));
    await waitFor(() => expect(navigation.getCurrentRoute().params?.chat_id).toBe("B"));
    act(() => open("Group Settings", {chat_id: "B"}));
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Group Settings"));
    act(() => open(routeName, params("A")));
    await waitFor(() => expect(navigation.getCurrentRoute().key).toBe(firstKey));
    expect(stack().routes.map((route) => route.name)).toEqual(["Buddies", routeName]);
    expect(network.getChats).not.toHaveBeenCalled();
    act(() => navigation.goBack());
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
});

it("refreshes distinct taps for the same focused chat and keeps Buddies beneath it", async () => {
    const {navigation, handler, network, stack} = await setup();
    network.getChats.mockResolvedValueOnce([chat("B", "First title")])
        .mockResolvedValueOnce([chat("B", "Updated title")]);
    act(() => handler.receive(tap("B", "tap-1")));
    await waitFor(() => expect(navigation.getCurrentRoute().params?.name).toBe("First title"));
    const key = navigation.getCurrentRoute().key;
    act(() => handler.receive(tap("B", "tap-2")));
    await waitFor(() => expect(navigation.getCurrentRoute().params?.name).toBe("Updated title"));
    expect(navigation.getCurrentRoute().key).toBe(key);
    expect(network.getChats).toHaveBeenCalledTimes(2);
    expect(stack().routes.map((route) => route.name)).toEqual(["Buddies", "Chat"]);
    act(() => navigation.goBack());
    await waitFor(() => expect(navigation.getCurrentRoute().name).toBe("Buddies"));
});
