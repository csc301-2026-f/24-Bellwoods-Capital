import {fireEvent, waitFor} from "@testing-library/react-native";
import NewChatScreen from "../screens/buddies/NewChatScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({}));
jest.mock("../screens/Achievements", () => ({notifyOfNewlyCompletedAchievements: jest.fn()}));

describe("new-chat notification ownership", () => {
    let network;
    beforeEach(() => {
        // Exercise real NewChatScreen -> chatWithBuddy calls with only network boundaries mocked.
        network = {
            fetchBuddy: jest.fn().mockResolvedValue(["sam", "alex"]),
            getChats: jest.fn().mockResolvedValue([]),
            createChat: jest.fn().mockResolvedValue({chat_id: "created", members: [], admins: []}),
            sendSystemMessage: jest.fn().mockResolvedValue({}),
        };
    });

    it("creates a buddy chat with a silent history entry", async () => {
        const screen = renderScreen(NewChatScreen, {network});
        fireEvent.press(await screen.findByText("@sam"));
        fireEvent.press(screen.getByText("Message sam"));
        await waitFor(() => expect(screen.navigation.replace).toHaveBeenCalledWith(
            "Chat", {chat_id: "created", name: "sam", fromNotification: false, notificationIdentifier: undefined}));
        expect(network.createChat).toHaveBeenCalledTimes(1);
        expect(network.sendSystemMessage).toHaveBeenCalledTimes(1);
        expect(network.sendSystemMessage).toHaveBeenCalledWith("created",
            "You're now friends, me and sam! Say hi!", {notifyMembers: false});
    });

    it("opens an existing buddy chat without creating another chat or history entry", async () => {
        // Reopening a known conversation must not trigger a new invitation or system push.
        network.getChats.mockResolvedValue([{chat_id: "existing", members: [{username: "me"}, {username: "sam"}]}]);
        const screen = renderScreen(NewChatScreen, {network});
        fireEvent.press(await screen.findByText("@sam"));
        fireEvent.press(screen.getByText("Message sam"));
        await waitFor(() => expect(screen.navigation.replace).toHaveBeenCalledWith(
            "Chat", {chat_id: "existing", name: "sam", fromNotification: false, notificationIdentifier: undefined}));
        expect(network.createChat).not.toHaveBeenCalled();
        expect(network.sendSystemMessage).not.toHaveBeenCalled();
    });

    it("creates a group with a silent history entry", async () => {
        const screen = renderScreen(NewChatScreen, {network});
        fireEvent.press(await screen.findByText("@sam"));
        fireEvent.press(screen.getByText("@alex"));
        fireEvent.press(screen.getByText("Create group with 2 buddies"));
        await waitFor(() => expect(screen.navigation.replace).toHaveBeenCalledWith(
            "Chat", expect.objectContaining({chat_id: "created", fromNotification: false, notificationIdentifier: undefined})));
        expect(network.sendSystemMessage).toHaveBeenCalledWith("created",
            "me created the group chat", {notifyMembers: false});
    });
});
