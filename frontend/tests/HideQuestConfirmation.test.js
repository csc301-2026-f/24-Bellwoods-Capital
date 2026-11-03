import React from "react";
import {render, fireEvent} from "@testing-library/react-native";
import HideQuestConfirmation from "../components/HideQuestConfirmation";

jest.mock("react-native-safe-area-context", () => ({
    useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

jest.useRealTimers();

it("confirms only when Hide quest is pressed", () => {
    const onConfirm = jest.fn();
    const {getByText} = render(
        <HideQuestConfirmation visible onConfirm={onConfirm} onDismiss={jest.fn()}/>
    );

    expect(getByText("Move to Hidden?")).toBeTruthy();
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.press(getByText("Hide quest"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
});

it("cancels without confirming", () => {
    const onConfirm = jest.fn();
    const onDismiss = jest.fn();
    const {getByText} = render(
        <HideQuestConfirmation visible onConfirm={onConfirm} onDismiss={onDismiss}/>
    );

    fireEvent.press(getByText("Cancel"));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
});

it("does not show the popup when closed", () => {
    const {queryByText} = render(
        <HideQuestConfirmation visible={false} onConfirm={jest.fn()} onDismiss={jest.fn()}/>
    );

    expect(queryByText("Move to Hidden?")).toBeNull();
});
