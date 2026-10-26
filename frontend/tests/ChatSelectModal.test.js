import React from 'react';
import { Provider as PaperProvider } from 'react-native-paper';
import { render } from '@testing-library/react-native';
import { NetworkContext } from "../contexts/Networking";
import { ChatSelectModal } from "../components/ChatSelectModal";
import { cleanup } from '@testing-library/react-native';


afterEach(() => {
  cleanup();  // Cleanup after each test
  jest.clearAllMocks();  // Clear any mocks if necessary
});

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true),
}));

describe('<ChatSelectModal/>', () => {
    const mockGetChats = jest.fn();
    // ChatSelectModal hides chats with only one member, so use a group chat
    mockGetChats.mockReturnValue(new Promise((resolve, reject) => {
        resolve([
            {chat_id: 1, name: "testChat", members: [
                {username: "testUser"}, {username: "buddy1"}, {username: "buddy2"},
            ]}
        ]);
    }));
    const mockGetAllChatMetadata = jest.fn().mockResolvedValue({
        1: {latest_message_time: -1, num_unread_messages: 0},
    });
    const mockNetworkContext = {
        getChats: mockGetChats,
        getAllChatMetadata: mockGetAllChatMetadata,
    };

    it('renders correctly', async () => {
        const tree = render(
            <PaperProvider>
                <NetworkContext.Provider value={mockNetworkContext}>
                    <ChatSelectModal visible={true} onPressChatRoom={() => {}} setVisible={() => {}} title={"Chat"}/>
                </NetworkContext.Provider>
            </PaperProvider>
        );

        // Wait for the chats to be populated before checking snapshot
        await tree.findByTestId("chat0");

        expect(tree).toMatchSnapshot();
    });

    it('loads chatrooms', async () => {
        const component = render(
            <PaperProvider>
                <NetworkContext.Provider value={mockNetworkContext}>
                    <ChatSelectModal visible={true} onPressChatRoom={() => {}} setVisible={() => {}} title={"Chat"}/>
                </NetworkContext.Provider>
            </PaperProvider>
        );

        expect(await component.findByTestId("chat0")).toBeDefined();
    });
});
