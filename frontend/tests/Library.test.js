import {act, fireEvent, screen} from "@testing-library/react-native";
import LibraryScreen from "../screens/you/LibraryScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));

const makeNetwork = (extra = {}) => ({
    getPlaylistQuests: jest.fn().mockResolvedValue([{id: 1, name: "Saved quest"}]),
    getFavouriteJourneys: jest.fn().mockResolvedValue([]),
    getSharedQuests: jest.fn().mockResolvedValue([{id: 3, name: "Sent by a buddy", is_user_quest: true}]),
    getUserQuests: jest.fn().mockResolvedValue([{id: 11, name: "Evening walk", is_user_quest: true}]),
    getCreatedJourneys: jest.fn().mockResolvedValue([{id: 21, name: "Calm week", quests: []}]),
    removeFromPlaylist: jest.fn().mockResolvedValue(true),
    ...extra,
});

// You → Created by you / Favourites still work now that the list is the shared LibraryList.
describe("Library", () => {
    it("opens on Created and shows the quests and journeys you made", async () => {
        renderScreen(LibraryScreen, {network: makeNetwork(), params: {tab: "Created"}});
        expect(await screen.findByText("Evening walk")).toBeTruthy();
        fireEvent.press(screen.getByText("Journeys"));
        expect(await screen.findByText("Calm week")).toBeTruthy();
    });

    it("still lists and removes favourites, and lists shared quests", async () => {
        const network = makeNetwork();
        renderScreen(LibraryScreen, {network});
        fireEvent(await screen.findByRole("button", {name: /^View quest: Saved quest/}), "longPress");
        fireEvent.press(await screen.findByText("Remove from favourites"));
        await act(async () => {});
        expect(network.removeFromPlaylist).toHaveBeenCalledWith(1, false);
        expect(screen.getByText("Removed from favourites")).toBeTruthy();

        fireEvent.press(screen.getByText("Shared"));
        expect(await screen.findByText("Sent by a buddy")).toBeTruthy();
    });
});