import React from "react";
import {fireEvent, render, screen, waitFor} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import AddBuddiesScreen from "../screens/buddies/AddBuddiesScreen";
import BuddiesScreen from "../screens/buddies/BuddiesScreen";
import BuddyRequestsScreen from "../screens/buddies/BuddyRequestsScreen";
import {NetworkContext, NetworkContextProvider} from "../contexts/Networking";
import {makeNavigation, renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), requestMediaLibraryPermissionsAsync: jest.fn(),
    MediaTypeOptions: {Images: "Images"}}));
jest.mock("expo-notifications", () => ({scheduleNotificationAsync: jest.fn(async () => "id")}));
jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.useRealTimers();
// Several tests here wait for real animations (row swipes, the sheet sliding), which run slowly on a busy machine.
jest.setTimeout(20000);

// Partner feedback, Nov 2026: buddy requests arriving late, the profile's Add buddy button, and the
// Add buddies screen (people you may know, Pending, matching with someone new).

describe("buddy profile", () => {
    const profile = (extra = {}) => ({
        username: "robbie", firstname: "Robbie", lastname: "R", level: 3, xp_carryover: 40, is_private: false,
        public_quests: [{id: 588, name: "Testing on Nov 9", estimated_time: 5, is_user_quest: true,
            media: "https://res.cloudinary.com/demo/image/upload/v1/media/assets/x"}],
        ...extra,
    });
    const network = (extra = {}) => ({
        fetchBuddyByUsername: jest.fn(async () => false),
        fetchUserByUsername: jest.fn(async () => profile()),
        sendBuddyRequest: jest.fn(async () => "sent"),
        fetchBuddyRequest: jest.fn(async () => []),
        getChats: jest.fn(async () => []),
        createChat: jest.fn(async () => ({chat_id: "c1"})),
        sendSystemMessage: jest.fn(async () => true),
        ...extra,
    });

    it("sends a request and shows it was sent", async () => {
        const net = network();
        renderScreen(ProfileScreen, {network: net, params: {username: "robbie"}});
        fireEvent.press(await screen.findByText("Add buddy"));
        expect(await screen.findByText("Request sent")).toBeTruthy();
        expect(net.sendBuddyRequest).toHaveBeenCalledWith("robbie", {quiet: true});
        expect(screen.getByText("Buddy request sent")).toBeTruthy();
    });

    it("shows a request you already sent", async () => {
        renderScreen(ProfileScreen, {network: network({fetchUserByUsername: jest.fn(async () => profile({request_status: "sent"}))}),
            params: {username: "robbie"}});
        expect(await screen.findByText("Request sent")).toBeTruthy();
    });

    it("accepts their request from the profile and starts a chat", async () => {
        const net = network({
            fetchUserByUsername: jest.fn(async () => profile({request_status: "received"})),
            sendBuddyRequest: jest.fn(async () => "buddies"),
        });
        renderScreen(ProfileScreen, {network: net, params: {username: "robbie"}});
        fireEvent.press(await screen.findByText("Accept buddy request"));
        expect(await screen.findByText("Message")).toBeTruthy();
        await waitFor(() => expect(net.createChat).toHaveBeenCalled());
    });
});

