import React from "react";
import { render, fireEvent, act } from "@testing-library/react-native";
import QuestCard from "../components/QuestCard";
import { NetworkContext } from "../contexts/Networking";
import { isRootedExperimentalAsync } from "expo-device";
import { Provider as PaperProvider } from 'react-native-paper';

jest.mock("@expo/vector-icons", () => ({
  MaterialIcons: "MaterialIcons",
}));

// Example test data
const itemData = {
  id: 1,
  name: "Test Quest",
  instructions: "This is a test quest",
  category: "Test",
  points: 100,
}

describe("<QuestCard />", () => {
  // Mock functions
  const mockGetChats = jest.fn().mockResolvedValue([]);

  const mockNetworkContext = {
    getChats: mockGetChats,
  };

  // Basic rendering test
  // See UserQuestCard.test.js for examples of how to write tests for this
  it("renders correctly", () => {
  const { getByText } = render(
    <PaperProvider>
      <NetworkContext.Provider value={mockNetworkContext}>
        <QuestCard
          item={itemData}
          index={0}
          handleJourneyTap={() => {}}
          setSnackbarText={() => {}}
          setSnackbarVisible={() => {}}
          getPlaylistQuests={() => {}}
        />
      </NetworkContext.Provider>
    </PaperProvider>
  );

    expect(getByText(itemData.name)).toBeTruthy();
    expect(getByText(/Estimated Time:/)).toBeTruthy();
    expect(getByText(itemData.instructions)).toBeTruthy();
  });

  
  // it("removes a user quest from playlist", async () => {
  //     const mockSetSnackbarText = jest.fn();
  //     const mockSetSnackbarVisible = jest.fn();
  //     const mockGetPlaylistQuests = jest.fn();
  //     const mockRemoveFromPlaylist = jest.fn();
  //     const { getByTestId } = render(
  //         <NetworkContext.Provider value={{ removeFromPlaylist: mockRemoveFromPlaylist }}>
  //             <QuestCard
  //                 item={{
  //                     id: 1,
  //                     name: "Test Quest",
  //                     description: "This is a test quest",
  //                     category: "Test",
  //                     points: 100,
  //                 }}
  //                 index={0}
  //                 handleJourneyTap={() => {}}
  //                 setSnackbarText={mockSetSnackbarText}
  //                 setSnackbarVisible={mockSetSnackbarVisible}
  //                 getPlaylistQuests={mockGetPlaylistQuests}
  //                 isUserQuest={true}
  //                 isPlaylist={true}
  //             />
  //         </NetworkContext.Provider>
  //     );
  //     const menuButton = getByTestId('menuButton');
  //     fireEvent.press(menuButton);
  //     const removeButton = getByTestId('removeButton');
  //     fireEvent.press(removeButton);
  //     expect(mockRemoveFromPlaylist).toHaveBeenCalledWith(1, true);
  // });
});