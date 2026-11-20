import {Alert, FlatList} from "react-native";
import {act, fireEvent, waitFor} from "@testing-library/react-native";
import BuddyRequestsScreen from "../screens/buddies/BuddyRequestsScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../screens/Achievements", () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));
jest.useRealTimers();

const deferred = () => {
    let resolve;
    let reject;
    const promise = new Promise((done, fail) => {resolve = done; reject = fail;});
    return {promise, resolve, reject};
};
const person = username => ({username, firstname: username});
const refreshControl = screen => screen.UNSAFE_getByType(FlatList).props.refreshControl.props;
const refresh = screen => act(() => refreshControl(screen).onRefresh());
let network;

beforeEach(() => {
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    network = {
        fetchBuddyRequest: jest.fn().mockResolvedValue(["sam"]),
        fetchUserByUsername: jest.fn(async username => person(username)),
        getAllAchievements: jest.fn().mockResolvedValue([]),
        acceptBuddyRequest: jest.fn().mockResolvedValue(true),
        rejectBuddyRequest: jest.fn().mockResolvedValue(undefined),
        getChats: jest.fn().mockResolvedValue([{chat_id: "c1", members: [{username: "me"}, {username: "sam"}]}]),
    };
});
afterEach(() => jest.restoreAllMocks());

// Accept also renders the existing celebration; allow for its cold render on Windows.
it.each([
    ["Accept", "request list"], ["Accept", "profile lookup"],
    ["Decline", "request list"], ["Decline", "profile lookup"],
])("does not restore a request after %s when an older %s finishes", async (action, stage) => {
    const older = deferred();
    const screen = renderScreen(BuddyRequestsScreen, {network});
    await screen.findByTestId("sam");
    if (stage === "request list") network.fetchBuddyRequest.mockImplementationOnce(() => older.promise);
    else network.fetchUserByUsername.mockImplementationOnce(() => older.promise);
    refresh(screen);
    await waitFor(() => expect(network.fetchBuddyRequest).toHaveBeenCalledTimes(2));
    if (stage === "profile lookup") {
        await waitFor(() => expect(network.fetchUserByUsername).toHaveBeenCalledTimes(2));
    }

    fireEvent.press(screen.getByLabelText(`${action} sam`));
    await waitFor(() => expect(screen.queryByTestId("sam")).toBeNull());
    // Finish the pre-action response last; it must not recreate the removed row.
    await act(async () => older.resolve(stage === "request list" ? ["sam"] : person("sam")));
    expect(screen.queryByTestId("sam")).toBeNull();
    expect(refreshControl(screen).refreshing).toBe(false);
}, 10000);

it("invalidates refreshes that start while acceptance is pending", async () => {
    const acceptance = deferred();
    const older = deferred();
    network.acceptBuddyRequest.mockImplementationOnce(() => acceptance.promise);
    const screen = renderScreen(BuddyRequestsScreen, {network});
    await screen.findByTestId("sam");
    fireEvent.press(screen.getByLabelText("Accept sam"));
    await waitFor(() => expect(network.acceptBuddyRequest).toHaveBeenCalledWith("sam"));
    // Invalidating only at the initial Accept tap would miss this later refresh.
    network.fetchBuddyRequest.mockImplementationOnce(() => older.promise);
    refresh(screen);
    await act(async () => acceptance.resolve(true));
    expect(screen.queryByTestId("sam")).toBeNull();
    await act(async () => older.resolve(["sam"]));
    expect(screen.queryByTestId("sam")).toBeNull();
    expect(refreshControl(screen).refreshing).toBe(false);
});

it.each(["request list", "profile lookup", "returned error"])(
    "keeps the existing list and stops refreshing after a failed %s",
    async stage => {
        const screen = renderScreen(BuddyRequestsScreen, {network});
        await screen.findByTestId("sam");
        if (stage === "request list") network.fetchBuddyRequest.mockRejectedValueOnce(new Error("offline"));
        else if (stage === "profile lookup") network.fetchUserByUsername.mockRejectedValueOnce(new Error("offline"));
        else network.fetchBuddyRequest.mockResolvedValueOnce(new Error("offline"));
        await act(async () => refreshControl(screen).onRefresh());
        expect(screen.getByTestId("sam")).toBeTruthy();
        expect(refreshControl(screen).refreshing).toBe(false);
        expect(Alert.alert).toHaveBeenCalledTimes(1);
    },
);

it("allows retry after an initial load fails", async () => {
    network.fetchBuddyRequest.mockRejectedValueOnce(new Error("offline"));
    const screen = renderScreen(BuddyRequestsScreen, {network});
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledTimes(1));
    expect(refreshControl(screen).refreshing).toBe(false);
    refresh(screen);
    await screen.findByTestId("sam");
    expect(refreshControl(screen).refreshing).toBe(false);
});

it("does not let a superseded failure stop the latest refresh or show an alert", async () => {
    const older = deferred();
    const newer = deferred();
    const screen = renderScreen(BuddyRequestsScreen, {network});
    await screen.findByTestId("sam");
    network.fetchBuddyRequest.mockImplementationOnce(() => older.promise)
        .mockImplementationOnce(() => newer.promise);
    refresh(screen);
    refresh(screen);
    // The older error must neither interrupt the newer spinner nor show an obsolete alert.
    await act(async () => older.reject(new Error("offline")));
    expect(refreshControl(screen).refreshing).toBe(true);
    expect(Alert.alert).not.toHaveBeenCalled();
    await act(async () => newer.resolve(["sam", "alex"]));
    expect(screen.getByTestId("alex")).toBeTruthy();
    expect(refreshControl(screen).refreshing).toBe(false);
});
