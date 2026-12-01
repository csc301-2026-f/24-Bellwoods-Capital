import {fireEvent, waitFor} from "@testing-library/react-native";
import ShareQuestScreen from "../screens/quest/ShareQuestScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

const quest = {id: 5, name: "Walk outside"};
const network = () => ({
    username: "me",
    journeys: [],
    getUserMeta: jest.fn(),
    getChats: jest.fn().mockResolvedValue([
        {chat_id: "c1", name: "me, sam", members: [{username: "me"}, {username: "sam"}]},
    ]),
    getPlaylistQuests: jest.fn().mockResolvedValue([]),
    checkCompleteJourney: jest.fn(),
    sendQuestShareMessage: jest.fn().mockResolvedValue({ok: true}),
    addToPlaylist: jest.fn().mockResolvedValue(true),
});

it("requires a recipient before sending", async () => {
    const n = network();
    const {findByText, getByText, navigation} = renderScreen(ShareQuestScreen,
        {network: n, params: {quest, purpose: "invite"}});
    expect(await findByText("Invite a Buddy")).toBeTruthy();
    fireEvent.press(getByText("Choose recipients"));
    expect(navigation.popToTop).not.toHaveBeenCalled();
    expect(n.sendQuestShareMessage).not.toHaveBeenCalled();
});

it("blocks AI quests with a clear explanation and never sends them", async () => {
    const n = network();
    const {findByText, queryByText, getByText} = renderScreen(ShareQuestScreen,
        {network: n, params: {quest: {...quest, is_ai_generated: true}, purpose: "invite"}});
    expect(await findByText("AI quests are personal and can’t be shared.")).toBeTruthy();
    expect(queryByText("Message")).toBeNull();
    fireEvent.press(getByText("Back"));
    expect(n.sendQuestShareMessage).not.toHaveBeenCalled();
});

it("closes an invite with goBack", async () => {
    const {findByLabelText, navigation} = renderScreen(ShareQuestScreen,
        {network: network(), params: {quest, purpose: "invite"}});
    fireEvent.press(await findByLabelText("Back"));
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
    expect(navigation.popToTop).not.toHaveBeenCalled();
});

it("shares an invited quest and preserves a failed recipient for retry", async () => {
    const n = network();
    n.sendQuestShareMessage.mockResolvedValueOnce({ok: false, error: "Try again"})
        .mockResolvedValueOnce({ok: true});
    const {findByText, getByText, navigation} = renderScreen(ShareQuestScreen,
        {network: n, params: {quest, purpose: "invite"}});
    fireEvent.press(await findByText("sam"));
    fireEvent.press(getByText("Send to 1 chat"));
    await waitFor(() => expect(n.sendQuestShareMessage).toHaveBeenCalledWith(
        "c1", 5, "built_in", expect.any(String), "invite", ""));
    expect(navigation.popToTop).not.toHaveBeenCalled();
    fireEvent.press(getByText("Send to 1 chat"));
    await waitFor(() => expect(navigation.goBack).toHaveBeenCalledTimes(1));
    expect(navigation.popToTop).not.toHaveBeenCalled();
    expect(n.sendQuestShareMessage).toHaveBeenCalledTimes(2);
});

it("shares an optional response only when selected", async () => {
    const n = network();
    const {findByText, getByText, navigation} = renderScreen(ShareQuestScreen,
        {network: n, params: {quest: {...quest, is_user_quest: true}, answer: "Felt calm", purpose: "share"}});
    fireEvent.press(await findByText("sam"));
    fireEvent.press(getByText("Share my response with all selected chats"));
    fireEvent.press(getByText("Share with 1 chat"));
    await waitFor(() => expect(navigation.popToTop).toHaveBeenCalled());
    expect(n.sendQuestShareMessage).toHaveBeenCalledWith(
        "c1", 5, "submitted", expect.any(String), "share", "Felt calm");
});

it("celebrates a finished journey", async () => {
    const n = network();
    const {findByText} = renderScreen(ShareQuestScreen, {network: n,
        params: {quest, journey: {id: 2, name: "Calm"}, journeyCompleted: true}});
    expect(await findByText("You finished the journey")).toBeTruthy();
});
