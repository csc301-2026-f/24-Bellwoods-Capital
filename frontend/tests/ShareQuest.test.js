import {fireEvent, waitFor} from "@testing-library/react-native";
import ShareQuestScreen from "../screens/quest/ShareQuestScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

const quest = {id: 5, name: "Walk outside"};
const network = () => ({
    getUserMeta: jest.fn(),
    getChats: jest.fn().mockResolvedValue([
        {chat_id: "c1", name: "me, sam", members: [{username: "me"}, {username: "sam"}]},
    ]),
    getPlaylistQuests: jest.fn().mockResolvedValue([]),
    checkCompleteJourney: jest.fn(),
    sendQuestSuccessMessage: jest.fn().mockResolvedValue(true),
    sendQuestResponseMessage: jest.fn().mockResolvedValue(true),
    addToPlaylist: jest.fn().mockResolvedValue(true),
});

it("finishes without sharing", async () => {
    const n = network();
    const {findByText, navigation} = renderScreen(ShareQuestScreen, {network: n, params: {quest}});
    fireEvent.press(await findByText("Done"));
    await waitFor(() => expect(navigation.popToTop).toHaveBeenCalled());
    expect(n.sendQuestSuccessMessage).not.toHaveBeenCalled();
});

it("shares the reflection with a chosen chat and adds the quest to favourites", async () => {
    const n = network();
    const {findByText, getByText, getByLabelText, navigation} = renderScreen(ShareQuestScreen,
        {network: n, params: {quest, answer: "Felt calm"}});
    fireEvent.press(await findByText("sam"));
    fireEvent.press(getByText("My reflection"));
    fireEvent.press(getByLabelText("Add to favourites"));
    fireEvent.press(getByText("Share with 1 chat"));
    await waitFor(() => expect(navigation.popToTop).toHaveBeenCalled());
    expect(n.sendQuestResponseMessage).toHaveBeenCalledWith("c1", 5, "Felt calm");
    expect(n.addToPlaylist).toHaveBeenCalledWith(5);
});

it.each([["an AI pick", {is_ai_generated: true}], ["a bought quest", {is_unlocked: true}]])(
    "doesn't offer favourites for %s", async (_, extra) => {
        const {findByText, queryByLabelText} = renderScreen(ShareQuestScreen,
            {network: network(), params: {quest: {...quest, ...extra}}});
        expect(await findByText("Done")).toBeTruthy();
        expect(queryByLabelText("Add to favourites")).toBeNull();
    });

it("celebrates a finished journey", async () => {
    const n = network();
    const {findByText} = renderScreen(ShareQuestScreen, {network: n,
        params: {quest, journey: {id: 2, name: "Calm"}, journeyCompleted: true}});
    expect(await findByText("You finished the journey")).toBeTruthy();
});
