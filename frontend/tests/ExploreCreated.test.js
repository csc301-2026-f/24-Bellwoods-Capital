import {act, fireEvent, screen, within} from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import ExploreScreen from "../screens/explore/ExploreScreen";
import {makeNavigation, renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");

const pick = {id: 31, name: "Write a kind note", estimated_time: 5, difficulty: 2, instructions: "Write it."};
const newPick = {id: 32, name: "Stretch for five minutes", instructions: "Stretch."};

const renderExplore = (extra = {}, options = {}) => {
    const network = {
        journeys: [],
        getFeaturedQuests: jest.fn().mockResolvedValue([]),
        fetchQuestHistory: jest.fn().mockResolvedValue([]),
        getActiveJourneys: jest.fn().mockResolvedValue([]),
        getCoins: jest.fn().mockResolvedValue(10),
        getFeaturedJourneys: jest.fn().mockResolvedValue([]),
        getHiddenQuests: jest.fn().mockResolvedValue([]),
        getPlaylistQuests: jest.fn().mockResolvedValue([]),
        getFavouriteJourneys: jest.fn().mockResolvedValue([]),
        getSharedQuests: jest.fn().mockResolvedValue([]),
        getUserQuests: jest.fn().mockResolvedValue([{id: 11, name: "Evening walk", is_user_quest: true}]),
        getCreatedJourneys: jest.fn().mockResolvedValue([{id: 21, name: "Calm week", quests: []}]),
        getAIGeneratedQuests: jest.fn().mockResolvedValue([pick]),
        generateNewAIQuests: jest.fn().mockResolvedValue([newPick]),
        ...extra,
    };
    return {...renderScreen(ExploreScreen, {network, ...options}), network};
};
// The chips under Created. The top tabs also say Quests and Journeys, so look only inside this row.
const createdTabs = () => within(screen.getByTestId("created-tabs"));
const openCreated = async () => fireEvent.press(await screen.findByRole("tab", {name: "Created"}));
const openAIPicks = async () => {
    await openCreated();
    fireEvent.press(createdTabs().getByText("AI picks"));
    await screen.findByText("Write a kind note");
};

beforeEach(async () => {
    await AsyncStorage.clear();
});

describe("Explore → Created", () => {
    it("replaces the For you tab", async () => {
        renderExplore();
        expect(await screen.findByRole("tab", {name: "Created"})).toBeTruthy();
        expect(screen.queryByText("For you")).toBeNull();
    });

    it("opens on your quests, and Journeys shows your journeys", async () => {
        const {network} = renderExplore();
        await openCreated();
        expect(await screen.findByText("Evening walk")).toBeTruthy();
        expect(createdTabs().getByText("AI picks")).toBeTruthy();

        fireEvent.press(createdTabs().getByText("Journeys"));
        expect(await screen.findByText("Calm week")).toBeTruthy();
        // The AI picks only load once their tab is opened.
        expect(network.getAIGeneratedQuests).not.toHaveBeenCalled();
    });

    it("opens the quest form from Create a quest", async () => {
        const {navigation} = renderExplore();
        await openCreated();
        await screen.findByText("Evening walk");
        fireEvent.press(screen.getByText("Create a quest"));
        expect(navigation.navigate).toHaveBeenCalledWith("Create Quest");
    });

    it("AI picks shows the AI quests, as For you did", async () => {
        const {network, navigation} = renderExplore();
        await openAIPicks();
        expect(network.getAIGeneratedQuests).toHaveBeenCalledTimes(1);
        expect(screen.getByText("AI-generated quests")).toBeTruthy();
        expect(screen.queryByText("Picked for you")).toBeNull();
        fireEvent.press(screen.getByText("Start"));
        expect(navigation.navigate).toHaveBeenCalledWith("Quest Details", {quest: pick, journey: null});
    });

    it("opens an AI pick in quest details", async () => {
        const {navigation} = renderExplore();
        await openAIPicks();
        fireEvent.press(screen.getByText("Start"));
        expect(navigation.navigate).toHaveBeenCalledWith("Quest Details", {quest: pick, journey: null});
    });

    it("tags every AI pick as AI-generated", async () => {
        renderExplore({getAIGeneratedQuests: jest.fn().mockResolvedValue([pick, newPick])});
        await openAIPicks();
        await screen.findByText("Stretch for five minutes");
        expect(screen.getAllByText("AI-generated")).toHaveLength(2);
    });

    it("Get new picks replaces the picks, then waits a day", async () => {
        const {network} = renderExplore();
        await openAIPicks();
        await act(async () => { fireEvent.press(screen.getByText("Get new picks")); });
        expect(network.generateNewAIQuests).toHaveBeenCalledTimes(1);
        expect(await screen.findByText("Stretch for five minutes")).toBeTruthy();
        expect(screen.getByText("New picks tomorrow")).toBeTruthy();
        expect(await AsyncStorage.getItem("lastQuestGenerationTimestamp")).not.toBeNull();
    });

    it("keeps the one-day wait from an earlier visit", async () => {
        await AsyncStorage.setItem("lastQuestGenerationTimestamp", String(Date.now()));
        const {network} = renderExplore();
        await openAIPicks();
        expect(screen.getByText("New picks tomorrow")).toBeTruthy();
        fireEvent.press(screen.getByText("New picks tomorrow"));
        expect(network.generateNewAIQuests).not.toHaveBeenCalled();
    });
});

describe("Explore → Created hint after making something", () => {
    it.each([
        ["Quests", "You can also find your created quests in You → Created by you → Quests."],
        ["Journeys", "You can also find your created journeys in You → Created by you → Journeys."],
    ])("says where else to find new %s, once", async (kind, hint) => {
        const navigation = makeNavigation({setParams: jest.fn()});
        renderExplore({}, {params: {created: kind}, navigation});
        expect(await screen.findByText(hint)).toBeTruthy();
        expect(navigation.setParams).toHaveBeenCalledWith({created: undefined});
    });

    it("shows nothing when Explore opens normally", async () => {
        renderExplore();
        await screen.findByRole("tab", {name: "Created"});
        expect(screen.queryByText(/You can also find your created/)).toBeNull();
    });
});
