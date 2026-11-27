import React from "react";
import {waitFor} from "@testing-library/react-native";
import ChatScreen from "../screens/buddies/ChatScreen";
import {makeNavigation, renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatQuestCard", () => ({__esModule: true, default: () => null}));
jest.useRealTimers();

it("adds submitted quests from invite and legacy shares, but skips explicit shares", async () => {
    const addSharedQuest = jest.fn();
    const messages = [
        {id: 1, message_type: "Share Submitted Quest", share_purpose: "invite", submitted_quest: {id: 10, name: "Invite"},
            sender: {username: "sam"}, time_sent: "2026-01-01T12:00:00Z"},
        {id: 2, message_type: "Share Submitted Quest", share_purpose: "", submitted_quest: {id: 11, name: "Legacy"},
            sender: {username: "sam"}, time_sent: "2026-01-01T12:01:00Z"},
        {id: 3, message_type: "Share Submitted Quest", share_purpose: "share", submitted_quest: {id: 12, name: "Share"},
            sender: {username: "sam"}, time_sent: "2026-01-01T12:02:00Z"},
    ];
    const network = {
        getAllChatMessages: jest.fn().mockResolvedValue(messages),
        fetchUserByUsername: jest.fn().mockResolvedValue({}),
        addSharedQuest,
        updateChatLastAccessTime: jest.fn(),
    };

    renderScreen(ChatScreen, {network, navigation: makeNavigation({isFocused: () => true}), params: {chat_id: "c1", chat_members: [{username: "me"}, {username: "sam"}]}});

    await waitFor(() => expect(addSharedQuest).toHaveBeenCalledTimes(2));
    expect(addSharedQuest).toHaveBeenNthCalledWith(1, 10);
    expect(addSharedQuest).toHaveBeenNthCalledWith(2, 11);
    expect(addSharedQuest).not.toHaveBeenCalledWith(12);
});
