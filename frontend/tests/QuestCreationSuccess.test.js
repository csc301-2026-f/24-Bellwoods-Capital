import React from "react";
import {Alert, Animated} from "react-native";
import {act, fireEvent, render, within} from "@testing-library/react-native";
import QuestFormScreen from "../screens/you/QuestFormScreen";
import QuestCreationSuccess from "../components/QuestCreationSuccess";
import {NetworkContextProvider} from "../contexts/Networking";
import {renderScreen} from "./helpers/renderScreen";

// The "Quest created" moment from the animations branch (#61), on the redesigned quest form.

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), MediaTypeOptions: {All: "All"}}));

describe("quest creation celebration", () => {
    let completeAnimation;
    let stopAnimation;
    let newQuest;
    const originalFetch = global.fetch;

    beforeEach(() => {
        jest.clearAllMocks();
        newQuest = jest.fn().mockResolvedValue({id: 57, name: "Take a walk"});
        stopAnimation = jest.fn();
        // Only the success card's sequence is captured; other sequences (button pops) run as no-ops.
        jest.spyOn(Animated, "sequence").mockImplementation(() => ({
            start: (callback) => { completeAnimation = callback; },
            stop: stopAnimation,
        }));
        jest.spyOn(Alert, "alert").mockImplementation(() => {});
        jest.spyOn(console, "warn").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
        if (originalFetch === undefined) delete global.fetch;
        else global.fetch = originalFetch;
    });

    const renderForm = () => renderScreen(QuestFormScreen, {
        network: {newQuest, getUserEmail: jest.fn().mockResolvedValue("user@example.com"), username: "user"},
    });
    const fillForm = (screen, title = "Take a walk") => {
        fireEvent.changeText(screen.getByPlaceholderText("What will you call this quest?"), title);
        fireEvent.changeText(screen.getByPlaceholderText("How to complete this quest"), "Walk outside");
        fireEvent.changeText(screen.getByPlaceholderText("How does this quest help?"), "Fresh air");
    };
    const submit = async (screen) => {
        await act(async () => { fireEvent.press(screen.getByText("Create quest")); });
    };
    const createButton = (screen) => screen.getByRole("button", {name: "Create quest"});

    it("shows the name and sparkles only after success, then goes back when it finishes", async () => {
        let resolveRequest;
        newQuest.mockImplementation(() => new Promise((resolve) => { resolveRequest = resolve; }));
        const screen = renderForm();
        fillForm(screen);
        await submit(screen);
        expect(screen.queryByTestId("quest-creation-success")).toBeNull();
        expect(screen.navigation.goBack).not.toHaveBeenCalled();

        await act(async () => resolveRequest({id: 57}));
        expect(within(screen.getByTestId("quest-creation-success")).getByText("Take a walk")).toBeTruthy();
        expect(screen.getAllByTestId("quest-success-sparkle")).toHaveLength(6);
        expect(screen.navigation.goBack).not.toHaveBeenCalled();
        expect(createButton(screen).props.accessibilityState.disabled).toBe(true);
        await submit(screen);
        expect(newQuest).toHaveBeenCalledTimes(1);

        act(() => completeAnimation({finished: true}));
        expect(screen.navigation.goBack).toHaveBeenCalledTimes(1);
    });

    it.each([null, []])("alerts once and allows a retry when creation returns %j", async (result) => {
        newQuest.mockResolvedValue(result);
        const screen = renderForm();
        fillForm(screen);
        await submit(screen);
        expect(Alert.alert).toHaveBeenCalledTimes(1);
        expect(Alert.alert).toHaveBeenCalledWith("Quest creation failed", "Please try again.");
        expect(screen.queryByTestId("quest-creation-success")).toBeNull();
        expect(screen.navigation.goBack).not.toHaveBeenCalled();
        expect(createButton(screen).props.accessibilityState.disabled).toBe(false);
    });

    it("allows a retry after a rejected request without celebrating", async () => {
        const error = new Error("Offline");
        newQuest.mockRejectedValue(error);
        const screen = renderForm();
        fillForm(screen);
        await submit(screen);
        expect(Alert.alert).toHaveBeenCalledWith("Quest creation failed", "Please try again.");
        expect(Alert.alert).toHaveBeenCalledTimes(1);
        expect(console.warn).toHaveBeenCalledWith("Saving the quest failed:", error);
        expect(screen.queryByTestId("quest-creation-success")).toBeNull();
        expect(createButton(screen).props.accessibilityState.disabled).toBe(false);
    });

    it.each(["http", "network"])("shows only one alert with the real networking method on %s failure", async (failure) => {
        jest.spyOn(console, "log").mockImplementation(() => {});
        const fetchMock = jest.fn();
        global.fetch = fetchMock;
        if (failure === "http") {
            fetchMock.mockResolvedValue({ok: false, status: 400, json: async () => ({name: ["Invalid title"]})});
        } else {
            fetchMock.mockRejectedValue(new Error("Offline"));
        }
        const provider = new NetworkContextProvider({});
        const networkingAlert = jest.spyOn(provider, "displayInvalidInfoAlert");
        newQuest = provider.newQuest;
        const screen = renderForm();
        fillForm(screen);
        await submit(screen);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(networkingAlert).not.toHaveBeenCalled();
        expect(Alert.alert).toHaveBeenCalledTimes(1);
        expect(Alert.alert).toHaveBeenCalledWith("Quest creation failed", "Please try again.");
        expect(screen.queryByTestId("quest-creation-success")).toBeNull();
    });

    it("does not submit or celebrate when required fields are empty", async () => {
        const screen = renderForm();
        await submit(screen);
        expect(newQuest).not.toHaveBeenCalled();
        expect(screen.queryByTestId("quest-creation-success")).toBeNull();
    });

    it("shows a trimmed title inside the success card", async () => {
        const screen = renderForm();
        fillForm(screen, "  \nTake a walk\n  ");
        await submit(screen);
        const card = within(screen.getByTestId("quest-creation-success"));
        expect(card.getByText("Take a walk").props.children).toBe("Take a walk");
    });

    it("editing a quest goes straight back without the celebration", async () => {
        const updateQuest = jest.fn().mockResolvedValue({id: 3});
        const screen = renderScreen(QuestFormScreen, {
            network: {updateQuest}, params: {quest: {id: 3, name: "Walk", instructions: "Go", explanation: "Air"}},
        });
        await act(async () => { fireEvent.press(screen.getByText("Save changes")); });
        expect(updateQuest).toHaveBeenCalled();
        expect(screen.queryByTestId("quest-creation-success")).toBeNull();
        expect(screen.navigation.goBack).toHaveBeenCalledTimes(1);
    });

    it("configures fade and pause timings, stops on unmount, and skips completion on cancellation", () => {
        const timing = jest.spyOn(Animated, "timing");
        const delay = jest.spyOn(Animated, "delay");
        const onFinish = jest.fn();
        const screen = render(<QuestCreationSuccess questName="Take a walk" onFinish={onFinish}/>);
        expect(timing).toHaveBeenNthCalledWith(1, expect.anything(), {toValue: 1, duration: 250, useNativeDriver: true});
        expect(delay).toHaveBeenCalledWith(2600);
        expect(timing).toHaveBeenNthCalledWith(2, expect.anything(), {toValue: 0, duration: 400, useNativeDriver: true});
        act(() => completeAnimation({finished: false}));
        expect(onFinish).not.toHaveBeenCalled();
        screen.unmount();
        expect(stopAnimation).toHaveBeenCalledTimes(1);
    });
});