describe("Add buddies", () => {
    const people = [
        {username: "ana", firstname: "Ana", lastname: "B", mutual_count: 1, mutual_names: ["robbie"], status: null},
        {username: "cy", firstname: "Cy", lastname: "D", mutual_count: 2, mutual_names: ["robbie", "sam"], status: "received"},
    ];
    const network = (extra = {}) => ({
        buddy_requests: ["cy"],
        fetchBuddyRequest: jest.fn(async () => ["cy"]),
        getSuggestedBuddies: jest.fn(async (q) => (q ? {users: [{username: "bo", firstname: "Bo", lastname: "E",
            status: "sent", mutual_count: 0}], pending: []} : {users: people, pending: []})),
        getChats: jest.fn(async () => []),
        createChat: jest.fn(async () => ({chat_id: "c1"})),
        sendSystemMessage: jest.fn(async () => true),
        sendBuddyRequest: jest.fn(async () => "sent"),
        updateSuggestedUsers: jest.fn(async () => ["bo"]),
        getRealName: jest.fn(async () => "Bo E"),
        sendRandomNonBuddyRequest: jest.fn(),
        fetchAllUsers: jest.fn(async () => [{username: "me"}, {username: "zed", firstname: "Zed", monthly_xp: 5},
            {username: "yan", firstname: "Yan", monthly_xp: 50}, {username: "buddy1", firstname: "B"}]),
        fetchBuddy: jest.fn(async () => [{username: "buddy1"}]),
        getRandomNonBuddy: jest.fn(async () => ({username: "dana"})),
        fetchUserByUsername: jest.fn(async (u) => ({username: u, firstname: "Dana", lastname: "Q", level: 4,
            bio: "Morning runner"})),
        ...extra,
    });
    const many = (n, reason = null) => Array.from({length: n}, (_, i) => ({
        username: `user${i}`, firstname: `User${i}`, lastname: "X", mutual_count: 0, status: null, reason,
    }));

    it("shows people you may know with mutual buddies", async () => {
        renderScreen(AddBuddiesScreen, {network: network()});
        expect(await screen.findByText("People you may know")).toBeTruthy();
        expect(screen.getByText("Buddies with robbie")).toBeTruthy();
        expect(screen.getByText("2 mutual buddies")).toBeTruthy();
        expect(screen.getByText("Accept")).toBeTruthy();
    });

    it("shows three people until you tap Show more", async () => {
        renderScreen(AddBuddiesScreen, {network: network({getSuggestedBuddies: jest.fn(async () => ({users: many(12, "Also into sleep"), pending: []}))})});
        expect(await screen.findByText("User2 X")).toBeTruthy();
        expect(screen.queryByText("User3 X")).toBeNull();
        fireEvent.press(screen.getByText("Show more"));
        expect(screen.getByText("User9 X")).toBeTruthy();
        expect(screen.queryByText("User10 X")).toBeNull();
        fireEvent.press(screen.getByText("Show less"));
        expect(screen.queryByText("User3 X")).toBeNull();
    });

    it("calls them Other users when nothing links you", async () => {
        renderScreen(AddBuddiesScreen, {network: network({getSuggestedBuddies: jest.fn(async () => ({users: many(2), pending: []}))})});
        expect(await screen.findByText("Other users")).toBeTruthy();
        expect(screen.queryByText("Show more")).toBeNull();
    });

    it("shows the server's reason for each person", async () => {
        renderScreen(AddBuddiesScreen, {network: network({getSuggestedBuddies: jest.fn(async () => ({users: [
            {username: "dee", firstname: "Dee", lastname: "Y", status: null, reason: "In Morning walkers with you"},
        ], pending: []}))})});
        expect(await screen.findByText("In Morning walkers with you")).toBeTruthy();
    });

    it("suggests active non-buddies on an older server", async () => {
        renderScreen(AddBuddiesScreen, {network: network({getSuggestedBuddies: jest.fn(async () => null)})});
        expect(await screen.findByText("Other users")).toBeTruthy();
        expect(screen.getByText("@yan")).toBeTruthy();
        expect(screen.getByText("@zed")).toBeTruthy();
        expect(screen.queryByText("@buddy1")).toBeNull();
        expect(screen.queryByText("@me")).toBeNull();
    });

    it("no longer asks for your contacts", async () => {
        renderScreen(AddBuddiesScreen, {network: network()});
        await screen.findByText("People you may know");
        expect(screen.queryByText("From your contacts")).toBeNull();
        expect(screen.queryByText("Invite friends")).toBeNull();
    });

    it("still says something when there's no one to suggest", async () => {
        renderScreen(AddBuddiesScreen, {network: network({getSuggestedBuddies: jest.fn(async () => ({users: [], pending: []}))})});
        expect(await screen.findByText(/No one to suggest yet/)).toBeTruthy();
    });

    it("shows who Meet someone new picked before sending anything", async () => {
        const net = network();
        renderScreen(AddBuddiesScreen, {network: net});
        fireEvent.press(await screen.findByText("Match me with someone"));
        expect(await screen.findByText("Dana Q")).toBeTruthy();
        expect(screen.getByText("@dana · Level 4")).toBeTruthy();
        expect(screen.getByText("Morning runner")).toBeTruthy();
        expect(net.sendBuddyRequest).not.toHaveBeenCalled();
        fireEvent.press(screen.getByLabelText("Send Dana Q a buddy request"));
        expect(await screen.findByText("Buddy request sent to Dana")).toBeTruthy();
        expect(net.sendBuddyRequest).toHaveBeenCalledWith("dana", {quiet: true});
        expect(screen.getByText("Pending")).toBeTruthy();
    });

    it("sends nothing when you cancel the match", async () => {
        const net = network();
        renderScreen(AddBuddiesScreen, {network: net});
        fireEvent.press(await screen.findByText("Match me with someone"));
        fireEvent.press(await screen.findByText("Cancel"));
        await waitFor(() => expect(screen.queryByText("Dana Q")).toBeNull());
        expect(net.sendBuddyRequest).not.toHaveBeenCalled();
    });

    it("can pick someone else", async () => {
        const net = network();
        renderScreen(AddBuddiesScreen, {network: net});
        fireEvent.press(await screen.findByText("Match me with someone"));
        fireEvent.press(await screen.findByText("Show me someone else"));
        await waitFor(() => expect(net.getRandomNonBuddy).toHaveBeenCalledTimes(2));
        expect(await screen.findByText("Dana Q")).toBeTruthy(); // back up again with the new pick
    });

    it("says so when there's no one left to match", async () => {
        renderScreen(AddBuddiesScreen, {network: network({getRandomNonBuddy: jest.fn(async () => ({none: true}))})});
        fireEvent.press(await screen.findByText("Match me with someone"));
        expect(await screen.findByText("No one new right now")).toBeTruthy();
    });

    it("moves someone you add from the list into Pending", async () => {
        const net = network();
        renderScreen(AddBuddiesScreen, {network: net});
        fireEvent.press(await screen.findByLabelText("Add Ana B as a buddy"));
        // Waits for the row to swipe away first.
        expect(await screen.findByText("Pending", {}, {timeout: 10000})).toBeTruthy();
        expect(screen.getByText("Requested")).toBeTruthy();
        expect(screen.getAllByText("Ana B")).toHaveLength(1);
        expect(net.sendBuddyRequest).toHaveBeenCalledWith("ana", {quiet: true});
    });

    it("removes someone you accept from the list and shows the New buddy card", async () => {
        const net = network({sendBuddyRequest: jest.fn(async () => "buddies")});
        renderScreen(AddBuddiesScreen, {network: net});
        fireEvent.press(await screen.findByLabelText("Accept Cy D as a buddy"));
        expect(await screen.findByText("New buddy")).toBeTruthy();
        await waitFor(() => expect(screen.queryByText("Cy D")).toBeNull(), {timeout: 10000});
        expect(screen.queryByText("Pending")).toBeNull();
        await waitFor(() => expect(net.createChat).toHaveBeenCalled());
    });

    it("lists requests you've sent under Pending", async () => {
        renderScreen(AddBuddiesScreen, {network: network({getSuggestedBuddies: jest.fn(async () => ({users: people,
            pending: [{username: "eli", firstname: "Eli", lastname: "F", status: "sent"}]}))})});
        expect(await screen.findByText("Pending")).toBeTruthy();
        expect(screen.getByText("Eli F")).toBeTruthy();
        expect(screen.getByText("Requested")).toBeTruthy();
    });

    it("filters to what you type", async () => {
        const net = network();
        renderScreen(AddBuddiesScreen, {network: net});
        await screen.findByText("People you may know");
        fireEvent.changeText(screen.getByLabelText("Search by name or username"), "bo");
        expect(await screen.findByText("@bo")).toBeTruthy();
        expect(net.getSuggestedBuddies).toHaveBeenLastCalledWith("bo");
        expect(screen.queryByText("People you may know")).toBeNull();
    });

    it("falls back to the old username search on an older server", async () => {
        const net = network({getSuggestedBuddies: jest.fn(async () => null)});
        renderScreen(AddBuddiesScreen, {network: net});
        await waitFor(() => expect(net.getSuggestedBuddies).toHaveBeenCalled());
        fireEvent.changeText(screen.getByLabelText("Search by name or username"), "bo");
        expect(await screen.findByText("Bo E")).toBeTruthy();
    });
});

