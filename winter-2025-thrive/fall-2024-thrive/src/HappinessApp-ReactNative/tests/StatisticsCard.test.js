import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import StatisticsCard from '../components/StatisticsCard';
import { Provider as PaperProvider } from 'react-native-paper';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true), 
}));


describe('<JourneyProgressCard />', () => {

  it('renders correctly', () => {
    const tree = TestRenderer.create(
        <PaperProvider>
            <StatisticsCard 
                attribute={"test attribute"}
                action={"status"}
                tail={" x "}
                description={"test desc"}
                list={[]}
                category={"quest"}
            />
        </PaperProvider>
    ).toJSON();
    expect(tree).toMatchSnapshot();
  });

  it('renders statistics data correctly', () => {
    const component = render(
        <PaperProvider>
            <StatisticsCard  
                attribute={"Longest Streak"}
                action={""}
                tail={" day(s) in a row!🚀"}
                description={"Your longest streak is this many days!"}
                list={[{name: "", count: 10}]}
                category={"rating"}
            />
        </PaperProvider>
    );
    expect(component.getByText("Longest Streak")).toBeDefined()
    expect(component.getByText("You have : 10 day(s) in a row!🚀")).toBeDefined()
    expect(component.getByText("Details")).toBeDefined()
  });

  it('renders statistics data correctly when count is zero', () => {
    const component = render(
        <PaperProvider>
            <StatisticsCard  
                attribute={"Longest Streak"}
                action={""}
                tail={" day(s) in a row!🚀"}
                description={"Your longest streak is this many days!"}
                list={[""]}
                category={"rating"}
            />
        </PaperProvider>
    );
    expect(component.getByText("Longest Streak")).toBeDefined()
    expect(component.getByText("Complete more quests to see your statistics")).toBeDefined()
    expect(component.getByText("Details")).toBeDefined()
  });

  it('renders modal, checks if hidden initially', () => {
    const component = render(
        <PaperProvider>
            <StatisticsCard  
                attribute={"Longest Streak"}
                action={""}
                tail={" day(s) in a row!🚀"}
                description={"Your longest streak is this many days!"}
                list={[""]}
                category={"rating"}
            />
        </PaperProvider>
    );
        const modal = component.queryByTestId("stats-modal")
        expect(modal).toBeNull();
    });
    
  it('renders modal, is visible', async () => {
    const component = render(
        <PaperProvider>
            <StatisticsCard  
                attribute={"Longest Streak"}
                action={""}
                tail={" day(s) in a row!🚀"}
                description={"Your longest streak is this many days!"}
                list={[""]}
                category={"rating"}
            />
        </PaperProvider>
    );

    await act(async () => {
        fireEvent.press(component.getByTestId("stats-expand-details"))
        await waitFor(() => {
            expect(component.getByTestId("stats-modal")).toBeDefined()
        });
    });  
  });

  it('renders modal data correctly', async () => {
    const component = render(
        <PaperProvider>
            <StatisticsCard  
                attribute={"Longest Streak"}
                action={""}
                tail={" day(s) in a row!🚀"}
                description={"Your longest streak is this many days!"}
                list={[{name: "", count: 10}]}
                category={"rating"}
            />
        </PaperProvider>
    );
    await act(async () => {
        fireEvent.press(component.getByTestId("stats-expand-details"))
        await waitFor (() => {
            expect(component.getByTestId("stats-modal")).toBeDefined()
        });
        expect(await component.getByText("Your longest streak is this many days!")).toBeDefined()
    });  
  });

});