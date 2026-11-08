import {reminderOptions} from "../utils/questReminder";

jest.mock("expo-notifications", () => ({}));

const at = (h, m = 0) => {
    const d = new Date(2026, 10, 4, h, m);
    return d;
};

it("offers an hour from now, this evening and tomorrow morning during the day", () => {
    expect(reminderOptions(at(10)).map((o) => o.key)).toEqual(["hour", "evening", "morning"]);
});

it("drops this evening once it has passed", () => {
    expect(reminderOptions(at(20)).map((o) => o.key)).toEqual(["hour", "morning"]);
});

it("does not offer an hour from now late at night", () => {
    expect(reminderOptions(at(22, 30)).map((o) => o.key)).toEqual(["morning"]);
});
