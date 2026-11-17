import {NetworkContextProvider} from "../contexts/Networking";

jest.mock("expo-notifications", () => ({scheduleNotificationAsync: jest.fn()}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));

const response = (body, ok = true) => ({ok, json: jest.fn().mockResolvedValue(body)});

describe("buddy request networking", () => {
    const originalFetch = global.fetch;
    let provider;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        provider.state.token = "buddy-token";
        provider.state.username = "alice";
        provider.setState = jest.fn((update) => {
            provider.state = {...provider.state, ...(typeof update === "function" ? update(provider.state) : update)};
        });
        global.fetch = jest.fn();
        jest.spyOn(console, "log").mockImplementation(() => {});
    });

    afterEach(() => {
        global.fetch = originalFetch;
        jest.restoreAllMocks();
    });

    it("sends an authenticated request using the recipient field", async () => {
        global.fetch.mockResolvedValueOnce(response({code: "sent"}));

        await expect(provider.sendBuddyRequest("bob")).resolves.toEqual({ok: true, code: "sent"});
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toContain("/api/auth/send_buddy_request/");
        expect(options.method).toBe("POST");
        expect(options.headers.Authorization).toBe("Token buddy-token");
        expect(JSON.parse(options.body)).toEqual({to: "bob"});
    });

    it.each(["sent", "already_pending", "now_buddies", "already_buddies"])(
        "accepts the %s server outcome", async code => {
            global.fetch.mockResolvedValueOnce(response({code}));
            await expect(provider.sendBuddyRequest("bob")).resolves.toEqual({ok: true, code});
        }
    );

    it.each(["no_such_user", "same_user", "invalid_request"])(
        "preserves the %s server failure", async code => {
            global.fetch.mockResolvedValueOnce(response({code}, false));
            await expect(provider.sendBuddyRequest("bob")).resolves.toEqual({ok: false, code});
        }
    );

    it("rejects missing and self recipients without making a request", async () => {
        await expect(provider.sendBuddyRequest("")).resolves.toEqual({ok: false, code: "invalid_request"});
        await expect(provider.sendBuddyRequest("alice")).resolves.toEqual({ok: false, code: "same_user"});
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("returns a stable failure for server, malformed JSON, and network errors", async () => {
        global.fetch.mockResolvedValueOnce(response({}, false));
        await expect(provider.sendBuddyRequest("bob")).resolves.toEqual({ok: false, code: "request_failed"});

        global.fetch.mockResolvedValueOnce({ok: true, json: jest.fn().mockRejectedValue(new Error("bad json"))});
        await expect(provider.sendBuddyRequest("bob")).resolves.toEqual({ok: false, code: "request_failed"});

        global.fetch.mockRejectedValueOnce(new Error("offline"));
        await expect(provider.sendBuddyRequest("bob")).resolves.toEqual({ok: false, code: "network_error"});
    });

    it("fetches only the signed-in user's inbox and returns request names", async () => {
        global.fetch.mockResolvedValueOnce(response({requests: ["bob", "carol"]}));

        await expect(provider.fetchBuddyRequest()).resolves.toEqual(["bob", "carol"]);
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toContain("/api/auth/fetch_buddy_request/");
        expect(options.headers.Authorization).toBe("Token buddy-token");
        expect(JSON.parse(options.body)).toEqual({});
    });

    it("distinguishes an empty inbox from an inbox request failure", async () => {
        global.fetch.mockResolvedValueOnce(response({requests: []}));
        await expect(provider.fetchBuddyRequest()).resolves.toEqual([]);

        global.fetch.mockResolvedValueOnce(response({detail: "Unauthorized"}, false));
        await expect(provider.fetchBuddyRequest()).resolves.toBeNull();

        global.fetch.mockRejectedValueOnce(new Error("offline"));
        await expect(provider.fetchBuddyRequest()).resolves.toBeNull();
    });

    it.each([
        ["acceptBuddyRequest", "accept_buddy_request/", "accepted"],
        ["rejectBuddyRequest", "reject_buddy_request/", "rejected"],
    ])("authenticates %s and sends the requester's username", async (method, endpoint, code) => {
        global.fetch.mockResolvedValueOnce(response({code}));

        await expect(provider[method]("bob")).resolves.toBe(true);
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toContain(`/api/auth/${endpoint}`);
        expect(options.headers.Authorization).toBe("Token buddy-token");
        expect(JSON.parse(options.body)).toEqual({from: "bob"});
    });

    it("returns false for unsuccessful or stale accept and decline responses", async () => {
        global.fetch.mockResolvedValueOnce(response({code: "request_not_found"}, false))
            .mockResolvedValueOnce(response({code: "request_not_found"}, false));

        await expect(provider.acceptBuddyRequest("bob")).resolves.toBe(false);
        await expect(provider.rejectBuddyRequest("bob")).resolves.toBe(false);
    });

    it("searches authenticated buddy candidates with encoded queries and pagination", async () => {
        global.fetch.mockResolvedValueOnce(response({results: [{username: "bob", relationship: "incoming"}], next_page: 2}));

        await expect(provider.searchBuddyCandidates("Taylor Lee", 2)).resolves.toEqual({
            results: [{username: "bob", relationship: "incoming"}],
            next_page: 2,
        });
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toContain("/api/auth/buddy-candidates/?q=Taylor%20Lee&page=2");
        expect(options.headers.Authorization).toBe("Token buddy-token");
    });

    it("returns search failures to the screen for retry", async () => {
        global.fetch.mockResolvedValueOnce(response({error: "Unavailable"}, false));

        await expect(provider.searchBuddyCandidates("bob")).rejects.toThrow("Could not search buddies");
    });

    it("matches contact numbers in one authenticated batch", async () => {
        global.fetch.mockResolvedValueOnce(response({results: [{username: "bob", relationship: "none"}]}));

        await expect(provider.matchBuddyContacts(["15551234567", "5559990000"])).resolves.toEqual({
            results: [{username: "bob", relationship: "none"}],
        });
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toContain("/api/auth/match-buddy-contacts/");
        expect(options.headers.Authorization).toBe("Token buddy-token");
        expect(JSON.parse(options.body)).toEqual({phone_numbers: ["15551234567", "5559990000"]});
    });
});
