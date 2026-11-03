import React from "react";
import {Alert} from "react-native";
import {render, fireEvent, act, waitFor} from "@testing-library/react-native";
import {Provider as PaperProvider} from "react-native-paper";
import {NetworkContext, NetworkContextProvider} from "../contexts/Networking";
import ShopItemCard from "../components/ShopItemCard";
import QuestCard from "../components/QuestCard";
import FeaturedQuests from "../screens/FeaturedQuests";
import ShopScreen from "../screens/ShopScreen";

jest.mock("expo-notifications", () => ({}));
jest.mock("@expo/vector-icons", () => ({Ionicons: "Ionicons"}));
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.mock("@react-navigation/native", () => ({useIsFocused: () => true}));
jest.mock("@react-navigation/material-top-tabs", () => ({
    createMaterialTopTabNavigator: () => ({
        Navigator: ({children}) => children,
        Screen: ({children}) => children({navigation: {navigate: jest.fn()}}),
    }),
}));

jest.useRealTimers();

const purchasedQuest = {
    id: 1, name: "Paid quest", instructions: "Go outside.",
    unlock_price: 100, is_unlocked: true,
};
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

it("keeps a purchased quest when hiding a normal quest with the same id", async () => {
    const provider = new NetworkContextProvider({});
    provider.state.allQuests = [{id: 1, name: "Normal quest"}, purchasedQuest];
    provider.setState = (update) => {
        provider.state = {...provider.state, ...update(provider.state)};
    };
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({quest_id: 1, hidden: true}),
    });

    await provider.hideQuest(1);

    expect(provider.state.allQuests).toEqual([purchasedQuest]);
});

it.each([true, false])("only removes the shop card after success: %s", async (success) => {
    const onQuestPurchased = jest.fn();
    const unlockQuest = jest.fn().mockResolvedValue(
        success ? {response: "quest purchased sucessfully"} : null
    );
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const {getByText} = render(
        <PaperProvider>
            <NetworkContext.Provider value={{unlockQuest}}>
                <ShopItemCard
                    quests={[{...purchasedQuest, is_unlocked: false}]}
                    navigation={{navigate: jest.fn()}}
                    onQuestPurchased={onQuestPurchased}
                />
            </NetworkContext.Provider>
        </PaperProvider>
    );
    fireEvent.press(getByText(/Unlock with/));
    const confirm = alert.mock.calls[0][2].find((button) => button.text === "Yes");

    await act(async () => confirm.onPress());

    expect(unlockQuest).toHaveBeenCalledWith(1);
    if (success) {
        expect(onQuestPurchased).toHaveBeenCalledWith(1);
    } else {
        expect(onQuestPurchased).not.toHaveBeenCalled();
    }
});

it("starts a purchased quest from the main list without normal-quest actions", () => {
    const start = jest.fn();
    const {getByText, UNSAFE_queryAllByType} = render(
        <PaperProvider>
            <QuestCard item={purchasedQuest} index={1} handleJourneyTap={start} onHide={jest.fn()}/>
        </PaperProvider>
    );
    fireEvent.press(getByText("Start Quest"));

    expect(start).toHaveBeenCalledTimes(1);
    const icons = UNSAFE_queryAllByType("Ionicons").map((icon) => icon.props.name);
    expect(icons).not.toContain("eye-off-outline");
    expect(icons).not.toContain("heart-outline");
    expect(icons).not.toContain("share-social-outline");
});

it("removes a successfully purchased card from the shop screen", async () => {
    const network = {
        coins: 500,
        getCoins: jest.fn(),
        getLockedQuests: jest.fn().mockResolvedValue([
            {...purchasedQuest, is_unlocked: false},
        ]),
        unlockQuest: jest.fn().mockResolvedValue({response: "quest purchased sucessfully"}),
    };
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const {findByText, queryByText} = render(
        <PaperProvider>
            <NetworkContext.Provider value={network}>
                <ShopScreen route={{}} navigation={{setOptions: jest.fn()}}/>
            </NetworkContext.Provider>
        </PaperProvider>
    );
    fireEvent.press(await findByText(/Unlock with/));
    const confirm = alert.mock.calls[0][2].find((button) => button.text === "Yes");

    await act(async () => confirm.onPress());

    await waitFor(() => expect(queryByText("Paid quest")).toBeNull());
});

it("does not match a purchased quest to a journey using the same id", () => {
    const screen = new FeaturedQuests({
        allQuests: [{id: 1, name: "Normal quest"}, purchasedQuest],
        allJourneys: [{id: 2, quests: [{id: 1}]}],
    });
    screen.state.selectedJourneys = new Set([2]);

    expect(screen.searchFilterQuests().map((quest) => quest.name)).toEqual(["Normal quest"]);
    screen.state.selectedJourneys = new Set();
    screen.state.selectedOthers = true;
    expect(screen.searchFilterQuests()).toEqual([purchasedQuest]);
});
