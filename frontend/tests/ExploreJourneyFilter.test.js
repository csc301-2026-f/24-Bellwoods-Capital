import React from "react";
import {fireEvent, screen, within} from "@testing-library/react-native";
import ExploreScreen from "../screens/explore/ExploreScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.useRealTimers();

const journeys = [
    {id: 1, name: "Kindness", tags: ["social"], quests: [{id: 10}]},
    {id: 2, name: "Sleep", tags: ["rest"], quests: [{id: 11}]},
];

const renderExplore = () => renderScreen(ExploreScreen, {
    network: {
        journeys,
        getFeaturedQuests: jest.fn().mockResolvedValue([]),
        fetchQuestHistory: jest.fn().mockResolvedValue([]),
        getActiveJourneys: jest.fn().mockResolvedValue([]),
        getCoins: jest.fn().mockResolvedValue(0),
        getFeaturedJourneys: jest.fn().mockResolvedValue(journeys),
        getHiddenQuests: jest.fn().mockResolvedValue([]),
    },
});

// The filter sheet is a React Native Modal, which the test renderer mounts twice.
const filterSheet = () => within(screen.getAllByTestId("filter-scroll")[0]);

describe("Explore journey filtering", () => {
    it("passes the journey mapped to the quest when sharing from its options", async () => {
        const quest = {id: 10, name: "Walk outside"};
        const navigation = {navigate: jest.fn()};
        renderScreen(ExploreScreen, {
            navigation,
            network: {
                journeys,
                getFeaturedQuests: jest.fn().mockResolvedValue([quest]),
                fetchQuestHistory: jest.fn().mockResolvedValue([]),
                getActiveJourneys: jest.fn().mockResolvedValue([]),
                getCoins: jest.fn().mockResolvedValue(0),
                getHiddenQuests: jest.fn().mockResolvedValue([]),
            },
        });
        fireEvent(await screen.findByText("Walk outside"), "longPress");
        fireEvent.press(await screen.findByText("Share with a buddy"));
        expect(navigation.navigate).toHaveBeenCalledWith("Share Quest", {
            quest, journey: journeys[0], purpose: "invite",
        });
    });

    it("searches the journey checklist and keeps a selection that is hidden by the search", async () => {
        renderExplore();
        fireEvent.press(await screen.findByTestId("filter-button"));

        fireEvent.press(filterSheet().getByRole("checkbox", {name: "Kindness"}));
        fireEvent.changeText(filterSheet().getByLabelText("Search journeys"), "sleep");

        expect(filterSheet().queryByRole("checkbox", {name: "Kindness"})).toBeNull();
        expect(filterSheet().getByRole("checkbox", {name: "Sleep", checked: false})).toBeTruthy();
        expect(filterSheet().getByText("1 of 2")).toBeTruthy();
        expect(filterSheet().getByText("1 selected")).toBeTruthy();
    });

    it("restores the journey list when the search is cleared", async () => {
        renderExplore();
        fireEvent.press(await screen.findByTestId("filter-button"));

        fireEvent.changeText(filterSheet().getByLabelText("Search journeys"), "zzzz");
        expect(filterSheet().getByText("No journeys match")).toBeTruthy();

        fireEvent.press(filterSheet().getByTestId("clear-journey-search"));
        expect(filterSheet().getByRole("checkbox", {name: "Kindness"})).toBeTruthy();
        expect(filterSheet().getByRole("checkbox", {name: "Sleep"})).toBeTruthy();
    });

    it("can show only the selected journeys", async () => {
        renderExplore();
        fireEvent.press(await screen.findByTestId("filter-button"));

        fireEvent.press(filterSheet().getByRole("checkbox", {name: "Kindness"}));
        fireEvent.press(filterSheet().getByText("Show selected"));

        expect(filterSheet().getByRole("checkbox", {name: "Kindness", checked: true})).toBeTruthy();
        expect(filterSheet().queryByRole("checkbox", {name: "Sleep"})).toBeNull();

        fireEvent.press(filterSheet().getByText("Show all"));
        expect(filterSheet().getByRole("checkbox", {name: "Sleep", checked: false})).toBeTruthy();
    });

    it("filters the Journeys tab by name", async () => {
        renderExplore();
        fireEvent.press(await screen.findByRole("tab", {name: "Journeys"}));

        fireEvent.changeText(screen.getByLabelText("Search journeys"), "sleep");

        expect(screen.getByText("Sleep")).toBeTruthy();
        expect(screen.queryByText("Kindness")).toBeNull();
        expect(screen.getByText("1 of 2")).toBeTruthy();
    });
});