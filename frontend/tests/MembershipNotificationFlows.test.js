import {Alert} from "react-native";
import {act, fireEvent, waitFor} from "@testing-library/react-native";
import GroupSettingsScreen from "../screens/buddies/GroupSettingsScreen";
import ChatScreen from "../screens/buddies/ChatScreen";
import BuddiesScreen from "../screens/buddies/BuddiesScreen";
import {renderScreen, makeNavigation} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({}));
// Render sheet contents immediately so tests exercise actions without native modal animations.
jest.mock("../ui", () => ({...jest.requireActual("../ui"),
    Sheet: ({visible, children}) => visible ? children : null,
}));

describe("membership notification screen flows", () => {
    let network;
    beforeEach(() => {
        network = {
            getChatMembers: jest.fn().mockResolvedValue({members: [
                {username: "me", is_admin: true}, {username: "sam", is_admin: false},
            ]}),
            fetchUserByUsername: jest.fn().mockResolvedValue({}),
            getChats: jest.fn().mockResolvedValue([{chat_id: "chat-1", name: "Group"}]),
            fetchBuddy: jest.fn().mockResolvedValue(["alex"]),
            addMemberToChat: jest.fn().mockResolvedValue({success: true}),
            removeMemberFromChat: jest.fn().mockResolvedValue({success: true}),
            deleteChat: jest.fn().mockResolvedValue({chat_id: "chat-1"}),
            sendSystemMessage: jest.fn().mockResolvedValue({}),
            getAllChatMessages: jest.fn().mockResolvedValue([]),
            updateChatLastAccessTime: jest.fn(),
        };
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
    });
    afterEach(() => jest.restoreAllMocks());

    it("adding a member requests a silent history entry", async () => {
        // Check the screen actually opts out, rather than testing only the networking helper.
        const screen = renderScreen(GroupSettingsScreen, {network, params: {chat_id: "chat-1"}});
        fireEvent.press(await screen.findByText("Add members"));
        fireEvent.press(await screen.findByText("alex"));
        fireEvent.press(await screen.findByText("Add 1"));
        await waitFor(() => expect(network.sendSystemMessage).toHaveBeenCalledWith(
            "chat-1", "me added alex to the chat.", {notifyMembers: false}));
        expect(network.addMemberToChat).toHaveBeenCalledWith("chat-1", "alex");
        expect(network.sendSystemMessage).toHaveBeenCalledTimes(1);
    });

    it("removing a member requests a silent history entry after confirmation", async () => {
        const screen = renderScreen(GroupSettingsScreen, {network, params: {chat_id: "chat-1"}});
        fireEvent.press(await screen.findByText("@sam"));
        fireEvent.press(await screen.findByText("Remove from group"));
        const buttons = Alert.alert.mock.calls.at(-1)[2];
        await act(async () => { await buttons.find((button) => button.text === "Remove").onPress(); });
        expect(network.removeMemberFromChat).toHaveBeenCalledWith("chat-1", "sam");
        expect(network.sendSystemMessage).toHaveBeenCalledWith(
            "chat-1", "me removed sam from the chat.", {notifyMembers: false});
        expect(network.sendSystemMessage).toHaveBeenCalledTimes(1);
    });

    it("leaving lets the backend own history and exits only after success", async () => {
        const screen = renderScreen(GroupSettingsScreen, {network, params: {chat_id: "chat-1"}});
        await screen.findByText("@sam");
        fireEvent.press(screen.getByText("Leave group"));
        const buttons = Alert.alert.mock.calls.at(-1)[2];
        await act(async () => { await buttons.find((button) => button.text === "Leave").onPress(); });
        // The leave endpoint owns history so a rejected leave cannot create a false entry.
        expect(network.sendSystemMessage).not.toHaveBeenCalled();
        expect(network.deleteChat).toHaveBeenCalledWith("chat-1");
        expect(screen.navigation.popToTop).toHaveBeenCalledTimes(1);
    });

    it("a rejected leave creates no history and keeps the user in the group", async () => {
        // Failed admin/permission checks must not claim that the current user left.
        network.deleteChat.mockResolvedValue(null);
        const screen = renderScreen(GroupSettingsScreen, {network, params: {chat_id: "chat-1"}});
        await screen.findByText("@sam");
        fireEvent.press(screen.getByText("Leave group"));
        const buttons = Alert.alert.mock.calls.at(-1)[2];
        await act(async () => { await buttons.find((button) => button.text === "Leave").onPress(); });
        expect(network.sendSystemMessage).not.toHaveBeenCalled();
        expect(screen.navigation.popToTop).not.toHaveBeenCalled();
    });

    it("does not post removal history when the membership action fails", async () => {
        // Failed mutations must not accidentally send a second push or claim a successful removal.
        network.removeMemberFromChat.mockResolvedValue({success: false});
        const screen = renderScreen(GroupSettingsScreen, {network, params: {chat_id: "chat-1"}});
        fireEvent.press(await screen.findByText("@sam"));
        fireEvent.press(await screen.findByText("Remove from group"));
        const buttons = Alert.alert.mock.calls.at(-1)[2];
        await act(async () => { await buttons.find((button) => button.text === "Remove").onPress(); });
        expect(network.sendSystemMessage).not.toHaveBeenCalled();
    });

    it("returns to the chat list when a notification outlives chat access", async () => {
        // Exercise the actual ChatScreen fallback used by all membership notification routes.
        network.getChats.mockResolvedValue([]);
        const navigation = makeNavigation({setParams: jest.fn(), isFocused: () => true});
        renderScreen(ChatScreen, {network, navigation, params: {
            chat_id: "chat-1", fromNotification: true, notificationIdentifier: "old-membership",
        }});
        // The screen is shared by tab stacks; keep the notice on the actual Buddies destination.
        await waitFor(() => expect(navigation.navigate).toHaveBeenCalledWith("Tabs", {
            screen: "BuddiesTab", params: {screen: "Buddies", params: {
                chatAccessNotice: "This chat is no longer available.",
            }},
        }));
        expect(navigation.setParams).not.toHaveBeenCalled();
    });

    it("hydrates the relevant chat when the notification recipient still has access", async () => {
        const navigation = makeNavigation({setParams: jest.fn(), isFocused: () => true});
        renderScreen(ChatScreen, {network, navigation, params: {
            chat_id: "chat-1", fromNotification: true, notificationIdentifier: "new-membership",
        }});
        await waitFor(() => expect(navigation.setParams).toHaveBeenCalledWith(
            expect.objectContaining({name: "Group"})));
        expect(navigation.navigate).not.toHaveBeenCalledWith("Buddies");
    });

    it("explains the lost-access redirect and consumes the one-time notice", async () => {
        // The destination owns the toast; clearing its route param avoids replaying it on another visit.
        network.getChats.mockResolvedValue([]);
        network.getAllChatMetadata = jest.fn().mockResolvedValue({});
        network.fetchBuddyRequest = jest.fn().mockResolvedValue([]);
        const navigation = makeNavigation({setParams: jest.fn()});
        const screen = renderScreen(BuddiesScreen, {network, navigation, params: {
            chatAccessNotice: "This chat is no longer available.",
        }});
        expect(await screen.findByText("This chat is no longer available.")).toBeTruthy();
        expect(navigation.setParams).toHaveBeenCalledWith({chatAccessNotice: undefined});
    });
});
