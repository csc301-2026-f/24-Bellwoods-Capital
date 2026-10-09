import React from "react";
import TestRenderer from 'react-test-renderer';
import { Provider as PaperProvider } from 'react-native-paper';
import { render, fireEvent, screen } from "@testing-library/react-native";
import QuestExplanation from "../components/QuestExplanation";

const quest = {
    explanation: "Some test descriptions."
}

const buttonText = "Why do this quest?";

jest.mock('expo-font', () => ({
  useFonts: () => [true],  // Mock fonts as loaded
  isLoaded: jest.fn(() => true), 
}));

describe("QuestExplanation", () => {
    it('renders correctly', () => {
    const tree = TestRenderer.create(
        <PaperProvider>
            <QuestExplanation 
                quest={quest}
            />
        </PaperProvider>
    ).toJSON();
    expect(tree).toMatchSnapshot();
  });

    it("the component should be collapsed when initialized", () => {
        render(<QuestExplanation quest={quest}/>);
        expect(screen.queryByText(quest.explanation)).toBeNull();
    });

    it("the component should show full text after expansion", () => {
        const { getByText } = render(<QuestExplanation quest={quest}/>);

        fireEvent.press(getByText(buttonText));
        expect()
        expect(getByText(quest.explanation)).toBeTruthy();
    });

    it("the component can be collapsed again after expansion", () => {
        const { getByText } = render(<QuestExplanation quest={quest}/>);
        fireEvent.press(getByText(buttonText));
        fireEvent.press(getByText(buttonText));
        expect(screen.queryByText(quest.explanation)).toBeNull();
    });
});