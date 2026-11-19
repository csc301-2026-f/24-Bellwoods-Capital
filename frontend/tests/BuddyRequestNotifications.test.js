import * as Notifications from "expo-notifications";
import {NetworkContextProvider} from "../contexts/Networking";

jest.mock("expo-notifications", () => ({scheduleNotificationAsync: jest.fn()}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));

describe("fetching buddy requests", () => {
    const originalFetch = global.fetch;
    let provider;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        provider.state.username = "receiver";
        provider.state.buddy_requests = [];
        provider.setState = jest.fn(update => {
            // Support both React setState forms used before and after the base-branch merge.
            provider.state = {...provider.state, ...(typeof update === "function" ? update(provider.state) : update)};
        });
        global.fetch = jest.fn();
        jest.spyOn(console, "log").mockImplementation(() => {});
        Notifications.scheduleNotificationAsync.mockClear();
    });

    afterEach(() => {
        global.fetch = originalFetch;
        jest.restoreAllMocks();
    });

    it("loads a new request without duplicating the backend push", async () => {
        // Include HTTP success because the merged networking code now validates response.ok.
        global.fetch.mockResolvedValue({ok: true, json: async () => ({requests: ["sam"]})});
        await expect(provider.fetchBuddyRequest()).resolves.toEqual(["sam"]);
        expect(provider.state.buddy_requests).toEqual(["sam"]);
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/fetch_buddy_request/"),
            expect.objectContaining({body: JSON.stringify({user: "receiver"})}),
        );
        expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it("refreshes repeatedly, including additional requests, without local alerts", async () => {
        global.fetch.mockResolvedValueOnce({ok: true, json: async () => ({requests: ["sam"]})})
            .mockResolvedValueOnce({ok: true, json: async () => ({requests: ["sam", "alex"]})});
        await provider.fetchBuddyRequest();
        await provider.fetchBuddyRequest();
        expect(provider.state.buddy_requests).toEqual(["sam", "alex"]);
        expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    });
});
