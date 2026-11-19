import {Alert} from "react-native";
import {waitFor} from "@testing-library/react-native";
import * as Notifications from "expo-notifications";
import {NetworkContextProvider} from "../contexts/Networking";
import BuddiesScreen from "../screens/buddies/BuddiesScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("expo-notifications", () => ({scheduleNotificationAsync: jest.fn(), presentNotificationAsync: jest.fn()}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));
jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

describe("opening the Buddies tab after receiving a notification", () => {
    const originalFetch = global.fetch;
    afterEach(() => {
        global.fetch = originalFetch;
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    it.each([{requests: []}, {requests: ["sam"]}])("refreshes requests $requests repeatedly without presenting another alert", async ({requests}) => {
        // Use the real networking helpers: screen-only mocks would hide a local notification side effect.
        const provider = new NetworkContextProvider({});
        provider.state.username = "me";
        provider.state.token = "test-token";
        provider.setState = jest.fn((update) => {
            provider.state = {...provider.state, ...(typeof update === 'function' ? update(provider.state) : update)};
        });
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
        global.fetch = jest.fn(async (url) => {
            if (url.endsWith('/api/messages/chats')) return {ok: true, json: async () => []};
            if (url.endsWith('/api/messages/get-all-chat-metadata')) return {ok: true, json: async () => ({})};
            if (url.endsWith('/api/auth/fetch_buddy_request/')) return {ok: true, json: async () => ({requests})};
            throw new Error('Unexpected request on opening Buddies: ' + url);
        });
        const network = {
            getChats: provider.getChats,
            getAllChatMetadata: provider.getAllChatMetadata,
            fetchBuddyRequest: provider.fetchBuddyRequest,
        };
        // Leaving and reopening must never turn a pending buddy request into another notification.
        for (let opening = 1; opening <= 3; opening++) {
            const screen = renderScreen(BuddiesScreen, {network});
            await waitFor(() => expect(provider.setState).toHaveBeenCalledTimes(opening * 2));
            await screen.findByText("Thrive is better with a buddy");
            screen.unmount();
        }
        expect(global.fetch).toHaveBeenCalledTimes(9);
        expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
        expect(Notifications.presentNotificationAsync).not.toHaveBeenCalled();
        expect(Alert.alert).not.toHaveBeenCalled();
    });
});
