import {fireEvent, waitFor} from "@testing-library/react-native";
import SettingsScreen from "../screens/you/SettingsScreen";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@react-native-community/datetimepicker", () => () => null);
jest.useRealTimers();

it("turns streak reminders on through the server settings", async () => {
    const network = {
        getStreakReminderSettings: jest.fn().mockResolvedValue({enabled: false, time: "19:30:00"}),
        getUserMeta: jest.fn().mockResolvedValue({}),
        setStreakReminderSettings: jest.fn().mockResolvedValue({enabled: true, time: "19:30:00"}),
        getUserEmail: jest.fn().mockResolvedValue("me@example.com"),
    };
    const {findByText, getByLabelText} = renderScreen(SettingsScreen, {network});
    expect(await findByText("me@example.com")).toBeTruthy();
    fireEvent.press(getByLabelText("Streak reminders"));
    await waitFor(() => expect(network.setStreakReminderSettings).toHaveBeenCalledWith({enabled: true}));
});
