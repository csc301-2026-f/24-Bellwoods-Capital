import {fireEvent, waitFor} from "@testing-library/react-native";
import {Alert} from "react-native";
import BuddyRequestsScreen from "../screens/buddies/BuddyRequestsScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("expo-notifications", () => ({scheduleNotificationAsync: jest.fn()}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));
jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../screens/Achievements", () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));
jest.useRealTimers();

describe("BuddyRequestsScreen", () => {
    let network;

    beforeEach(() => {
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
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

    afterEach(() => jest.restoreAllMocks());

    it("displays the sender of each incoming request", async () => {
        const {findByText} = renderScreen(BuddyRequestsScreen, {network});
        expect(await findByText("Sam Lee")).toBeTruthy();
        expect(network.fetchUserByUsername).toHaveBeenCalledWith("sam");
    });

    it("accepts a request, removes it, and creates a chat", async () => {
        const {findByText, queryByText, findByTestId} = renderScreen(BuddyRequestsScreen, {network});
        fireEvent.press(await findByText("Accept"));
        await waitFor(() => {
            expect(network.acceptBuddyRequest).toHaveBeenCalledWith("sam");
            expect(network.createChat).toHaveBeenCalledWith("sam, me", [{username: "sam"}]);
        });
        await waitFor(() => expect(queryByText("Sam Lee")).toBeNull());
        expect(await findByTestId("buddy-added")).toBeTruthy();
    });

    it("keeps the request and shows feedback when accepting fails", async () => {
        network.acceptBuddyRequest.mockResolvedValue(false);
        const {findByText} = renderScreen(BuddyRequestsScreen, {network});
        fireEvent.press(await findByText("Accept"));
        expect(await findByText("Sam Lee")).toBeTruthy();
        await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith("Couldn’t add buddy", expect.any(String)));
        expect(network.createChat).not.toHaveBeenCalled();
    });

    it("declines a request and removes its row only after success", async () => {
        const {findByLabelText, queryByText} = renderScreen(BuddyRequestsScreen, {network});
        fireEvent.press(await findByLabelText("Decline Sam Lee"));
        await waitFor(() => expect(network.rejectBuddyRequest).toHaveBeenCalledWith("sam"));
        await waitFor(() => expect(queryByText("Sam Lee")).toBeNull());
    });

    it("keeps a request visible and explains a failed decline", async () => {
        network.rejectBuddyRequest.mockResolvedValue(false);
        const {findByText, findByLabelText} = renderScreen(BuddyRequestsScreen, {network});
        fireEvent.press(await findByLabelText("Decline Sam Lee"));
        expect(await findByText("Sam Lee")).toBeTruthy();
        await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith("Couldn’t decline request", expect.any(String)));
    });

    it("shows an empty state after a successful empty inbox response", async () => {
        network.fetchBuddyRequest.mockResolvedValue([]);
        const {findByText, queryByText} = renderScreen(BuddyRequestsScreen, {network});
        expect(await findByText("No buddy requests")).toBeTruthy();
        expect(queryByText("Couldn’t load buddy requests")).toBeNull();
    });

    it("shows a retry after load failure and renders requests after retry succeeds", async () => {
        network.fetchBuddyRequest.mockResolvedValueOnce(null).mockResolvedValue(["sam"]);
        const {findByText} = renderScreen(BuddyRequestsScreen, {network});
        fireEvent.press(await findByText("Try again"));
        expect(await findByText("Sam Lee")).toBeTruthy();
        expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(2);
    });

    it("does not show an unresolved profile as a request row", async () => {
        network.fetchUserByUsername.mockResolvedValue(null);
        const {findByText, queryByText} = renderScreen(BuddyRequestsScreen, {network});
        expect(await findByText("No buddy requests")).toBeTruthy();
        expect(queryByText("Sam Lee")).toBeNull();
    });
});
