import React from "react";
import {render, fireEvent} from "@testing-library/react-native";
import {Provider as PaperProvider} from "react-native-paper";
import QuestCard from "../components/QuestCard";
import {NetworkContext} from "../contexts/Networking";

jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.mock("expo-notifications", () => ({addPushTokenListener: jest.fn()}));
jest.mock("@expo/vector-icons", () => ({
    MaterialIcons: "MaterialIcons",
    Ionicons: "Ionicons",
}));

const quest = {id: 1, name: "Take a walk", instructions: "Go outside.", estimated_time: 15};
const purchasedQuest = {...quest, name: "Shop quest", is_unlocked: true};

function renderQuestCard(props = {}) {
    return render(
        <PaperProvider>
            <NetworkContext.Provider value={{getChats: jest.fn().mockResolvedValue([])}}>
                <QuestCard item={quest} index={0} handleJourneyTap={jest.fn()} {...props}/>
            </NetworkContext.Provider>
        </PaperProvider>
    );
}

// The Hidden Quests tab shows cards in viewingOnly mode
function renderHiddenQuestCard(props = {}) {
    return renderQuestCard({viewingOnly: true, ...props});
}

describe("Restore button (Hidden Quests tab)", () => {
    it("shows Restore instead of View Quest or Start Quest", () => {
        const {getByText, queryByText} = renderHiddenQuestCard({onUnhide: jest.fn()});
        expect(getByText("Restore")).toBeTruthy();
        expect(queryByText("View Quest")).toBeNull();
        expect(queryByText("Start Quest")).toBeNull();
    });

    it("pressing Restore unhides that quest", () => {
        const onUnhide = jest.fn();
        const {getByText} = renderHiddenQuestCard({onUnhide});
        fireEvent.press(getByText("Restore"));
        expect(onUnhide).toHaveBeenCalledTimes(1);
        expect(onUnhide).toHaveBeenCalledWith(quest);
    });

    it("is not shown on screens that don't pass onUnhide", () => {
        const {getByText, queryByText} = renderHiddenQuestCard();
        expect(queryByText("Restore")).toBeNull();
        expect(getByText("View Quest")).toBeTruthy();
    });

    it("hide icon is not shown in the Hidden Quests tab", () => {
        const {UNSAFE_queryByProps} = renderHiddenQuestCard({onUnhide: jest.fn(), onHide: jest.fn()});
        expect(UNSAFE_queryByProps({name: "eye-off-outline"})).toBeNull();
    });
    //double taps of restore dont matter since two requests doesnt break backend so no need to test it
});

describe("Hide icon (Quests tab)", () => {
    it("pressing the hide icon asks to hide that quest", () => {
        const onHide = jest.fn();
        const {UNSAFE_getByProps} = renderQuestCard({onHide});
        fireEvent.press(UNSAFE_getByProps({name: "eye-off-outline"}));
        expect(onHide).toHaveBeenCalledTimes(1);
        expect(onHide).toHaveBeenCalledWith(quest);
    });

    it("is not shown on screens that don't pass onHide", () => {
        const {UNSAFE_queryByProps} = renderQuestCard();
        expect(UNSAFE_queryByProps({name: "eye-off-outline"})).toBeNull();
    });

    it("is not shown on purchased quests, since they can't be hidden", () => {
        const {UNSAFE_queryByProps} = renderQuestCard({item: purchasedQuest, onHide: jest.fn()});
        expect(UNSAFE_queryByProps({name: "eye-off-outline"})).toBeNull();
    });
});