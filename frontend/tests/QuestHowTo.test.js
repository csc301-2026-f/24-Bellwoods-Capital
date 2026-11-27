import {questHowTo} from "../utils/questHelpers";

// "How to do it" is one block of text (partner feedback): no step numbers, one paragraph per step.
describe("questHowTo", () => {
    it("drops the numbers from numbered instructions and keeps each step as its own paragraph", () => {
        expect(questHowTo({instructions: "1) Spend $10 on someone.\n2) Write down how it felt."}))
            .toBe("Spend $10 on someone.\n\nWrite down how it felt.");
        // A lone leading number goes too; numbers in the middle of a line are left alone.
        expect(questHowTo({instructions: "1) Do it."})).toBe("Do it.");
        expect(questHowTo({instructions: "1. Warm up. 2. Do push-ups."})).toBe("Warm up. 2. Do push-ups.");
        expect(questHowTo({instructions: "Repeat up to 4 times."})).toBe("Repeat up to 4 times.");
    });

    it("keeps line-by-line instructions as separate paragraphs", () => {
        expect(questHowTo({instructions: "Pick someone.\nCall them."})).toBe("Pick someone.\n\nCall them.");
    });

    it("leaves single-paragraph instructions as written", () => {
        expect(questHowTo({instructions: "Pick someone. Call them."})).toBe("Pick someone. Call them.");
    });

    it("is empty when a quest has no instructions to show", () => {
        expect(questHowTo({instructions: "placeholder"})).toBe("");
        expect(questHowTo({})).toBe("");
    });
});
