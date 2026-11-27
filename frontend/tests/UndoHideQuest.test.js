import React from "react";
import {act, fireEvent, screen, waitFor, within} from "@testing-library/react-native";
import ExploreScreen, {filterQuests} from "../screens/explore/ExploreScreen";
import UnlockScreen from "../screens/explore/UnlockScreen";
import QuestDetailScreen from "../screens/quest/QuestDetailScreen";
import {NetworkContextProvider} from "../contexts/Networking";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.useRealTimers();
// These walk through real sheets and a short delay between them, which is slow when the whole suite runs at once.
jest.setTimeout(20000);

// Lets us call the provider's methods without rendering it: setState just merges into this.state.
function fakeSetState(component) {
    component.setState = (update) => {
        const changes = typeof update === "function" ? update(component.state, component.props) : update;
        component.state = {...component.state, ...changes};
    };
}

const questA = {id: 1, name: "Quest A"};
const questB = {id: 2, name: "Quest B"};
const questC = {id: 3, name: "Quest C"};
const questD = {id: 4, name: "Quest D"};

// Renders Explore's Quests list with these quests.
const renderExplore = (quests, extra = {}) => {
    const network = {
        journeys: [],
        getFeaturedQuests: jest.fn().mockResolvedValue(quests),
        fetchQuestHistory: jest.fn().mockResolvedValue([]),
        getActiveJourneys: jest.fn().mockResolvedValue([]),
        getCoins: jest.fn().mockResolvedValue(10),
        getFeaturedJourneys: jest.fn().mockResolvedValue([]),
        getHiddenQuests: jest.fn().mockResolvedValue([]),
        hideQuest: jest.fn().mockResolvedValue({hidden: true}),
        unhideQuest: jest.fn().mockResolvedValue({hidden: false}),
        ...extra,
    };
    return {...renderScreen(ExploreScreen, {network}), network};
};
const rowNames = () => screen.getAllByRole("button", {name: /^View quest: /})
    .map((r) => r.props.accessibilityLabel.replace(/^View quest: /, "").split(",")[0]);
// Long-press a row, choose Hide this quest, then confirm.
const hideQuest = async (name) => {
    fireEvent(screen.getByRole("button", {name: new RegExp(`^View quest: ${name}`)}), "longPress");
    fireEvent.press(await screen.findByText("Hide this quest", {}, {timeout: 5000}));
    fireEvent.press(await screen.findByTestId("confirm-hide-quest", {}, {timeout: 5000}));
    await act(async () => {});
};

