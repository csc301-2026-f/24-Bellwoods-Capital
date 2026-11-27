import {questHowTo} from "../utils/questHelpers";

// "How to do it" is one block of text (partner feedback): shown as the author typed it, without step numbers.
describe("questHowTo", () => {
    it("drops the numbers from numbered instructions", () => {
        expect(questHowTo({instructions: "1) Spend $10 on someone.\n2) Write down how it felt."}))
            .toBe("Spend $10 on someone.\nWrite down how it felt.");
        expect(questHowTo({instructions: "1. Warm up. 2. Do push-ups."})).toBe("Warm up. 2. Do push-ups.");
    });

    it("keeps line breaks as typed, without adding gaps between lines", () => {
        const text = "The keys are to:\nLimit being judgemental\nLimit being defensive\n\nGive it a shot!";
        expect(questHowTo({instructions: text})).toBe(text);
    });

    it("shrinks runs of blank lines to one", () => {
        expect(questHowTo({instructions: "Pick someone.\n\n\n\nCall them.  \n"})).toBe("Pick someone.\n\nCall them.");
    });

    it("is empty when a quest has no instructions to show", () => {
        expect(questHowTo({instructions: "placeholder"})).toBe("");
        expect(questHowTo({})).toBe("");
    });

    it("falls back to the description when it isn't already the why", () => {
        expect(questHowTo({explanation: "Why.", description: "Step one.\nStep two."})).toBe("Step one.\nStep two.");
        expect(questHowTo({description: "Only text."})).toBe("");
    });
});
