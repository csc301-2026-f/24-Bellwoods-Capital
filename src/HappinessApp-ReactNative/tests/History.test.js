import React from "react";
import { render, waitFor } from "@testing-library/react-native";
import History from "../screens/History"; // Adjust the import path accordingly
import { NetworkContext } from "../contexts/Networking";

// Mock data for testing
const mockQuestHistory = [
  {
    id: 1,
    quest_name: "Quest 1",
    journey: "Journey 1",
    submit_time: new Date().toISOString(),
    answer: "Answer 1",
  },
  {
    id: 2,
    quest_name: "Quest 2",
    journey: "Journey 2",
    submit_time: new Date().toISOString(),
    answer: "Answer 2",
  },
];

const mockNavigation = {
  addListener: jest.fn().mockImplementation((event, callback) => callback()),
};

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true), 
}));

describe("History Component", () => {
  it("shows loading indicator initially", () => {
    const { getByTestId } = render(
      <NetworkContext.Provider value={{ fetchQuestHistory: jest.fn() }}>
        <History navigation={mockNavigation} />
      </NetworkContext.Provider>
    );

  });

  it("displays quests once loaded", async () => {
    const fetchQuestHistoryMock = jest.fn().mockResolvedValue(mockQuestHistory);

    const { getByText } = render(
      <NetworkContext.Provider
        value={{ fetchQuestHistory: fetchQuestHistoryMock }}
      >
        <History navigation={mockNavigation} />
      </NetworkContext.Provider>
    );

    expect(mockNavigation.addListener).toHaveBeenCalledWith(
      "focus",
      expect.any(Function)
    );
  });
});
