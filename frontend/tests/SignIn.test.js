import {fireEvent, waitFor} from "@testing-library/react-native";
import {LogIn} from "../screens/onboarding/AuthScreens";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.useRealTimers();

it("asks for both fields before logging in", async () => {
    const signIn = jest.fn();
    const {getByTestId, findByText} = renderScreen(LogIn, {network: {signIn}});
    fireEvent.press(getByTestId("log-in"));
    expect(await findByText("Fill in both fields.")).toBeTruthy();
    expect(signIn).not.toHaveBeenCalled();
});

it("logs in with the typed username and password", async () => {
    const signIn = jest.fn().mockResolvedValue("ok");
    const {getByTestId, UNSAFE_root} = renderScreen(LogIn, {network: {signIn}});
    const inputs = UNSAFE_root.findAll((n) => n.type === "TextInput");
    fireEvent.changeText(inputs[0], " sam ");
    fireEvent.changeText(inputs[inputs.length - 1], "pw");
    fireEvent.press(getByTestId("log-in"));
    await waitFor(() => expect(signIn).toHaveBeenCalledWith("sam", "pw", {quiet: true}));
});

it("explains a wrong password", async () => {
    const signIn = jest.fn().mockResolvedValue("wrong");
    const {getByTestId, findByText, UNSAFE_root} = renderScreen(LogIn, {network: {signIn}});
    const inputs = UNSAFE_root.findAll((n) => n.type === "TextInput");
    fireEvent.changeText(inputs[0], "sam");
    fireEvent.changeText(inputs[inputs.length - 1], "nope");
    fireEvent.press(getByTestId("log-in"));
    expect(await findByText(/don’t match/)).toBeTruthy();
});

it("toggles Remember me", async () => {
    const {getByText} = renderScreen(LogIn);
    fireEvent.press(getByText("Remember me"));
    fireEvent.press(getByText("Remember me"));
});
