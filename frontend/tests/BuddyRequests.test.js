import {fireEvent, waitFor} from "@testing-library/react-native";
import BuddyRequestsScreen from "../screens/buddies/BuddyRequestsScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../screens/Achievements", () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));
jest.useRealTimers();

let network;
beforeEach(() => {
    network = {
        fetchBuddyRequest: jest.fn().mockResolvedValue(["sam"]),
        fetchUserByUsername: jest.fn().mockResolvedValue({username: "sam", firstname: "Sam", lastname: "Lee"}),
        getAllAchievements: jest.fn().mockResolvedValue([]),
        acceptBuddyRequest: jest.fn().mockResolvedValue(true),
        rejectBuddyRequest: jest.fn().mockResolvedValue(true),
        getChats: jest.fn().mockResolvedValue([]),
        createChat: jest.fn().mockResolvedValue({chat_id: "c1"}),
        sendSystemMessage: jest.fn().mockResolvedValue(true),
    };
});

it("displays buddy requests", async () => {
    const {findByText} = renderScreen(BuddyRequestsScreen, {network});
    expect(await findByText("Sam Lee")).toBeTruthy();
});

it("accepts a request and opens a chat with the new buddy", async () => {
    const {findByText} = renderScreen(BuddyRequestsScreen, {network});
    fireEvent.press(await findByText("Accept"));
    await waitFor(() => {
        expect(network.acceptBuddyRequest).toHaveBeenCalledWith("sam");
        expect(network.createChat).toHaveBeenCalled();
    });
});

it("declines a request", async () => {
    const {findByLabelText} = renderScreen(BuddyRequestsScreen, {network});
    fireEvent.press(await findByLabelText("Decline Sam Lee"));
    await waitFor(() => expect(network.rejectBuddyRequest).toHaveBeenCalledWith("sam"));
});

it("keeps a request visible when declining fails", async () => {
    network.rejectBuddyRequest.mockResolvedValue(false);
    const {findByText, findByLabelText} = renderScreen(BuddyRequestsScreen, {network});
    fireEvent.press(await findByLabelText("Decline Sam Lee"));
    expect(await findByText("Sam Lee")).toBeTruthy();
});

it("shows a retry when buddy requests cannot be loaded", async () => {
    network.fetchBuddyRequest.mockResolvedValueOnce(null).mockResolvedValue(["sam"]);
    const {findByText} = renderScreen(BuddyRequestsScreen, {network});
    fireEvent.press(await findByText("Try again"));
    expect(await findByText("Sam Lee")).toBeTruthy();
});
