import {NetworkContextProvider} from "../contexts/Networking";

jest.mock("expo-notifications", () => ({}));
jest.mock("../contexts/networkingHelpers/notifications", () => ({}));

describe("message read requests", () => {
    const originalFetch = global.fetch;
    let provider;
    beforeEach(() => {
        provider = new NetworkContextProvider({});
        provider.state = {...provider.state, token: "test-token", messageThread: [{content: "Previous"}]};
        provider.setState = jest.fn(change => { provider.state = {...provider.state, ...change}; });
        global.fetch = jest.fn();
    });
    afterEach(() => { global.fetch = originalFetch; });

    it("returns message arrays without changing the success contract", async () => {
        const messages = [{content: "Hello"}];
        global.fetch.mockResolvedValue({ok: true, json: async () => ({messages})});
        await expect(provider.getAllChatMessages("A")).resolves.toEqual(messages);
        expect(provider.state.messageThread).toEqual(messages);
    });

    it.each([403, 404])("preserves status %s and clears cached content even without a JSON body", async status => {
        // The screen must receive access denial even when an intermediary returns a non-JSON error.
        global.fetch.mockResolvedValue({ok: false, status});
        await expect(provider.getAllChatMessages("A")).rejects.toMatchObject({status});
        expect(provider.state.messageThread).toEqual([]);
    });

    it("preserves cached content for a temporary server error", async () => {
        global.fetch.mockResolvedValue({ok: false, status: 503});
        await expect(provider.getAllChatMessages("A")).rejects.toMatchObject({status: 503});
        expect(provider.state.messageThread).toEqual([{content: "Previous"}]);
    });

    it("propagates a dropped request without clearing the last successful messages", async () => {
        global.fetch.mockRejectedValue(new TypeError("Offline"));
        await expect(provider.getAllChatMessages("A")).rejects.toThrow("Offline");
        expect(provider.state.messageThread).toEqual([{content: "Previous"}]);
    });

    it("rejects malformed success responses rather than treating them as empty conversations", async () => {
        global.fetch.mockResolvedValue({ok: true, json: async () => ({detail: "Unexpected"})});
        await expect(provider.getAllChatMessages("A")).rejects.toThrow("Invalid message response");
        expect(provider.state.messageThread).toEqual([{content: "Previous"}]);
    });
});
