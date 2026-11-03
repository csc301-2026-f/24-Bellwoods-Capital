import {reminderPlan} from "../utils/questReminder";

const at = (h, m = 0) => {
    const d = new Date(2026, 10, 3, h, m, 0, 0);
    return d;
};

describe("reminderPlan", () => {
    it("uses the user's reminder time while it is still ahead today", () => {
        const plan = reminderPlan("19:30:00", at(9));
        expect(plan.at.getHours()).toBe(19);
        expect(plan.at.getMinutes()).toBe(30);
        expect(plan.label).toBe("Remind me at 7:30 pm");
    });

    it("falls back to 7:30 pm when no reminder time is saved", () => {
        expect(reminderPlan(null, at(8)).label).toBe("Remind me at 7:30 pm");
    });

    it("offers two hours from now once the reminder time has passed", () => {
        const plan = reminderPlan("19:30:00", at(20));
        expect(plan.label).toBe("Remind me in 2 hours");
        expect(plan.at.getHours()).toBe(22);
    });

    it("skips a reminder time less than 10 minutes away", () => {
        expect(reminderPlan("19:30:00", at(19, 25)).label).toBe("Remind me in 2 hours");
    });

    it("offers nothing when two hours from now is 11 pm or later", () => {
        expect(reminderPlan("19:30:00", at(21, 30))).toBeNull();
        expect(reminderPlan("19:30:00", at(23))).toBeNull();
    });
});