describe("Buddies badge", () => {
    const network = (live) => ({
        buddy_requests: live,
        getChats: jest.fn(async () => []),
        getAllChatMetadata: jest.fn(async () => ({})),
        fetchBuddyRequest: jest.fn(async () => ["sam"]), // what the screen loaded earlier
    });

    it("shows the live count", async () => {
        renderScreen(BuddiesScreen, {network: network(["sam", "bo"])});
        expect(await screen.findByText("2 buddy requests")).toBeTruthy();
    });

    it("goes away once the live list is empty, even if the screen loaded one earlier", async () => {
        const net = network([]);
        renderScreen(BuddiesScreen, {network: net});
        await waitFor(() => expect(net.fetchBuddyRequest).toHaveBeenCalled());
        expect(screen.queryByText(/buddy request/)).toBeNull();
    });

    it("clears notification flags when opening a conversation from the real chat list", async () => {
        const net = {...network([]), getChats: jest.fn(async () => [{chat_id: "A", name: "Study group",
            members: [{username: "me"}, {username: "sam"}, {username: "alex"}], admins: ["me"]}])};
        const {navigation} = renderScreen(BuddiesScreen, {network: net});
        fireEvent.press(await screen.findByText("Study group"));
        expect(navigation.navigate).toHaveBeenCalledWith("Chat", expect.objectContaining({
            chat_id: "A", fromNotification: false, notificationIdentifier: undefined,
        }));
    });
});

