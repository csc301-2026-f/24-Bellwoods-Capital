import React from "react";
import {StyleSheet} from "react-native";
import {fireEvent, render} from "@testing-library/react-native";
import QuestFormScreen from "../screens/you/QuestFormScreen";
import {Field, scrollThumb} from "../ui";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-image-picker", () => ({launchImageLibraryAsync: jest.fn(), MediaTypeOptions: {All: "All"}}));
jest.useRealTimers();

// The box around the TextInput holds the height styles.
const boxStyle = (input) => {
    for (let node = input.parent; node; node = node.parent) {
        const style = StyleSheet.flatten(node.props.style);
        if (style && style.borderColor) return style;
    }
    throw new Error("no input box found");
};

describe("multi-line boxes on the quest form (#3)", () => {
    it("keeps both boxes a fixed height (200) with scrolling inside", () => {
        const {getByPlaceholderText} = renderScreen(QuestFormScreen, {network: {newQuest: jest.fn()}});
        for (const placeholder of ["How does this quest help?", "How to complete this quest"]) {
            const input = getByPlaceholderText(placeholder);
            expect(input.props.scrollEnabled).toBe(true);
            expect(boxStyle(input).height).toBe(200);
            expect(boxStyle(input).minHeight).toBeUndefined();
        }
    });

    it("leaves other multi-line Fields growing as before", () => {
        const {getByPlaceholderText} = render(<Field multiline placeholder="Bio" value="" onChangeText={() => {}}/>);
        const input = getByPlaceholderText("Bio");
        expect(input.props.scrollEnabled).toBeUndefined();
        expect(boxStyle(input).minHeight).toBe(150);
        expect(boxStyle(input).height).toBeUndefined();
    });

    it("shows a scroll bar only once the text is taller than the box, and moves it as you scroll", () => {
        const view = render(<Field multiline fixedHeight={150} placeholder="Notes" value="" onChangeText={() => {}}/>);
        const input = view.getByPlaceholderText("Notes");
        fireEvent(input, "layout", {nativeEvent: {layout: {height: 120}}});
        fireEvent(input, "contentSizeChange", {nativeEvent: {contentSize: {height: 100}}});
        expect(view.queryByTestId("field-scroll-thumb")).toBeNull();

        fireEvent(input, "contentSizeChange", {nativeEvent: {contentSize: {height: 480}}});
        const thumbStyle = () => StyleSheet.flatten(view.getByTestId("field-scroll-thumb").props.style);
        expect(thumbStyle().height).toBe(30);   // 120 * 120 / 480
        expect(thumbStyle().top).toBe(14);      // at the top (14 = box padding)

        fireEvent.scroll(input, {nativeEvent: {contentOffset: {y: 360}}});
        expect(thumbStyle().top).toBe(14 + 90); // scrolled to the bottom: 120 - 30
    });
});

describe("scrollThumb", () => {
    it("returns null when the text fits", () => {
        expect(scrollThumb(120, 120, 0)).toBeNull();
        expect(scrollThumb(0, 300, 0)).toBeNull();
    });
    it("never makes the thumb smaller than the minimum", () => {
        expect(scrollThumb(100, 10000, 0).height).toBe(24);
    });
    it("clamps the position to the track", () => {
        expect(scrollThumb(100, 400, -50).top).toBe(0);
        expect(scrollThumb(100, 400, 9999).top).toBe(75);
    });
});
