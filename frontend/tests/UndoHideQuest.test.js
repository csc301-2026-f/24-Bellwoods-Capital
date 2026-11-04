import {NetworkContextProvider} from "../contexts/Networking";
import FeaturedQuests from "../screens/FeaturedQuests";

jest.mock("../contexts/networkingHelpers/BackendURL", () => "http://backend.test");

const questA = {id: 1, name: "Quest A"};
const questB = {id: 2, name: "Quest B"};
const questC = {id: 3, name: "Quest C"};
const questD = {id: 4, name: "Quest D"};

// Lets us call a component's methods without rendering it: setState just merges into this.state
function useFakeSetState(component) {
    component.setState = (update) => {
        const changes = typeof update === "function" ? update(component.state, component.props) : update;
        component.state = {...component.state, ...changes};
    };
}

describe("insertHiddenQuestInPlace", () => {
    let provider;

    beforeEach(() => {
        provider = new NetworkContextProvider({});
        useFakeSetState(provider);
        provider.state = {...provider.state, allQuests: [questA, questB, questD]};
    });

    it("puts the quest back in the middle of the list", () => {
        provider.insertHiddenQuestInPlace(questC, 2);
        expect(provider.state.allQuests).toEqual([questA, questB, questC, questD]);
    });

    it("puts the quest back at the start of the list", () => {
        provider.insertHiddenQuestInPlace(questC, 0);
        expect(provider.state.allQuests).toEqual([questC, questA, questB, questD]);
    });

    it("puts the quest back at the end of the list", () => {
        provider.insertHiddenQuestInPlace(questC, 3);
        expect(provider.state.allQuests).toEqual([questA, questB, questD, questC]);
    });

    it("adds the quest to the end when its original position is unknown (-1)", () => {
        provider.insertHiddenQuestInPlace(questC, -1);
        expect(provider.state.allQuests).toEqual([questA, questB, questD, questC]);
    });

    it("does not remove any other quests", () => {
        provider.insertHiddenQuestInPlace(questC, 2);
        expect(provider.state.allQuests).toHaveLength(4);
    });

    it("creates a new list instead of changing the old one", () => {
        const oldList = provider.state.allQuests;
        provider.insertHiddenQuestInPlace(questC, 2);
        expect(provider.state.allQuests).not.toBe(oldList);
        expect(oldList).toEqual([questA, questB, questD]);
    });
    it("does not add a quest that is already in the list", () => {
        provider.insertHiddenQuestInPlace(questB, 0);
        expect(provider.state.allQuests).toEqual([questA, questB, questD]);
    });
    it("restores a quest even if a purchased quest has the same id", () => {
        const purchasedQuest = {id: 3, name: "Purchased Quest", is_unlocked: true};
        provider.state = {...provider.state, allQuests: [questA, purchasedQuest, questB, questD]};
        provider.insertHiddenQuestInPlace(questC, 3);
        expect(provider.state.allQuests).toEqual([questA, purchasedQuest, questB, questC, questD]);
    });
});

describe("FeaturedQuests hide and Undo", () => {
    let screen;
    let context;

    beforeEach(() => {
        screen = new FeaturedQuests({allQuests: [questA, questB, questC, questD], allJourneys: []});
        useFakeSetState(screen);
        context = {
            hideQuest: jest.fn().mockResolvedValue({quest_id: questC.id, hidden: true}),
            unhideQuest: jest.fn().mockResolvedValue({quest_id: questC.id, hidden: false}),
            insertHiddenQuestInPlace: jest.fn(),
            getFeaturedQuests: jest.fn(),
        };
        screen.context = context;
    });

    async function hide(quest) {
        screen.handleHideQuest(quest);
        await screen.confirmHideQuest();
    }

    it("remembers the hidden quest's original position", async () => {
        await hide(questC);
        expect(screen.state.undoableHiddenQuest).toBe(questC);
        expect(screen.state.undoableHiddenIndex).toBe(2);
    });

    it("Undo restores the quest to its original position", async () => {
        await hide(questC);
        await screen.undoHideQuest(questC);
        expect(context.unhideQuest).toHaveBeenCalledWith(questC.id);
        expect(context.insertHiddenQuestInPlace).toHaveBeenCalledWith(questC, 2);
    });

    it("Undo does not reload (reshuffle) the quest list", async () => {
        await hide(questC);
        await screen.undoHideQuest(questC);
        expect(context.getFeaturedQuests).not.toHaveBeenCalled();
    });

    it("Undo works for the first quest in the list", async () => {
        await hide(questA);
        await screen.undoHideQuest(questA);
        expect(context.insertHiddenQuestInPlace).toHaveBeenCalledWith(questA, 0);
    });

    it("Undo works for the last quest in the list", async () => {
        await hide(questD);
        await screen.undoHideQuest(questD);
        expect(context.insertHiddenQuestInPlace).toHaveBeenCalledWith(questD, 3);
    });

    it("Undo clears the Undo prompt", async () => {
        await hide(questC);
        await screen.undoHideQuest(questC);
        expect(screen.state.undoableHiddenQuest).toBeNull();
        expect(screen.state.undoableHiddenIndex).toBeNull();
    });

    it("does not offer Undo when hiding fails", async () => {
        context.hideQuest.mockResolvedValue(null);
        await hide(questC);
        expect(screen.state.undoableHiddenQuest).toBeNull();
        expect(screen.state.undoableHiddenIndex).toBeNull();
    });

    it("does not put the quest back when unhiding fails", async () => {
        await hide(questC);
        context.unhideQuest.mockResolvedValue(null);
        await screen.undoHideQuest(questC);
        expect(context.insertHiddenQuestInPlace).not.toHaveBeenCalled();
    });

    it("does nothing when Undo is pressed with no quest", async () => {
        await screen.undoHideQuest(null);
        expect(context.unhideQuest).not.toHaveBeenCalled();
        expect(context.insertHiddenQuestInPlace).not.toHaveBeenCalled();
    });

    it("dismissing the Undo prompt forgets the saved position", async () => {
        await hide(questC);
        await screen.dismissUndoPrompt();
        expect(screen.state.undoableHiddenQuest).toBeNull();
        expect(screen.state.undoableHiddenIndex).toBeNull();
    });
        it("pressing Undo twice quickly only restores the quest once", async () => {
        await hide(questC);
        await Promise.all([screen.undoHideQuest(questC), screen.undoHideQuest(questC)]);
        expect(context.unhideQuest).toHaveBeenCalledTimes(1);
        expect(context.insertHiddenQuestInPlace).toHaveBeenCalledTimes(1);
    });
    it("saves the hidden quest's position, not a purchased quest with the same id", async () => {
        const purchasedQuest = {id: 3, name: "Purchased Quest", is_unlocked: true};
        screen.props = {...screen.props, allQuests: [purchasedQuest, questA, questB, questC, questD]};
        await hide(questC);
        expect(screen.state.undoableHiddenIndex).toBe(3);
    });
});