// Hide and Undo in exactly the same spot (PRs #73 and #85), on the redesigned Explore screen.
describe("Explore hide and Undo", () => {
    it("hides a quest, then Undo puts it back in its original spot without reloading the list", async () => {
        const {network} = renderExplore([questA, questB, questC, questD]);
        await screen.findByText("Quest C", {}, {timeout: 5000});
        await hideQuest("Quest C");
        expect(network.hideQuest).toHaveBeenCalledWith(3);
        expect(rowNames()).toEqual(["Quest A", "Quest B", "Quest D"]);
        expect(screen.getByText("Quest hidden")).toBeTruthy();

        await act(async () => { fireEvent.press(screen.getByText("Undo")); });
        expect(network.unhideQuest).toHaveBeenCalledWith(3);
        expect(rowNames()).toEqual(["Quest A", "Quest B", "Quest C", "Quest D"]);
        expect(network.getFeaturedQuests).toHaveBeenCalledTimes(1);
        expect(screen.queryByText("Quest hidden")).toBeNull();
    });

    it.each([["the first", questA, 0], ["the last", questD, 3]])("restores %s quest in place", async (_, quest, index) => {
        renderExplore([questA, questB, questC, questD]);
        await screen.findByText(quest.name);
        await hideQuest(quest.name);
        await act(async () => { fireEvent.press(screen.getByText("Undo")); });
        expect(rowNames()[index]).toBe(quest.name);
        expect(rowNames()).toHaveLength(4);
    });

    it("doesn't offer Undo when hiding fails", async () => {
        renderExplore([questA, questB], {hideQuest: jest.fn().mockResolvedValue(null)});
        await screen.findByText("Quest B");
        await hideQuest("Quest B");
        expect(screen.queryByText("Undo")).toBeNull();
        expect(rowNames()).toEqual(["Quest A", "Quest B"]);
    });

    it("doesn't put the quest back when unhiding fails", async () => {
        renderExplore([questA, questB], {unhideQuest: jest.fn().mockResolvedValue(null)});
        await screen.findByText("Quest B");
        await hideQuest("Quest B");
        await act(async () => { fireEvent.press(screen.getByText("Undo")); });
        expect(rowNames()).toEqual(["Quest A"]);
    });

    it("restores only once when Undo is pressed twice quickly", async () => {
        let finish;
        const {network} = renderExplore([questA, questB], {
            unhideQuest: jest.fn(() => new Promise((resolve) => { finish = resolve; })),
        });
        await screen.findByText("Quest B");
        await hideQuest("Quest B");
        const undo = screen.getByText("Undo");
        fireEvent.press(undo);
        fireEvent.press(undo);
        await act(async () => finish({hidden: false}));
        expect(network.unhideQuest).toHaveBeenCalledTimes(1);
        expect(rowNames()).toEqual(["Quest A", "Quest B"]);
    });

    it("keeps a purchased quest that has the same id, and restores to the right spot", async () => {
        const purchased = {id: 3, name: "Bought quest", is_unlocked: true};
        renderExplore([questA, purchased, questB, questC]);
        await screen.findByText("Quest C", {}, {timeout: 5000});
        await hideQuest("Quest C");
        expect(rowNames()).toEqual(["Quest A", "Bought quest", "Quest B"]);
        await act(async () => { fireEvent.press(screen.getByText("Undo")); });
        expect(rowNames()).toEqual(["Quest A", "Bought quest", "Quest B", "Quest C"]);
    });

    // Issue #105: the hide button lost its double-tap guard in the redesign.
    it("hides only once when Hide quest is tapped twice quickly, and Undo still restores in place", async () => {
        let finish;
        const {network} = renderExplore([questA, questB, questC], {
            hideQuest: jest.fn(() => new Promise((resolve) => { finish = resolve; })),
        });
        await screen.findByText("Quest B");
        fireEvent(screen.getByRole("button", {name: /^View quest: Quest B/}), "longPress");
        fireEvent.press(await screen.findByText("Hide this quest", {}, {timeout: 5000}));
        const confirm = await screen.findByTestId("confirm-hide-quest", {}, {timeout: 5000});
        fireEvent.press(confirm);
        fireEvent.press(confirm);
        await act(async () => finish({hidden: true}));
        expect(network.hideQuest).toHaveBeenCalledTimes(1);
        expect(screen.getByText("1 hidden quest isn’t shown")).toBeTruthy();

        await act(async () => { fireEvent.press(screen.getByText("Undo")); });
        expect(rowNames()).toEqual(["Quest A", "Quest B", "Quest C"]);
    });

    it("ignores a tap on Hide quest while the sheet is closing", async () => {
        const {network} = renderExplore([questA, questB]);
        await screen.findByText("Quest B");
        fireEvent(screen.getByRole("button", {name: /^View quest: Quest B/}), "longPress");
        fireEvent.press(await screen.findByText("Hide this quest", {}, {timeout: 5000}));
        const confirm = await screen.findByTestId("confirm-hide-quest", {}, {timeout: 5000});
        await act(async () => { fireEvent.press(confirm); });
        // The sheet is still fading out, so its button can be tapped once more.
        await act(async () => { fireEvent.press(confirm); });
        expect(network.hideQuest).toHaveBeenCalledTimes(1);
        expect(rowNames()).toEqual(["Quest A"]);
    });
});

describe("insertHiddenQuestInPlace", () => {
    let provider;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        fakeSetState(provider);
        provider.state = {...provider.state, allQuests: [questA, questB, questD]};
    });

    it("puts the quest back in the middle of the list", () => {
        provider.insertHiddenQuestInPlace(questC, 2);
        expect(provider.state.allQuests).toEqual([questA, questB, questC, questD]);
    });

    it("puts the quest back at the start of the list", () => {
        provider.insertHiddenQuestInPlace(questC, 0);
        expect(provider.state.allQuests).toEqual([questC, questA, questB, questD]);
    });

    it("puts the quest back at the end of the list", () => {
        provider.insertHiddenQuestInPlace(questC, 3);
        expect(provider.state.allQuests).toEqual([questA, questB, questD, questC]);
    });

    it("adds the quest to the end when its original position is unknown (-1)", () => {
        provider.insertHiddenQuestInPlace(questC, -1);
        expect(provider.state.allQuests).toEqual([questA, questB, questD, questC]);
    });

    it("does not remove any other quests", () => {
        provider.insertHiddenQuestInPlace(questC, 2);
        expect(provider.state.allQuests).toHaveLength(4);
    });

    it("creates a new list instead of changing the old one", () => {
        const oldList = provider.state.allQuests;
        provider.insertHiddenQuestInPlace(questC, 2);
        expect(provider.state.allQuests).not.toBe(oldList);
        expect(oldList).toEqual([questA, questB, questD]);
    });
    it("does not add a quest that is already in the list", () => {
        provider.insertHiddenQuestInPlace(questB, 0);
        expect(provider.state.allQuests).toEqual([questA, questB, questD]);
    });
    it("restores a quest even if a purchased quest has the same id", () => {
        const purchasedQuest = {id: 3, name: "Purchased Quest", is_unlocked: true};
        provider.state = {...provider.state, allQuests: [questA, purchasedQuest, questB, questD]};
        provider.insertHiddenQuestInPlace(questC, 3);
        expect(provider.state.allQuests).toEqual([questA, purchasedQuest, questB, questC, questD]);
    });
});
