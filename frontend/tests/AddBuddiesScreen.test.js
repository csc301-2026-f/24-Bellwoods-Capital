import {act, fireEvent, waitFor} from "@testing-library/react-native";
import * as Contacts from "expo-contacts";
import AddBuddiesScreen from "../screens/buddies/AddBuddiesScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("expo-contacts", () => ({
    Fields: {PhoneNumbers: "phoneNumbers", Name: "name"},
    requestPermissionsAsync: jest.fn(),
    getContactsAsync: jest.fn(),
}));
jest.mock("expo-notifications", () => ({scheduleNotificationAsync: jest.fn()}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));
jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

const person = (username, relationship = "none") => ({
    username,
    name: `Name ${username}`,
    profile_picture: null,
    relationship,
});

describe("AddBuddiesScreen", () => {
    let network;

    beforeEach(() => {
        jest.useFakeTimers();
        network = {
            fetchBuddyRequest: jest.fn().mockResolvedValue([]),
            searchBuddyCandidates: jest.fn().mockResolvedValue({results: [person("sam")], next_page: null}),
            matchBuddyContacts: jest.fn().mockResolvedValue({results: [person("sam")] }),
            fetchBuddyRelationship: jest.fn().mockResolvedValue("none"),
            sendBuddyRequest: jest.fn().mockResolvedValue({ok: true, code: "sent"}),
            acceptBuddyRequest: jest.fn().mockResolvedValue(true),
            rejectBuddyRequest: jest.fn().mockResolvedValue(true),
            sendRandomNonBuddyRequest: jest.fn(),
        };
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    const search = async (screen, query = "sam") => {
        fireEvent.changeText(screen.getByLabelText("Search by name or username"), query);
        await act(async () => {
            jest.advanceTimersByTime(300);
            await Promise.resolve();
        });
    };

    it("debounces search and displays relationship-specific row actions", async () => {
        const screen = renderScreen(AddBuddiesScreen, {network});
        expect(network.searchBuddyCandidates).not.toHaveBeenCalled();
        await search(screen);

        expect(network.searchBuddyCandidates).toHaveBeenCalledTimes(1);
        expect(network.searchBuddyCandidates).toHaveBeenCalledWith("sam", 1);
        expect(await screen.findByText("Add")).toBeTruthy();

        network.searchBuddyCandidates.mockResolvedValueOnce({results: [person("sam", "outgoing")], next_page: null});
        await search(screen, "samuel");
        expect(await screen.findByText("Requested")).toBeTruthy();
        expect(screen.queryByText("Request sent")).toBeNull();
    });

    it("refreshes a declined incoming request to Add and keeps request count current", async () => {
        network.searchBuddyCandidates.mockResolvedValue({results: [person("sam", "incoming")], next_page: null});
        network.fetchBuddyRequest.mockResolvedValue(["sam"]);
        const screen = renderScreen(AddBuddiesScreen, {network});
        await search(screen);
        expect(await screen.findByText("Wants to be your buddy")).toBeTruthy();

        fireEvent.press(screen.getByText("Decline"));

        await waitFor(() => expect(network.rejectBuddyRequest).toHaveBeenCalledWith("sam"));
        await waitFor(() => expect(network.fetchBuddyRelationship).toHaveBeenCalledWith("sam"));
        await waitFor(() => expect(screen.getByText("Add")).toBeTruthy());
        expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(2);
        expect(screen.queryByText("Wants to be your buddy")).toBeNull();
    });

    it("preserves a crossed outgoing request after declining the incoming request", async () => {
        network.searchBuddyCandidates.mockResolvedValue({results: [person("sam", "incoming")], next_page: null});
        network.fetchBuddyRelationship.mockResolvedValue("outgoing");
        const screen = renderScreen(AddBuddiesScreen, {network});
        await search(screen);
        fireEvent.press(await screen.findByText("Decline"));

        expect(await screen.findByText("Requested")).toBeTruthy();
        expect(screen.queryByText("Add")).toBeNull();
    });

    it("removes an accepted person from discovery after confirming the buddy state", async () => {
        network.searchBuddyCandidates.mockResolvedValue({results: [person("sam", "incoming")], next_page: null});
        network.fetchBuddyRelationship.mockResolvedValue("buddies");
        const screen = renderScreen(AddBuddiesScreen, {network});
        await search(screen);
        fireEvent.press(await screen.findByText("Accept"));

        await waitFor(() => expect(network.acceptBuddyRequest).toHaveBeenCalledWith("sam"));
        await waitFor(() => expect(screen.queryByText("Name sam")).toBeNull());
    });

    it("loads another page without duplicating users", async () => {
        network.searchBuddyCandidates.mockResolvedValueOnce({results: [person("sam")], next_page: 2})
            .mockResolvedValueOnce({results: [person("sam"), person("taylor")], next_page: null});
        const screen = renderScreen(AddBuddiesScreen, {network});
        await search(screen);
        fireEvent.press(await screen.findByText("Load more"));

        expect(await screen.findByText("Name taylor")).toBeTruthy();
        expect(screen.getAllByText("Name sam")).toHaveLength(1);
        expect(network.searchBuddyCandidates).toHaveBeenLastCalledWith("sam", 2);
    });

    it("ignores a late response for an older query", async () => {
        let finishOldSearch;
        network.searchBuddyCandidates.mockReturnValueOnce(new Promise(resolve => {finishOldSearch = resolve;}))
            .mockResolvedValueOnce({results: [person("new_result")], next_page: null});
        const screen = renderScreen(AddBuddiesScreen, {network});
        fireEvent.changeText(screen.getByLabelText("Search by name or username"), "old");
        await act(async () => { jest.advanceTimersByTime(300); });
        fireEvent.changeText(screen.getByLabelText("Search by name or username"), "new");
        await act(async () => {
            jest.advanceTimersByTime(300);
            await Promise.resolve();
        });
        expect(await screen.findByText("Name new_result")).toBeTruthy();

        await act(async () => finishOldSearch({results: [person("old_result")], next_page: null}));
        expect(screen.queryByText("Name old_result")).toBeNull();
        expect(screen.getByText("Name new_result")).toBeTruthy();
    });

    it("requests contact access only after selection and submits normalized numbers in one batch", async () => {
        Contacts.requestPermissionsAsync.mockResolvedValue({status: "granted"});
        Contacts.getContactsAsync.mockResolvedValue({data: [
            {id: "1", name: "Matched contact", phoneNumbers: [{number: "+1 (555) 123-4567"}]},
            {id: "2", name: "Unmatched contact", phoneNumbers: [{number: "555 999 0000"}]},
        ]});
        const screen = renderScreen(AddBuddiesScreen, {network});

        expect(Contacts.requestPermissionsAsync).not.toHaveBeenCalled();
        fireEvent.press(screen.getByText("Find contacts who already have Thrive accounts."));
        await waitFor(() => expect(network.matchBuddyContacts).toHaveBeenCalledWith(["15551234567", "5559990000"]));
        expect(await screen.findByText("Name sam")).toBeTruthy();
        expect(screen.queryByText("Unmatched contact")).toBeNull();
    });

    it("offers retry after a search failure without issuing repeated requests", async () => {
        network.searchBuddyCandidates.mockRejectedValueOnce(new Error("offline"));
        const screen = renderScreen(AddBuddiesScreen, {network});
        await search(screen);
        expect(await screen.findByText("Couldn’t load search results.")).toBeTruthy();
        expect(network.searchBuddyCandidates).toHaveBeenCalledTimes(1);

        network.searchBuddyCandidates.mockResolvedValueOnce({results: [person("sam")], next_page: null});
        fireEvent.press(screen.getByText("Try again"));
        expect(await screen.findByText("Add")).toBeTruthy();
        expect(network.searchBuddyCandidates).toHaveBeenCalledTimes(2);
    });
});
