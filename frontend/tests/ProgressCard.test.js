import React from 'react';
import '@testing-library/react-native/extend-expect';
import TestRenderer, { act } from 'react-test-renderer';
import JourneyProgressCard from '../components/JourneyProgressCard';
import { Provider as PaperProvider } from 'react-native-paper';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true), 
}));

describe('<JourneyProgressCard />', () => {
  const mockDropJourney = jest.fn();
  const mockStartNextQuest = jest.fn();

  it('renders correctly', () => {
    const tree = TestRenderer.create(
        <PaperProvider>
            <JourneyProgressCard 
                incompleteJourney={{
                    name: 'test',
                    quests: [],
                    media: '',
                    description: 'description',
                }}
                completeQuestsNum={0}
                totalTimeSpent={0}
                totalTime={0}
                dropJourney={mockDropJourney}
                startNextQuest={mockStartNextQuest}
            />
        </PaperProvider>
    ).toJSON();
    expect(tree).toMatchSnapshot();
  });

  it('renders progress data correctly', () => {
    const component = render(
        <PaperProvider>
            <JourneyProgressCard 
                incompleteJourney={{
                    name: 'test',
                    quests: [{}, {}, {}, {}],
                    media: '',
                    description: 'description',
                }}
                completeQuestsNum={2}
                totalTimeSpent={10}
                totalTime={80}
                dropJourney={mockDropJourney}
                startNextQuest={mockStartNextQuest}
            />
        </PaperProvider>
    );
    const progressBar = component.getByTestId("progress-bar")
    expect(progressBar.props.style.width).toBe("50%");
    expect(component.getByText("10m spent")).toBeDefined()
    expect(component.getByText("1h 10m remaining")).toBeDefined()
    expect(component.getByText("2 of 4")).toBeDefined()
    expect(component.getByRole('progressbar', {name: 'Quest progress for test'}))
      .toHaveAccessibilityValue({min: 0, max: 4, now: 2, text: '2 of 4 quests completed'});
  });

  it('renders modal, checks if hidden initially', () => {
    const component = render(
        <PaperProvider>
            <JourneyProgressCard 
                incompleteJourney={{
                    name: 'test',
                    quests: [{}, {}, {}, {}],
                    media: '',
                    description: 'description',
                }}
                completeQuestsNum={2}
                totalTimeSpent={10}
                totalTime={20}
                dropJourney={mockDropJourney}
                startNextQuest={mockStartNextQuest}
            />
        </PaperProvider>
        );
        const modal = component.queryByTestId("modal-pop-up")
        expect(modal).toBeNull();
    });
    
    it('renders modal, is visible', async () => {
        const component = render(
            <PaperProvider>
                <JourneyProgressCard 
                    incompleteJourney={{
                        name: 'test',
                        quests: [{}, {}, {}, {}],
                        media: '',
                        description: 'description',
                    }}
                    completeQuestsNum={2}
                    totalTimeSpent={10}
                    totalTime={20}
                    dropJourney={mockDropJourney}
                    startNextQuest={mockStartNextQuest}
                />
            </PaperProvider>
        );

        await act(async () => {
            fireEvent.press(component.getByTestId("expand-details"))
            await waitFor(() => {
                expect(component.getByTestId("details-modal")).toBeDefined()
            });
        });  
        fireEvent.press(component.getByRole('button', {name: 'Close quest progress details'}));
        await waitFor(() => expect(component.queryByTestId('modal-pop-up')).toBeNull());
    });
});
