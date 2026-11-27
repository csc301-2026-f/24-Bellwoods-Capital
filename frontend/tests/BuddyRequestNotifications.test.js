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
        provider.state.token = "test-token";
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
        global.fetch.mockResolvedValue({ok: true, json: async () => ({requests: ["sam"]})});
        await expect(provider.fetchBuddyRequest()).resolves.toEqual(["sam"]);
        expect(provider.state.buddy_requests).toEqual(["sam"]);
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining("/fetch_buddy_request/"),
            expect.objectContaining({body: JSON.stringify({user: "receiver"}),
                headers: expect.objectContaining({Authorization: "Token test-token"})}),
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

    it.each([{ok: false, requests: []}, {ok: true, requests: null}])(
        "does not apply rejected or malformed request responses %p", async ({ok, requests}) => {
            // Preserve the target branch's authenticated-response validation during conflict resolution.
            global.fetch.mockResolvedValue({ok, json: async () => ({requests})});
            await expect(provider.fetchBuddyRequest()).resolves.toEqual([]);
            expect(provider.setState).not.toHaveBeenCalled();
            expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
        });

    it("ignores a completed request after switching accounts", async () => {
        // A response for the old account must not replace the newly signed-in account's list.
        let finish;
        global.fetch.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
        const pending = provider.fetchBuddyRequest();
        provider.state.username = "another-account";
        finish({ok: true, json: async () => ({requests: ["sam"]})});
        await pending;
        expect(provider.setState).not.toHaveBeenCalled();
    });
});
