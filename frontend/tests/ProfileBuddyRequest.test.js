import React from "react";
import {Alert} from "react-native";
import {fireEvent, waitFor} from "@testing-library/react-native";
import ProfileScreen from "../screens/buddies/ProfileScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("expo-image-picker", () => ({}));
jest.mock("expo-notifications", () => ({scheduleNotificationAsync: jest.fn()}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));
jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

const profile = {username: "bob", firstname: "Bob", lastname: "Lee", public_quests: [], achievements: []};

describe("ProfileScreen buddy request", () => {
    let network;

    beforeEach(() => {
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
        network = {
            username: "alice",
            fetchBuddyRelationship: jest.fn().mockResolvedValue("none"),
            fetchUserByUsername: jest.fn().mockResolvedValue(profile),
            sendBuddyRequest: jest.fn().mockResolvedValue({ok: true, code: "sent"}),
            getChats: jest.fn().mockResolvedValue([]),
            createChat: jest.fn().mockResolvedValue({chat_id: "chat-1"}),
            sendSystemMessage: jest.fn().mockResolvedValue(true),
            removeBuddy: jest.fn(),
            addSharedQuest: jest.fn(),
        };
    });

    afterEach(() => jest.restoreAllMocks());

    it("sends a request and shows the pending state", async () => {
        const {findByText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        fireEvent.press(await findByText("Add buddy"));

        await waitFor(() => expect(network.sendBuddyRequest).toHaveBeenCalledWith("bob"));
        expect(await findByText("Request sent")).toBeTruthy();
    });

    it.each(["sent", "already_pending"])("shows successful feedback for %s", async code => {
        network.sendBuddyRequest.mockResolvedValue({ok: true, code});
        const {findByText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        fireEvent.press(await findByText("Add buddy"));
        expect(await findByText("Request sent")).toBeTruthy();
    });

    it.each([
        ["now_buddies", "Friend Request Successful"],
        ["already_buddies", "Already Friends"],
    ])("updates to buddy state for %s", async (code, alertTitle) => {
        network.sendBuddyRequest.mockResolvedValue({ok: true, code});
        const {findByText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        fireEvent.press(await findByText("Add buddy"));
        await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith(alertTitle, expect.any(String)));
        expect(await findByText("Message")).toBeTruthy();
    });

    it.each([
        ["same_user", "Friend Request Unsuccessful"],
        ["no_such_user", "Friend Request Unsuccessful"],
        ["network_error", "Couldn’t send friend request"],
        ["request_failed", "Couldn’t send friend request"],
    ])("shows failure feedback for %s", async (code, alertTitle) => {
        network.sendBuddyRequest.mockResolvedValue({ok: false, code});
        const {findByText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        fireEvent.press(await findByText("Add buddy"));
        await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith(alertTitle, expect.any(String)));
    });

    it("prevents a second request while the first is pending", async () => {
        let finishRequest;
        network.sendBuddyRequest.mockReturnValue(new Promise(resolve => {finishRequest = resolve;}));
        const {findByText, findByLabelText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        fireEvent.press(await findByText("Add buddy"));
        fireEvent.press(await findByLabelText("@bob"));
        expect(network.sendBuddyRequest).toHaveBeenCalledTimes(1);

        finishRequest({ok: true, code: "sent"});
        await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    });

    it("accepts an incoming request and switches to Message", async () => {
        network.fetchBuddyRelationship.mockResolvedValue("incoming");
        network.acceptBuddyRequest = jest.fn().mockResolvedValue(true);
        const {findByText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        fireEvent.press(await findByText("Accept"));
        expect(network.acceptBuddyRequest).toHaveBeenCalledWith("bob");
        expect(await findByText("Message")).toBeTruthy();
    });

    it("declines an incoming request and returns to Add buddy", async () => {
        network.fetchBuddyRelationship.mockResolvedValue("incoming");
        network.rejectBuddyRequest = jest.fn().mockResolvedValue(true);
        const {findByText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        fireEvent.press(await findByText("Decline"));
        expect(network.rejectBuddyRequest).toHaveBeenCalledWith("bob");
        expect(await findByText("Add buddy")).toBeTruthy();
    });

    it("shows an outgoing request as pending without an Add buddy action", async () => {
        network.fetchBuddyRelationship.mockResolvedValue("outgoing");
        const {findByText, queryByText} = renderScreen(ProfileScreen, {network, params: {username: "bob"}});
        expect(await findByText("Request sent")).toBeTruthy();
        expect(queryByText("Add buddy")).toBeNull();
    });
});
