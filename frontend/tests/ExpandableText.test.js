import {fireEvent, render} from "@testing-library/react-native";
import ExpandableText from "../components/ExpandableText";

const layout = (view, lines) => fireEvent(view.getByTestId("expandable-text-measure", {includeHiddenElements: true}), "textLayout",
    {nativeEvent: {lines: Array.from({length: lines}, () => ({}))}});

it("shows no toggle when the text fits", () => {
    const view = render(<ExpandableText maxLines={2}>Short</ExpandableText>);
    layout(view, 1);
    expect(view.queryByText("Read more")).toBeNull();
});

it("toggles long text with custom labels", () => {
    const view = render(<ExpandableText maxLines={2} moreLabel="Show more" lessLabel="Show fewer">Long text</ExpandableText>);
    layout(view, 4);
    fireEvent.press(view.getByText("Show more"));
    expect(view.getByText("Show fewer")).toBeTruthy();
    expect(view.getByTestId("expandable-text").props.numberOfLines).toBeUndefined();
});
