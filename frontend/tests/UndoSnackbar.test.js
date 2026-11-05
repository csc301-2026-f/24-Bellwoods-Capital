import React from "react";
import {render, fireEvent, waitFor} from "@testing-library/react-native";
import {Provider as PaperProvider} from "react-native-paper";
import FeaturedQuests from "../screens/FeaturedQuests";
import {NetworkContext} from "../contexts/Networking";

jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");
jest.mock("expo-notifications", () => ({addPushTokenListener: jest.fn()}));
jest.mock("@expo/vector-icons", () => ({
    MaterialIcons: "MaterialIcons",
    Ionicons: "Ionicons",
}));
jest.mock("react-native-vector-icons/MaterialCommunityIcons", () => ({__esModule: true, default: "Icon"}));
jest.mock("react-native-safe-area-context", () => ({
    ...jest.requireActual("react-native-safe-area-context"),
    useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

jest.useRealTimers();

const questA = {id: 1, name: "Quest A", instructions: "A", estimated_time: 5};
const questB = {id: 2, name: "Quest B", instructions: "B", estimated_time: 5};
const questC = {id: 3, name: "Quest C", instructions: "C", estimated_time: 5};
// A purchased quest with the same id as Quest B (they come from different database tables)
const purchasedB = {id: 2, name: "Shop Quest", instructions: "S", estimated_time: 5, is_unlocked: true};

let network;

beforeEach(() => {
    network = {
        hideQuest: jest.fn().mockResolvedValue({quest_id: questB.id, hidden: true}),
        unhideQuest: jest.fn().mockResolvedValue({quest_id: questB.id, hidden: false}),
        insertHiddenQuestInPlace: jest.fn(),
        getFeaturedQuests: jest.fn(),
        getChats: jest.fn().mockResolvedValue([]),
    };
});

function renderScreen(allQuests = [questA, questB, questC]) {
    return render(
        <PaperProvider>
            <NetworkContext.Provider value={network}>
                <FeaturedQuests
                    allQuests={allQuests}
                    allJourneys={[]}
                    navigation={{addListener: jest.fn(() => jest.fn()), navigate: jest.fn()}}
                    snackbarVisible={false}
                    setSnackbarVisible={jest.fn()}
                    setSnackbarText={jest.fn()}
                />
            </NetworkContext.Provider>
        </PaperProvider>
    );
}

// Taps the hide icon on Quest B (the 2nd hideable quest) and confirms in the popup
async function hideQuestB(screen) {
    fireEvent.press(screen.UNSAFE_getAllByProps({name: "eye-off-outline"})[1]);
    fireEvent.press(await screen.findByText("Hide quest"));
}

describe("Undo snackbar", () => {
    it("appears after a quest is hidden", async () => {
        const screen = renderScreen();
        await hideQuestB(screen);
        expect(await screen.findByText("Quest has been Hidden")).toBeTruthy();
        expect(screen.getByText("Undo")).toBeTruthy();
    });

    it("does not appear when hiding fails", async () => {
        network.hideQuest.mockResolvedValue(null);
        const screen = renderScreen();
        await hideQuestB(screen);
        await waitFor(() => expect(network.hideQuest).toHaveBeenCalled());
        expect(screen.queryByText("Quest has been Hidden")).toBeNull();
    });

    it("pressing the X closes it without unhiding the quest", async () => {
        const screen = renderScreen();
        await hideQuestB(screen);
        fireEvent.press(await screen.findByLabelText("Dismiss"));
        await waitFor(() => expect(screen.queryByText("Quest has been Hidden")).toBeNull());
        expect(network.unhideQuest).not.toHaveBeenCalled();
    });
});

describe("Undo button", () => {
    it("unhides the quest and puts it back in its original spot", async () => {
        const screen = renderScreen();
        await hideQuestB(screen);
        fireEvent.press(await screen.findByText("Undo"));
        await waitFor(() => {
            expect(network.unhideQuest).toHaveBeenCalledWith(questB.id);
            expect(network.insertHiddenQuestInPlace).toHaveBeenCalledWith(questB, 1);
        });
        expect(network.getFeaturedQuests).not.toHaveBeenCalled();
    });

    it("closes the snackbar after it is pressed", async () => {
        const screen = renderScreen();
        await hideQuestB(screen);
        fireEvent.press(await screen.findByText("Undo"));
        await waitFor(() => expect(screen.queryByText("Quest has been Hidden")).toBeNull());
    });

    it("does not put the quest back when unhiding fails", async () => {
        network.unhideQuest.mockResolvedValue(null);
        const screen = renderScreen();
        await hideQuestB(screen);
        fireEvent.press(await screen.findByText("Undo"));
        await waitFor(() => expect(network.unhideQuest).toHaveBeenCalled());
        expect(network.insertHiddenQuestInPlace).not.toHaveBeenCalled();
    });

    it("only restores once when pressed twice quickly", async () => {
        const screen = renderScreen();
        await hideQuestB(screen);
        const undoButton = await screen.findByText("Undo");
        fireEvent.press(undoButton);
        fireEvent.press(undoButton);
        await waitFor(() => expect(network.insertHiddenQuestInPlace).toHaveBeenCalled());
        expect(network.unhideQuest).toHaveBeenCalledTimes(1);
        expect(network.insertHiddenQuestInPlace).toHaveBeenCalledTimes(1);
    });

    it("uses the right spot when a purchased quest has the same id", async () => {
        // List: Quest A, Shop Quest (id 2), Quest B (id 2), Quest C. Quest B is at index 2, not 1
        const screen = renderScreen([questA, purchasedB, questB, questC]);
        await hideQuestB(screen);
        fireEvent.press(await screen.findByText("Undo"));
        await waitFor(() =>
            expect(network.insertHiddenQuestInPlace).toHaveBeenCalledWith(questB, 2)
        );
    });

    // worth testing to see if a double hide confirms loses original index
    it("still restores to the original spot after Hide quest is double tapped", async () => {
        const screen = renderScreen();
        fireEvent.press(screen.UNSAFE_getAllByProps({name: "eye-off-outline"})[1]);
        const confirmButton = await screen.findByText("Hide quest");
        fireEvent.press(confirmButton);
        fireEvent.press(confirmButton);
        // a second hide would cause original index to be lost
        fireEvent.press(await screen.findByText("Undo"));
        await waitFor(() =>
            expect(network.insertHiddenQuestInPlace).toHaveBeenCalledWith(questB, 1)
        );
    });

});