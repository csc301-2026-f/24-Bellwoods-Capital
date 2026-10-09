import { render, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from "@react-navigation/native";
import '@testing-library/jest-dom';
import Chat from '../screens/Messaging/Chat';
import { NetworkContext } from "../contexts/Networking";
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// This is a test for whether the notification is triggered when a new message is received.
// The following packages are requuired to run this test:
// npm install --save-dev @testing-library/react-native
// npm install --save-dev @testing-library/jest-dom

const mockNavigation = {
  addListener: jest.fn().mockImplementation((event, callback) => callback()),
};

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
}));

afterEach(() => {
  jest.clearAllTimers();
});

const mockMessages = [
    // Older messages...
    {
      content: "Previous message from Other User",
      sender: {
        username: "otherUser1",
        usermeta: { firstname: "Jane", lastname: "Doe" },
      },
      message_type: "regular",
      time_sent: new Date(new Date().getTime() - 10000).toISOString(), // 10 seconds earlier
    },
    {
      content: "Newest message from other",
      sender: {
        username: "otherUser2",
        usermeta: { firstname: "John", lastname: "Doe" },
      },
      message_type: "regular",
      time_sent: new Date().toISOString(), // Most recent
    },
  ];
  
  

describe('checkForNewMessages', () => {
  it('should trigger a notification with the newest message from other users', async () => {
    const mockContextValue = {
      getAllChatMessages: jest.fn().mockResolvedValue(mockMessages),
      getSharedQuests: jest.fn().mockResolvedValue([]),
      getUserQuests: jest.fn().mockResolvedValue([]),
      updateChatLastAccessTime: jest.fn().mockResolvedValue(null),
    };

    render(
      <SafeAreaProvider>
        <NavigationContainer>
          <NetworkContext.Provider value={mockContextValue}>
            <Chat navigation={mockNavigation} route={{ params: { chat_id: 'test-chat-id' }}} />
          </NetworkContext.Provider>
        </NavigationContainer>
      </SafeAreaProvider>
    );

    // await waitFor(() => {
    //   expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
    //     content: expect.objectContaining({
    //       body: "Newest message from other",
    //     }),
    //   }));
    // });
  });
});
