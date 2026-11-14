import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import ExpandableText from '../components/ExpandableText';

const layout = (n) => ({nativeEvent: {lines: Array.from({length: n}, () => ({text: 'line'}))}});

describe('<ExpandableText /> (journey description)', () => {
    it('shows no toggle when the text fits in the line limit', () => {
        const view = render(<ExpandableText maxLines={5}>Short description</ExpandableText>);
        fireEvent(view.getByTestId('expandable-text-measure', {includeHiddenElements: true}), 'textLayout', layout(3));
        expect(view.queryByTestId('expandable-text-toggle')).toBeNull();
        expect(view.getByTestId('expandable-text').props.numberOfLines).toBe(5);
    });

    it('clamps long text and toggles between Read more and Show less', () => {
        const view = render(<ExpandableText maxLines={5}>A very long description</ExpandableText>);
        fireEvent(view.getByTestId('expandable-text-measure', {includeHiddenElements: true}), 'textLayout', layout(9));

        expect(view.getByText('Read more')).toBeTruthy();
        expect(view.getByTestId('expandable-text').props.numberOfLines).toBe(5);

        fireEvent.press(view.getByTestId('expandable-text-toggle'));
        expect(view.getByText('Show less')).toBeTruthy();
        expect(view.getByTestId('expandable-text').props.numberOfLines).toBeUndefined();

        fireEvent.press(view.getByTestId('expandable-text-toggle'));
        expect(view.getByText('Read more')).toBeTruthy();
        expect(view.getByTestId('expandable-text').props.numberOfLines).toBe(5);
    });
});
