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

// Purchased quests in the main quest list (PR #72), on the redesigned Explore, Quest detail and Unlock screens.
const purchasedQuest = {id: 1, name: "Paid quest", instructions: "Go outside.", unlock_price: 100, is_unlocked: true};
const originalFetch = global.fetch;

afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
});

it("refreshes quests and coins after buying a quest", async () => {
    const provider = new NetworkContextProvider({});
    provider.getFeaturedQuests = jest.fn().mockResolvedValue([purchasedQuest]);
    provider.getCoins = jest.fn().mockResolvedValue();
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({response: "quest purchased sucessfully"}),
    });

    await provider.unlockQuest(1);

    expect(provider.getFeaturedQuests).toHaveBeenCalledWith(true);
    expect(provider.getCoins).toHaveBeenCalledTimes(1);
});

it("returns a failure without refreshing lists when the purchase request fails", async () => {
    const provider = new NetworkContextProvider({});
    provider.getFeaturedQuests = jest.fn();
    provider.getCoins = jest.fn();
    provider.displayNoConnectionAlert = jest.fn();
    jest.spyOn(console, "log").mockImplementation(() => {});
    global.fetch = jest.fn().mockRejectedValue(new Error("Offline"));

    expect(await provider.unlockQuest(1)).toBeNull();
    expect(provider.getFeaturedQuests).not.toHaveBeenCalled();
    expect(provider.getCoins).not.toHaveBeenCalled();
});

it("lists a purchased quest as Unlocked, with only Start in its menu", async () => {
    renderExplore([purchasedQuest, {id: 1, name: "Normal quest"}]);
    const row = await screen.findByRole("button", {name: /^View quest: Paid quest, Unlocked/});
    fireEvent(row, "longPress");
    expect(await screen.findByText("Start quest")).toBeTruthy();
    expect(screen.queryByText("Hide this quest")).toBeNull();
    expect(screen.queryByText("Share with a buddy")).toBeNull();
    expect(screen.queryByText("Add to favourites")).toBeNull();
});

it("shows no share or favourite buttons on a purchased quest's detail", () => {
    renderScreen(QuestDetailScreen, {params: {quest: purchasedQuest}});
    expect(screen.queryByLabelText("Share Paid quest")).toBeNull();
    expect(screen.queryByLabelText("Add Paid quest to favourites")).toBeNull();
    expect(screen.getByTestId("finish-quest")).toBeTruthy();
});

it("removes a bought quest from the shop list", async () => {
    const locked = {id: 7, name: "Shop quest", unlock_price: 5};
    const network = {
        journeys: [], coins: 50,
        getLockedQuests: jest.fn().mockResolvedValue([locked]),
        getFeaturedQuests: jest.fn().mockResolvedValue([]),
        getCoins: jest.fn().mockResolvedValue(50),
        unlockQuest: jest.fn().mockResolvedValue({response: "quest purchased sucessfully"}),
    };
    renderScreen(UnlockScreen, {network});
    fireEvent.press(await screen.findByLabelText("Unlock Shop quest with 5 coins"));
    network.getLockedQuests.mockResolvedValue([]);
    network.getFeaturedQuests.mockResolvedValue([{...locked, is_unlocked: true}]);
    await act(async () => { fireEvent.press(await screen.findByText("Unlock for 5 coins")); });
    expect(network.unlockQuest).toHaveBeenCalledWith(7);
    await waitFor(() => expect(screen.getByText("Ready to start")).toBeTruthy());
    expect(screen.queryByLabelText("Unlock Shop quest with 5 coins")).toBeNull();
});

it("never matches a purchased quest to a journey with the same quest id", () => {
    const journeyQuest = {id: 1, name: "Journey quest"};
    const journeys = [{id: 9, quests: [journeyQuest]}];
    const base = {search: "", times: new Set(), difficulties: new Set(), recent: new Set(), lastCompleted: new Map()};
    expect(filterQuests([journeyQuest, purchasedQuest], journeys, {...base, selectedJourneys: new Set([9])}))
        .toEqual([journeyQuest]);
    expect(filterQuests([journeyQuest, purchasedQuest], journeys, {...base, selectedJourneys: new Set(["other"])}))
        .toEqual([purchasedQuest]);
});
