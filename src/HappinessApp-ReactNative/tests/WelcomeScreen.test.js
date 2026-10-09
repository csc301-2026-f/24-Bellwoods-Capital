import React from "react";
import { render, fireEvent } from "@testing-library/react-native";
import WelcomeScreen from "../screens/WelcomeScreen"; // Adjust the import path accordingly

describe("WelcomeScreen", () => {
  it("renders the welcome message initially", () => {
    const { getByText } = render(<WelcomeScreen />);

    expect(getByText(/Hey, you’re awake!/)).toBeTruthy();
    expect(getByText(/Are you feeling overwhelmed?/)).toBeTruthy();
    expect(getByText(/Ray was journalling about his happy place/)).toBeTruthy();
  });

  it("renders the daily report upon pressing continue", () => {
    const { getByText, queryByText } = render(<WelcomeScreen />);

    // Verify initial state
    expect(getByText(/Hey, you’re awake!/)).toBeTruthy();
    expect(queryByText(/Daily Report/)).toBeFalsy(); // Daily report should not be visible yet

    // Press the Continue button to trigger state change
    fireEvent.press(getByText("Continue"));

    // Verify daily report is shown after button press
    expect(queryByText(/Hey, you’re awake!/)).toBeFalsy(); // Welcome message should not be visible anymore
    expect(getByText(/Daily Report/)).toBeTruthy();
    expect(getByText(/Good Morning/)).toBeTruthy();
    expect(getByText(/Your current progress on the _ Journey is/)).toBeTruthy();
  });

  it("calls finishWelcome upon pressing continue in daily report", () => {
    // Mock the finishWelcome prop function
    const finishWelcomeMock = jest.fn();
    const { getByText } = render(
      <WelcomeScreen finishWelcome={finishWelcomeMock} />
    );

    // Navigate to the daily report
    fireEvent.press(getByText("Continue"));

    // Press the Continue button on the daily report
    fireEvent.press(getByText("Continue"));

    // Verify finishWelcome was called
    expect(finishWelcomeMock).toHaveBeenCalledTimes(1);
  });
});
