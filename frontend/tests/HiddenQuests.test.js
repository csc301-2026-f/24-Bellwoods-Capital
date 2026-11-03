import React from "react";
import {render, fireEvent, waitFor} from "@testing-library/react-native";
import {Provider as PaperProvider} from "react-native-paper";
import HiddenQuests from "../screens/HiddenQuests";
import {NetworkContext} from "../contexts/Networking";

jest.mock("../contexts/Networking", () => ({
    NetworkContext: require("react").createContext({}),
}));
jest.mock("@react-navigation/native", () => ({
    useIsFocused: () => true,
}));
jest.mock("@expo/vector-icons", () => ({
    Ionicons: "Ionicons",
}));
jest.mock("../components/ChatSelectModal", () => ({
    ChatSelectModal: () => null,
}));

jest.useRealTimers();

const quest = {id: 1, name: "Take a walk", instructions: "Go outside."};
let network;

beforeEach(() => {
    network = {
        getHiddenQuests: jest.fn().mockResolvedValue([quest]),
        unhideQuest: jest.fn().mockResolvedValue({quest_id: 1, hidden: false}),
        getFeaturedQuests: jest.fn().mockResolvedValue([quest]),
    };
});

const renderScreen = () => render(
    <PaperProvider>
        <NetworkContext.Provider value={network}>
            <HiddenQuests navigation={{navigate: jest.fn()}}/>
        </NetworkContext.Provider>
    </PaperProvider>
);

it("shows hidden quests returned by the getter", async () => {
    const {findByText} = renderScreen();

    expect(await findByText("Take a walk")).toBeTruthy();
    expect(network.getHiddenQuests).toHaveBeenCalledTimes(1);
});

it("shows an empty message when there are no hidden quests", async () => {
    network.getHiddenQuests.mockResolvedValue([]);
    const {findByText} = renderScreen();

    expect(await findByText("There are no hidden quests.")).toBeTruthy();
});

it("removes a restored quest and refreshes the main quest list", async () => {
    const {findByText, queryByText} = renderScreen();
    fireEvent.press(await findByText("Restore"));

    await waitFor(() => {
        expect(network.unhideQuest).toHaveBeenCalledWith(1);
        expect(network.getFeaturedQuests).toHaveBeenCalledWith(true);
        expect(queryByText("Take a walk")).toBeNull();
        expect(queryByText("There are no hidden quests.")).toBeTruthy();
    });
});
