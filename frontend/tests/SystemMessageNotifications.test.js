import {NetworkContextProvider} from "../contexts/Networking";

jest.mock("../contexts/networkingHelpers/notifications", () => ({}));

describe("system message push selection", () => {
    const originalFetch = global.fetch;
    afterEach(() => { global.fetch = originalFetch; });

    it.each([true, false])("sends the silent flag only when notifyMembers is %s", async (notifyMembers) => {
        // Verify the real networking helper preserves history while requesting no duplicate push.
        const provider = new NetworkContextProvider({});
        global.fetch = jest.fn().mockResolvedValue({json: async () => ({details: "Message sent successfully."})});
        await provider.sendSystemMessage("chat-1", "Membership history", {notifyMembers});
        const body = JSON.parse(global.fetch.mock.calls[0][1].body);
        expect(body).toEqual({chat_id: "chat-1", content: "Membership history", message_type: "system",
            ...(notifyMembers ? {} : {notify_members: false})});
    });

    it("keeps existing callers' push behavior by default", async () => {
        // Unrelated system messages must still notify members unless explicitly opted out.
        const provider = new NetworkContextProvider({});
        global.fetch = jest.fn().mockResolvedValue({json: async () => ({})});
        await provider.sendSystemMessage("chat-1", "System message");
        expect(JSON.parse(global.fetch.mock.calls[0][1].body)).not.toHaveProperty("notify_members");
    });
});
