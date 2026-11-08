import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {Animated, Easing, StyleSheet, View} from 'react-native';
import {
    SIFT_START_MS,
    computeRankChange,
    smoothRange,
    siftDurationMs,
    siftTotalMs,
    siftWindow,
    slotsToTravel,
} from './rankChange';
import {monthTag, readSeenRank, saveSeenRank, seenRankKey} from './seenRank';
import {isReduceMotionOn} from './reduceMotion';

export const RankUpContext = createContext(null);

// How far (in places) each passed row's move overlaps its neighbours'.
const SIFT_OVERLAP = 0.35;

/**
 * Leaderboard rank-up state for one leaderboard screen.
 *
 * Call (and await) `recordRanking(sortedUsers, period, {animate})` every time
 * the leaderboard is (re)built, with the full sorted list before it is cut
 * down to the visible rows. When `animate` is true and the user moved up, a
 * rank-up starts. "Moved up" compares against the last ranking on this screen
 * or, on a fresh load, the rank last seen on this phone this month (when
 * `board` is given), so climbs earned elsewhere in the app still count. A
 * ranking from an earlier month is never compared with, since XP resets.
 * Pass `isActive` (from `useFocusGuard().begin()`) so a ranking that arrives
 * after the user has left the board is ignored and counted on their return:
 *
 * 1. `rankUp.celebrating` is true: <RankUpCelebration> covers the screen. The
 *    list is already in its new order, but every row is held at its old spot.
 * 2. The user taps Continue (`finishCelebration`): the user's row glides up in
 *    one motion, and each row it passes drops down as it goes by.
 * 3. When it has settled, the rank-up is cleared.
 *
 * With the phone's Reduce Motion setting on, the rows skip the glide and
 * appear in their new order as soon as Continue is tapped.
 *
 * Every row is driven by one shared `siftProgress` value (0 → 1), so the
 * passed rows move exactly when the user's row passes them.
 *
 * `indexOffset`: how many of the top places are shown outside the FlatList
 * (the redesign's podium shows 1st to 3rd above it). Rows still pass their
 * full-board index to <RankUpRow>; scrolling subtracts the offset.
 *
 * Render the FlatList and <RankUpCelebration> inside
 * <RankUpProvider value={rankUpState}>, spread `rankUpState.listProps` onto
 * the FlatList, and wrap each row in <RankUpRow>.
 */
