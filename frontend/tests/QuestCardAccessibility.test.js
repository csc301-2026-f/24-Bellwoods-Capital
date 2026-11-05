import React from "react";
import "@testing-library/react-native/extend-expect";
import {act, fireEvent, render, screen} from "@testing-library/react-native";
import ChatQuestCard from "../components/ChatQuestCard";
import {NetworkContext} from "../contexts/Networking";
import QuestDetailScreen from "../screens/quest/QuestDetailScreen";
import QuestPickerScreen from "../screens/you/QuestPickerScreen";
import {QuestRow} from "../ui";
import {renderScreen} from "./helpers/renderScreen";

// Screen-reader labels for quests (from the quest accessibility work on main), on the redesigned screens.

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.useRealTimers();

const quest = {id: 1, name: "Take a walk", instructions: "Walk outside.", video: "https://example.com/v"};

it("names a shared quest card as a heading with a Start quest button", () => {
    render(
        <NetworkContext.Provider value={{journeys: []}}>
            <ChatQuestCard item={{...quest, difficulty: 3, estimated_time: 10}}/>
        </NetworkContext.Provider>
    );
    expect(screen.getByRole("header", {name: quest.name})).toBeTruthy();
    expect(screen.getByRole("button", {name: `Start quest: ${quest.name}`})).toBeTruthy();
});

it("reads a quest row as one button with its details", () => {
    const onPress = jest.fn();
    render(<QuestRow title={quest.name} meta="Kindness · 10 min" onPress={onPress}/>);
    fireEvent.press(screen.getByRole("button", {name: "View quest: Take a walk, Kindness · 10 min"}));
    expect(onPress).toHaveBeenCalled();
});

it("offers a row's long-press menu as a screen-reader action", () => {
    const onLongPress = jest.fn();
    render(<QuestRow title={quest.name} onPress={jest.fn()} onLongPress={onLongPress}/>);
    const row = screen.getByRole("button", {name: "View quest: Take a walk"});
    expect(row.props.accessibilityActions).toEqual([{name: "longpress", label: "More options"}]);
    fireEvent(row, "accessibilityAction", {nativeEvent: {actionName: "longpress"}});
    expect(onLongPress).toHaveBeenCalled();
});

it("labels the quest's icon buttons by what they do, and updates the favourite state", async () => {
    const network = {addToPlaylist: jest.fn().mockResolvedValue({})};
    renderScreen(QuestDetailScreen, {network, params: {quest}});

    expect(screen.getByRole("header", {name: quest.name})).toBeTruthy();
    expect(screen.getByRole("button", {name: `Play video for ${quest.name}`})).toBeTruthy();
    expect(screen.getByRole("button", {name: `Share ${quest.name}`})).toBeTruthy();
    expect(screen.getByRole("button", {name: `Start quest: ${quest.name}`})).toBeTruthy();

    const favourite = screen.getByRole("button", {name: `Add ${quest.name} to favourites`, selected: false});
    await act(async () => fireEvent.press(favourite));
    expect(network.addToPlaylist).toHaveBeenCalledWith(quest.id);
    expect(screen.getByRole("button", {name: `Remove ${quest.name} from favourites`, selected: true})).toBeTruthy();
});

it("exposes quest picker rows as checkboxes", async () => {
    renderScreen(QuestPickerScreen, {
        network: {getFeaturedQuests: jest.fn().mockResolvedValue([quest])},
        params: {selected: [], onQuestsSelected: jest.fn()},
    });
    const row = await screen.findByRole("checkbox", {name: `Select quest: ${quest.name}`});
    expect(row.props.accessibilityState).toMatchObject({checked: false});
    fireEvent.press(row);
    expect(screen.getByRole("checkbox", {name: `Select quest: ${quest.name}`}).props.accessibilityState).toMatchObject({checked: true});
});
