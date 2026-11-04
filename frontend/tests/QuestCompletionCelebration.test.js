import React from "react";
import {AccessibilityInfo, Animated, StyleSheet} from "react-native";
import {act, fireEvent, render} from "@testing-library/react-native";
import QuestCompletionCelebration from "../components/QuestCompletionCelebration";
import ThumbsUpIcon from "../components/ThumbsUpIcon";

describe("quest completion celebration", () => {
    let animation;
    let onAnimationEnd;
    let onMotionChange;
    let removeListener;

    beforeEach(() => {
        jest.useFakeTimers();
        removeListener = jest.fn();
        jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
        jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation((event, listener) => {
            onMotionChange = listener;
            return {remove: removeListener};
        });
        animation = {
            start: jest.fn(callback => { onAnimationEnd = callback; }),
            stop: jest.fn(),
        };
        jest.spyOn(Animated, "timing").mockReturnValue(animation);
    });

    afterEach(() => {
        jest.clearAllTimers();
        jest.restoreAllMocks();
        // The shared cleanup hook uses a real timer to flush React's pending work.
        jest.useRealTimers();
    });

    async function renderCelebration() {
        const result = render(<QuestCompletionCelebration />);
        fireEvent(result.getByTestId("quest-completion-celebration"), "layout", {
            nativeEvent: {layout: {width: 390, height: 844}},
        });
        await act(async () => {});
        return result;
    }

    it("shows confetti and a thumbs-up without intercepting touches, then removes the overlay", async () => {
        const view = await renderCelebration();

        expect(view.getByTestId("quest-completion-celebration").props.pointerEvents).toBe("none");
        expect(view.getByTestId("quest-completion-confetti", {includeHiddenElements: true})).toBeTruthy();
        expect(view.getByLabelText("Quest complete. Great job!")).toBeTruthy();
        expect(view.getByTestId("thumbs-up-icon")).toBeTruthy();
        expect(Animated.timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({useNativeDriver: true}));

        act(() => onAnimationEnd({finished: true}));
        expect(view.queryByTestId("quest-completion-celebration")).toBeNull();
    });

    it("shows a temporary static thumbs-up for reduced motion", async () => {
        AccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(true);
        const view = await renderCelebration();

        expect(view.getByTestId("thumbs-up-icon")).toBeTruthy();
        expect(view.queryByTestId("quest-completion-confetti", {includeHiddenElements: true})).toBeNull();
        expect(Animated.timing).not.toHaveBeenCalled();

        act(() => jest.advanceTimersByTime(3200));
        expect(view.queryByTestId("quest-completion-celebration")).toBeNull();
    });

    it("stops moving immediately when reduced motion is enabled", async () => {
        const view = await renderCelebration();
        act(() => onMotionChange(true));

        expect(animation.stop).toHaveBeenCalled();
        expect(view.queryByTestId("quest-completion-confetti", {includeHiddenElements: true})).toBeNull();
        expect(view.getByTestId("thumbs-up-icon")).toBeTruthy();
    });

    it("does not restart on parent renders and stops animation on unmount", async () => {
        const view = await renderCelebration();
        view.rerender(<QuestCompletionCelebration />);
        expect(animation.start).toHaveBeenCalledTimes(1);

        view.unmount();
        expect(animation.stop).toHaveBeenCalledTimes(1);
        expect(removeListener).toHaveBeenCalledTimes(1);
    });

    it("resizes the badge and SVG for phones, tablets, and narrow windows without restarting", async () => {
        const view = await renderCelebration();

        function resize(width, height) {
            fireEvent(view.getByTestId("quest-completion-celebration"), "layout", {
                nativeEvent: {layout: {width, height}},
            });
            const badge = StyleSheet.flatten(view.getByLabelText("Quest complete. Great job!").props.style);
            const iconSize = view.UNSAFE_getByType(ThumbsUpIcon).props.size;

            expect(badge.width).toBe(badge.height);
            expect(badge.borderRadius).toBe(badge.width / 2);
            expect(iconSize).toBeGreaterThan(0);
            expect(iconSize).toBeLessThan(badge.width);
            // Include the animation's peak scale when checking that the badge fits.
            expect(badge.width * 1.15).toBeLessThan(Math.min(width, height));
            return {badgeSize: badge.width, iconSize};
        }

        const smallPhone = resize(320, 568);
        const largePhone = resize(430, 932);
        const tablet = resize(768, 1024);
        const landscapeTablet = resize(1024, 768);
        const landscapePhone = resize(844, 300);
        const narrowWindow = resize(140, 300);

        expect(largePhone.badgeSize).toBeGreaterThan(smallPhone.badgeSize);
        expect(largePhone.iconSize).toBeGreaterThan(smallPhone.iconSize);
        expect(tablet.badgeSize).toBeGreaterThan(largePhone.badgeSize);
        expect(tablet.iconSize).toBeGreaterThan(largePhone.iconSize);
        expect(landscapeTablet).toEqual(tablet);
        expect(landscapePhone.badgeSize).toBeLessThan(smallPhone.badgeSize);
        expect(narrowWindow.iconSize).toBeLessThan(landscapePhone.iconSize);
        expect(animation.start).toHaveBeenCalledTimes(1);
    });

    it("clears the static celebration timer on unmount", async () => {
        AccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(true);
        const view = await renderCelebration();
        const clearTimeoutSpy = jest.spyOn(global, "clearTimeout");

        view.unmount();
        expect(clearTimeoutSpy).toHaveBeenCalled();
        expect(removeListener).toHaveBeenCalledTimes(1);
    });
});