export function useRankUp(username, {visibleCount = Infinity, board, indexOffset = 0} = {}) {
    const [rankUp, setRankUp] = useState(null);
    const previous = useRef(null); // {period, month, usernames}
    const nextId = useRef(0);
    const rowHeight = useRef(0);
    const listRef = useRef(null);
    const retryTimer = useRef(null);
    const pendingScroll = useRef(null); // index to scroll to once the list is there
    const siftProgress = useRef(new Animated.Value(0)).current;

    const recordRanking = useCallback(async (sortedUsers, period, {animate = false, isActive = () => true} = {}) => {
        const users = sortedUsers || [];
        const usernames = users.map((user) => user?.username);
        // XP resets monthly, so a ranking only compares with one from the same month.
        const month = monthTag();

        const key = seenRankKey(board, username, period);
        const seenIndex = await readSeenRank(key, month);
        // The user left the board while this was loading: leave the last
        // ranking and the saved rank alone, so the climb is celebrated when
        // they come back instead of over another screen.
        if (!isActive()) return null;

        const before = previous.current;
        previous.current = {period, month, usernames};
        const newIndex = usernames.indexOf(username);
        if (newIndex !== -1) saveSeenRank(key, newIndex, month);
        if (!animate) return null;

        let change = null;
        if (before && before.period === period && before.month === month) {
            change = computeRankChange(before.usernames, usernames, username);
        } else if (seenIndex !== null && newIndex !== -1 && newIndex < seenIndex) {
            // First load: compare with the rank they last saw here.
            change = {oldIndex: seenIndex, newIndex, ranksGained: seenIndex - newIndex};
        }
        // No row to animate if the user is now outside the rows we show.
        if (!change || change.newIndex >= visibleCount) return null;

        // The user's own entry, for the photo or initials on the celebration.
        const me = users[change.newIndex];

        // Every row starts at its old spot.
        siftProgress.setValue(0);
        nextId.current += 1;
        setRankUp({
            ...change,
            username,
            id: nextId.current,
            celebrating: true,
            me: {
                firstname: me?.firstname || '',
                lastname: me?.lastname || '',
                profilePicture: me?.profile_picture || null,
            },
        });
        return change;
    }, [username, visibleCount, board, siftProgress]);

    // Called when the user taps Continue on the celebration.
    const finishCelebration = useCallback((id) => {
        setRankUp((current) => (
            current && current.id === id ? {...current, celebrating: false} : current
        ));
    }, []);

    // Only clears the rank-up that finished, never a newer one.
    const clearRankUp = useCallback((id) => {
        setRankUp((current) => (current && (id === undefined || current.id === id) ? null : current));
    }, []);

    // After Continue: glide every row to its new spot, then clear.
    useEffect(() => {
        if (!rankUp || rankUp.celebrating) return undefined;
        const {id, ranksGained} = rankUp;
        if (isReduceMotionOn()) {
            // Reduce Motion: no gliding rows. Everything is already in its new
            // order, so drop the offsets and finish.
            siftProgress.setValue(1);
            clearRankUp(id);
            return undefined;
        }
        const climb = Animated.sequence([
            Animated.delay(SIFT_START_MS),
            Animated.timing(siftProgress, {
                toValue: 1,
                duration: siftDurationMs(ranksGained),
                // Eases off the mark under the dissolving green, then glides
                // a long way into place.
                easing: Easing.bezier(0.45, 0, 0.2, 1),
                useNativeDriver: true,
            }),
        ]);
        climb.start();
        const timer = setTimeout(() => clearRankUp(id), siftTotalMs(ranksGained));
        return () => {
            climb.stop();
            clearTimeout(timer);
        };
    }, [rankUp?.id, rankUp?.celebrating]); // eslint-disable-line react-hooks/exhaustive-deps

    // Bring the user's new position into view (behind the celebration), so
    // they see their row climb into it once they tap Continue. On a first load
    // the list may not be on screen yet, so it waits for the list's content.
    const scrollToRank = useCallback(() => {
        const index = pendingScroll.current;
        if (index === null || !listRef.current) return;
        try {
            if (index < indexOffset) {
                // A place shown above the list (the podium): scroll to the top.
                listRef.current.scrollToOffset({offset: 0, animated: !isReduceMotionOn()});
            } else {
                listRef.current.scrollToIndex({
                    index: index - indexOffset, viewPosition: 0.3, animated: !isReduceMotionOn(),
                });
            }
            pendingScroll.current = null;
        } catch (error) {
            // Row not there yet; try again when the content changes.
        }
    }, [indexOffset]);

    useEffect(() => {
        pendingScroll.current = rankUp ? rankUp.newIndex : null;
        scrollToRank();
    }, [rankUp?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => () => clearTimeout(retryTimer.current), []);

    // FlatList only knows where rendered rows are. Jump close, then retry.
    const onScrollToIndexFailed = useCallback((info) => {
        pendingScroll.current = null;
        const animated = !isReduceMotionOn();
        listRef.current?.scrollToOffset({offset: info.averageItemLength * info.index, animated});
        clearTimeout(retryTimer.current);
        retryTimer.current = setTimeout(() => {
            try {
                listRef.current?.scrollToIndex({index: info.index, viewPosition: 0.3, animated});
            } catch (error) {
                // Give up quietly.
            }
        }, 100);
    }, []);

    const listProps = useMemo(() => ({
        ref: listRef,
        CellRendererComponent: RankUpCell,
        onScrollToIndexFailed,
        onContentSizeChange: scrollToRank,
    }), [onScrollToIndexFailed, scrollToRank]);

    return useMemo(
        () => ({rankUp, recordRanking, finishCelebration, clearRankUp, listProps, rowHeight, siftProgress}),
        [rankUp, recordRanking, finishCelebration, clearRankUp, listProps, siftProgress],
    );
}

/**
 * Tracks whether a leaderboard request is still wanted, so a late response
 * can't overwrite newer rankings or open a celebration over another screen.
 *
 * - `onFocus()`: call from useFocusEffect; returns the blur cleanup.
 * - `begin()`: call when a request starts; returns `isActive()`, which stays
 *   true only while the screen is still focused and no newer request (a
 *   refresh, a return to the board, a switch of month) has started since.
 */
export function useFocusGuard() {
    const state = useRef({focused: false, latest: 0});
    const onFocus = useCallback(() => {
        state.current = {focused: true, latest: state.current.latest + 1};
        return () => {
            state.current = {focused: false, latest: state.current.latest + 1};
        };
    }, []);
    const begin = useCallback(() => {
        state.current.latest += 1;
        const request = state.current.latest;
        return () => state.current.focused && state.current.latest === request;
    }, []);
    return useMemo(() => ({onFocus, begin}), [onFocus, begin]);
}

export function RankUpProvider({value, children}) {
    return <RankUpContext.Provider value={value}>{children}</RankUpContext.Provider>;
}

/**
 * FlatList cell that lifts the moving row above its neighbours, so it slides
 * over them instead of under them.
 */
export function RankUpCell({item, style, children, cellKey, index, ...rest}) {
    const state = useContext(RankUpContext);
    const lifted = !!state?.rankUp && item?.username === state.rankUp.username;
    return (
        <View style={[style, lifted && styles.liftedCell]} {...rest}>
            {children}
        </View>
    );
}

/**
 * Wraps one leaderboard row. After a rank-up, the list is already in its new
 * order, so each row is drawn at its old spot. When the celebration closes,
 * the user's row glides up in one motion, and each row it passes drops down
 * one place while the user's row is going by.
 *
 * `backdrop` ({color, radius, bottomGap}) puts a solid card behind the user's
 * row while it is moving. Leaderboard rows use see-through colours, so
 * without it the rows it passes show through it. `bottomGap` is the row's
 * bottom margin, so the backing covers the card and not the gap under it.
 */
export function RankUpRow({item, index, backdrop, children}) {
    const state = useContext(RankUpContext);
    const rankUp = state?.rankUp ?? null;
    const progress = state?.siftProgress;
    const isMover = !!rankUp && item?.username === rankUp.username;
    const slots = slotsToTravel(rankUp, index, isMover);

    const ownHeight = useRef(0);
    const onLayout = useCallback((event) => {
        const {height} = event.nativeEvent.layout;
        if (height > 0) {
            ownHeight.current = height;
            if (state?.rowHeight) state.rowHeight.current = height;
        }
    }, [state]);
    // Row pitch (height plus its bottom margin), measured on earlier renders.
    const height = ownHeight.current || state?.rowHeight?.current || 0;

    const motion = useMemo(() => {
        if (!rankUp || !progress || slots === 0 || height === 0) return null;
        if (isMover) {
            return {
                translateY: progress.interpolate({inputRange: [0, 1], outputRange: [slots * height, 0]}),
                // Lifts gently as it climbs and settles back as it arrives.
                scale: progress.interpolate(smoothRange(0, 1, 1, 1.03, (t) => Math.sin(Math.PI * t))),
            };
        }
        // Each passed row eases down as the user's row goes by, overlapping
        // its neighbours a little so they move as one cascade.
        const [start, end] = siftWindow(rankUp, index, SIFT_OVERLAP);
        return {
            translateY: progress.interpolate({
                ...smoothRange(start, end, -height, 0),
                extrapolate: 'clamp',
            }),
        };
        // The interpolations only change with a new rank-up or a new layout.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rankUp?.id, index, isMover, slots, height, progress]);

    const transform = motion
        ? [{translateY: motion.translateY}, ...(motion.scale ? [{scale: motion.scale}] : [])]
        : undefined;

    return (
        <Animated.View
            testID={isMover ? 'rank-up-moving-row' : undefined}
            onLayout={onLayout}
            style={transform ? {transform} : undefined}
        >
            {isMover && backdrop ? (
                <View
                    testID="rank-up-backdrop"
                    pointerEvents="none"
                    style={[
                        styles.backdrop,
                        {
                            backgroundColor: backdrop.color,
                            borderRadius: backdrop.radius ?? 0,
                            bottom: backdrop.bottomGap ?? 0,
                        },
                    ]}
                />
            ) : null}
            {children}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    liftedCell: {
        zIndex: 10,
    },
    backdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
    },
});
