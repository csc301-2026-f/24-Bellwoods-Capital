import React from "react";
import {Alert} from "react-native";
import {act, fireEvent, screen} from "@testing-library/react-native";
import {LibraryList} from "../components/LibraryList";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
// A stand-in chat picker: while it's open, it shows one chat you can pick.
jest.mock("../components/ChatSelectModal", () => {
    const mockReact = require("react");
    const {Text} = require("react-native");
    return {
        ChatSelectModal: ({visible, onPressChatRoom}) => (visible
            ? mockReact.createElement(Text, {onPress: () => onPressChatRoom({chat_id: 7})}, "Pick chat 7")
            : null),
    };
});

const myQuest = {id: 11, name: "Evening walk", is_user_quest: true};
const myJourney = {id: 21, name: "Calm week", quests: [{id: 11}, {id: 12}]};

// Renders one section the way You → Library and Explore → Created use it.
const renderList = (section, extra = {}) => {
    const onToast = jest.fn();
    const network = {
        getPlaylistQuests: jest.fn().mockResolvedValue([]),
        getFavouriteJourneys: jest.fn().mockResolvedValue([]),
        getSharedQuests: jest.fn().mockResolvedValue([]),
        getUserQuests: jest.fn().mockResolvedValue([myQuest]),
        getCreatedJourneys: jest.fn().mockResolvedValue([myJourney]),
        deleteUserSubmittedQuest: jest.fn().mockResolvedValue(true),
        sendSharedSubmittedQuestMessage: jest.fn().mockResolvedValue(true),
        ...extra,
    };
    const List = ({navigation}) => <LibraryList section={section} navigation={navigation} onToast={onToast}/>;
    return {...renderScreen(List, {network}), network, onToast};
};
const findQuestRow = () => screen.findByRole("button", {name: /^View quest: Evening walk/});

describe("Library list: Created sections (shared by Library and Explore)", () => {
    it("lists the quests you made and opens one when tapped", async () => {
        const {navigation} = renderList("Created-Quests");
        fireEvent.press(await findQuestRow());
        expect(navigation.navigate).toHaveBeenCalledWith("Quest Details", {quest: myQuest, journey: null});
    });

    it("opens the quest form from Create a quest", async () => {
        const {navigation} = renderList("Created-Quests");
        await findQuestRow();
        fireEvent.press(screen.getByText("Create a quest"));
        expect(navigation.navigate).toHaveBeenCalledWith("Create Quest");
    });

    it("shows the empty state, with Create a quest, when you haven't made any", async () => {
        const {navigation} = renderList("Created-Quests", {getUserQuests: jest.fn().mockResolvedValue([])});
        expect(await screen.findByText("No quests yet")).toBeTruthy();
        fireEvent.press(screen.getByText("Create a quest"));
        expect(navigation.navigate).toHaveBeenCalledWith("Create Quest");
    });

    it("press and hold, then Edit quest, opens the form with that quest", async () => {
        const {navigation} = renderList("Created-Quests");
        fireEvent(await findQuestRow(), "longPress");
        fireEvent.press(await screen.findByText("Edit quest"));
        expect(navigation.navigate).toHaveBeenCalledWith("Edit Quest", {quest: myQuest});
    });

    it("asks before deleting, then deletes, confirms and reloads the list", async () => {
        const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
        const {network, onToast} = renderList("Created-Quests");
        fireEvent(await findQuestRow(), "longPress");
        fireEvent.press(await screen.findByText("Delete quest"));
        expect(alert).toHaveBeenCalledWith("Delete this quest?", expect.any(String), expect.any(Array));
        expect(network.deleteUserSubmittedQuest).not.toHaveBeenCalled();

        const deleteButton = alert.mock.calls[0][2].find((b) => b.text === "Delete");
        await act(async () => { await deleteButton.onPress(); });
        expect(network.deleteUserSubmittedQuest).toHaveBeenCalledWith(11);
        expect(onToast).toHaveBeenCalledWith("Quest deleted");
        expect(network.getUserQuests).toHaveBeenCalledTimes(2);
        alert.mockRestore();
    });

    it("opens Share Quest to invite a buddy to a quest you made", async () => {
        const {navigation} = renderList("Created-Quests");
        fireEvent(await findQuestRow(), "longPress");
        fireEvent.press(await screen.findByText("Share with a buddy"));
        expect(navigation.navigate).toHaveBeenCalledWith("Share Quest",
            expect.objectContaining({quest: expect.objectContaining({id: 11}), purpose: "invite"}));
    });

    it("keeps sharing available for user-created quests", async () => {
        const {navigation} = renderList("Created-Quests");
        fireEvent(await findQuestRow(), "longPress");
        fireEvent.press(await screen.findByText("Share with a buddy"));
        expect(navigation.navigate).toHaveBeenCalledWith("Share Quest",
            expect.objectContaining({quest: expect.objectContaining({is_user_quest: true}), purpose: "invite"}));
    });

    it("lists the journeys you made; tap opens one and press and hold only offers Edit journey", async () => {
        const {navigation} = renderList("Created-Journeys");
        const row = await screen.findByRole("button", {name: "View journey: Calm week"});
        expect(screen.getByText("2 quests")).toBeTruthy();
        fireEvent.press(row);
        expect(navigation.navigate).toHaveBeenCalledWith("Journey Details", {journey: myJourney});

        fireEvent(row, "longPress");
        expect(await screen.findByText("Edit journey")).toBeTruthy();
        expect(screen.queryByText("Share with a buddy")).toBeNull();
        expect(screen.queryByText("Delete quest")).toBeNull();
        fireEvent.press(screen.getByText("Edit journey"));
        expect(navigation.navigate).toHaveBeenCalledWith("Edit Journey", {journey: myJourney});
    });

    it("opens the journey form from Create a journey", async () => {
        const {navigation} = renderList("Created-Journeys");
        await screen.findByText("Calm week");
        fireEvent.press(screen.getByText("Create a journey"));
        expect(navigation.navigate).toHaveBeenCalledWith("Create Journey");
    });
});