describe("Buddy requests screen", () => {
    it("drops a request that was withdrawn while the screen is open", async () => {
        let server = ["sam", "robbie"];
        const network = (live) => ({
            username: "me", journeys: [], token: "t", buddy_requests: live,
            fetchBuddyRequest: jest.fn(async () => server),
            fetchUserByUsername: jest.fn(async (username) => ({username, firstname: username})),
        });
        const navigation = makeNavigation();
        const tree = (value) => (
            <NetworkContext.Provider value={value}>
                <BuddyRequestsScreen navigation={navigation} route={{params: {}}}/>
            </NetworkContext.Provider>
        );
        const {rerender} = render(tree(network(["sam", "robbie"])));
        await screen.findByText("robbie");
        // robbie withdraws: the app's check every few seconds sees it, with no new names.
        server = ["sam"];
        rerender(tree(network(["sam"])));
        await waitFor(() => expect(screen.queryByText("robbie")).toBeNull());
        expect(screen.getByText("sam")).toBeTruthy();
    });
});

describe("buddy requests in Networking", () => {
    const Notifications = require("expo-notifications");
    const originalFetch = global.fetch;
    let provider;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        provider.setState = (update) => {
            const changes = typeof update === "function" ? update(provider.state) : update;
            provider.state = {...provider.state, ...changes};
        };
        provider.state = {...provider.state, token: "abc", username: "me"};
        Notifications.scheduleNotificationAsync.mockClear();
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    const serverReturns = (requests) => {
        global.fetch = jest.fn(async () => ({ok: true, json: async () => ({requests})}));
    };

    it("refreshes new requests without duplicating backend notification delivery", async () => {
        // Keep the base branch's list-refresh coverage while preserving this PR's single push source.
        serverReturns(["sam"]);
        await provider.fetchBuddyRequest(); // Fetching requests must not duplicate the server's push.
        expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
        serverReturns(["sam", "robbie"]);
        await provider.fetchBuddyRequest();
        expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
        expect(provider.state.buddy_requests).toEqual(["sam", "robbie"]);
    });

    it("stays quiet with notify: false", async () => {
        serverReturns([]);
        await provider.fetchBuddyRequest();
        serverReturns(["robbie"]);
        await provider.fetchBuddyRequest({notify: false});
        expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it("reports what happened to a buddy request", async () => {
        for (const [response, expected] of [["Buddy request sent!", "sent"], ["Buddies!", "buddies"],
            ["Already buddy!", "already_buddies"], ["No such user", "no_user"]]) {
            global.fetch = jest.fn(async () => ({ok: true, json: async () => ({response})}));
            await expect(provider.sendBuddyRequest("robbie", {quiet: true})).resolves.toBe(expected);
        }
        global.fetch = jest.fn(async () => ({ok: false}));
        await expect(provider.sendBuddyRequest("robbie", {quiet: true})).resolves.toBeNull();
    });

    it("loads suggestions with the search text", async () => {
        global.fetch = jest.fn(async () => ({ok: true, json: async () => ({users: [{username: "ana"}]})}));
        await expect(provider.getSuggestedBuddies("an a")).resolves.toEqual({users: [{username: "ana"}], pending: []});
        expect(global.fetch.mock.calls[0][0]).toBe("http://backend.test/api/auth/suggested-buddies/?q=an%20a");
        global.fetch = jest.fn(async () => ({ok: false}));
        await expect(provider.getSuggestedBuddies()).resolves.toBeNull();
    });

    it("checks for requests only while signed in and the app is open", () => {
        const {AppState} = require("react-native");
        const original = Object.getOwnPropertyDescriptor(AppState, "currentState");
        const setAppState = (value) => Object.defineProperty(AppState, "currentState", {value, configurable: true});
        try {
            provider.fetchBuddyRequest = jest.fn();
            setAppState("active");
            provider.pollBuddyRequests();
            expect(provider.fetchBuddyRequest).toHaveBeenCalledTimes(1);
            setAppState("background");
            provider.pollBuddyRequests();
            setAppState("active");
            provider.state = {...provider.state, token: null};
            provider.pollBuddyRequests();
            expect(provider.fetchBuddyRequest).toHaveBeenCalledTimes(1);
        } finally {
            Object.defineProperty(AppState, "currentState", original);
        }
    });
});
