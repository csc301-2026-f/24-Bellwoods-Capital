import {fireEvent, waitFor} from "@testing-library/react-native";
import {CreateAccount, Username} from "../screens/onboarding/AuthScreens";
import {NetworkContextProvider} from "../contexts/Networking";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);

const inputByLabel = (root, label) => root.find((node) => node.type === "TextInput" && node.props.accessibilityLabel === label);

it("checks email when the field loses focus and clears the message when edited", () => {
    const {UNSAFE_root, getByText, queryByText} = renderScreen(CreateAccount);
    const email = inputByLabel(UNSAFE_root, "Email");

    fireEvent.changeText(email, "not-an-email");
    fireEvent(email, "blur");
    expect(getByText("Enter a valid email address")).toBeTruthy();

    fireEvent.changeText(email, "person@example.com");
    expect(queryByText("Enter a valid email address")).toBeNull();
});

it("checks email on Continue and passes trimmed details when valid", () => {
    const checkEmailAvailability = jest.fn().mockResolvedValue({ok: true, available: true});
    const {UNSAFE_root, getByTestId, getByText, navigation} = renderScreen(CreateAccount, {
        network: {checkEmailAvailability},
    });
    fireEvent.changeText(inputByLabel(UNSAFE_root, "First name"), " Sam ");
    fireEvent.changeText(inputByLabel(UNSAFE_root, "Email"), " bad-email ");
    fireEvent.changeText(inputByLabel(UNSAFE_root, "Password"), "password1");
    fireEvent.press(getByTestId("create-continue"));
    expect(getByText("Enter a valid email address")).toBeTruthy();
    expect(navigation.navigate).not.toHaveBeenCalled();

    fireEvent.changeText(inputByLabel(UNSAFE_root, "Email"), " person@example.com ");
    fireEvent.press(getByTestId("create-continue"));
    return waitFor(() => expect(navigation.navigate).toHaveBeenCalledWith("Username", {
        first: "Sam", last: "", email: "person@example.com", password: "password1",
    })).then(() => expect(checkEmailAvailability).toHaveBeenCalledWith("person@example.com"));
});

it("catches a duplicate email on Page 1 before opening Page 2", async () => {
    const checkEmailAvailability = jest.fn().mockResolvedValue({
        ok: true,
        available: false,
        message: "An account is already registered with this email address.",
    });
    const {UNSAFE_root, getByTestId, findByText, navigation} = renderScreen(CreateAccount, {
        network: {checkEmailAvailability},
    });
    fireEvent.changeText(inputByLabel(UNSAFE_root, "First name"), "Sam");
    fireEvent.changeText(inputByLabel(UNSAFE_root, "Email"), "person@example.com");
    fireEvent.changeText(inputByLabel(UNSAFE_root, "Password"), "password1");
    fireEvent.press(getByTestId("create-continue"));

    expect(await findByText("An account is already registered with this email address.")).toBeTruthy();
    expect(navigation.navigate).not.toHaveBeenCalled();
});

it("lets a valid email proceed when the availability endpoint is temporarily unavailable", async () => {
    const checkEmailAvailability = jest.fn().mockResolvedValue({ok: false, available: null});
    const {UNSAFE_root, getByTestId, navigation} = renderScreen(CreateAccount, {
        network: {checkEmailAvailability},
    });
    fireEvent.changeText(inputByLabel(UNSAFE_root, "First name"), "Sam");
    fireEvent.changeText(inputByLabel(UNSAFE_root, "Email"), "person@example.com");
    fireEvent.changeText(inputByLabel(UNSAFE_root, "Password"), "password1");
    fireEvent.press(getByTestId("create-continue"));

    await waitFor(() => expect(navigation.navigate).toHaveBeenCalledWith("Username", expect.objectContaining({
        email: "person@example.com",
    })));
});

it("handles an HTML 404 from the deployed email endpoint without JSON parsing failure", async () => {
    const provider = new NetworkContextProvider({});
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        text: jest.fn().mockResolvedValue("<!DOCTYPE html><html><title>Page not found</title></html>"),
    });

    await expect(provider.checkEmailAvailability("person@example.com")).resolves.toMatchObject({
        ok: false,
        available: null,
        message: "Email availability checking is temporarily unavailable.",
    });
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining("/api/auth/check-email/?email=person%40example.com"));
    global.fetch = originalFetch;
});

it("parses a JSON duplicate-email response from the availability endpoint", async () => {
    const provider = new NetworkContextProvider({});
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        text: jest.fn().mockResolvedValue(JSON.stringify({
            available: false,
            response: "An account is already registered with this email address.",
        })),
    });

    await expect(provider.checkEmailAvailability("person@example.com")).resolves.toMatchObject({
        ok: true,
        available: false,
        message: "An account is already registered with this email address.",
    });
    global.fetch = originalFetch;
});

it("returns duplicate email errors to Page 1 instead of showing them as username errors", async () => {
    const signUp = jest.fn().mockResolvedValue({
        ok: false,
        field: "email",
        message: "An account is already registered with this email address.",
    });
    const {getByTestId, navigation} = renderScreen(Username, {
        params: {first: "Sam", last: "Lee", email: "person@example.com", password: "password1"},
        network: {signUp},
    });

    fireEvent.press(getByTestId("create-account"));
    await waitFor(() => expect(navigation.navigate).toHaveBeenCalledWith("CreateAccount", {
        emailError: "An account is already registered with this email address.",
    }));
});

it("routes a legacy duplicate-email response back to Page 1", async () => {
    const provider = new NetworkContextProvider({});
    provider.setState = jest.fn();
    const navigation = {navigate: jest.fn(), setParams: jest.fn()};
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        json: jest.fn().mockResolvedValue({
            response: "An account is already registered with this email address.",
        }),
    });
    jest.spyOn(console, "log").mockImplementation(() => {});
    const {getByTestId} = renderScreen(Username, {
        params: {first: "Sam", last: "Lee", email: "person@example.com", password: "password1"},
        navigation,
        network: {signUp: provider.signUp},
    });

    fireEvent.press(getByTestId("create-account"));
    await waitFor(() => expect(navigation.navigate).toHaveBeenCalledWith("CreateAccount", {
        emailError: "An account is already registered with this email address.",
    }));
    global.fetch = originalFetch;
    jest.restoreAllMocks();
});

it("shows a returned email error under Page 1's email field", async () => {
    const message = "An account is already registered with this email address.";
    const navigation = {navigate: jest.fn(), setParams: jest.fn()};
    const {findByText} = renderScreen(CreateAccount, {params: {emailError: message}, navigation});

    expect(await findByText(message)).toBeTruthy();
    await waitFor(() => expect(navigation.setParams).toHaveBeenCalledWith({emailError: undefined}));
});

it("shows duplicate username errors on Page 2 under the username field", async () => {
    const message = "This username is already taken by another account.";
    const signUp = jest.fn().mockResolvedValue({ok: false, field: "username", message});
    const {getByTestId, findByText, navigation} = renderScreen(Username, {
        params: {first: "Sam", last: "Lee", email: "person@example.com", password: "password1"},
        network: {signUp},
    });

    fireEvent.press(getByTestId("create-account"));
    expect(await findByText(message)).toBeTruthy();
    expect(navigation.navigate).not.toHaveBeenCalled();
});
