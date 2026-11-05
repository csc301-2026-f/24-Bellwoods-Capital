import React from 'react';
import {FlatList, StyleSheet} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {act, fireEvent, render, screen, within} from '@testing-library/react-native';
import {NetworkContext} from '../contexts/Networking';
import {ThemeContext} from '../contexts/ThemeContext';
import {neutralLightTheme} from '../themes/themes';
import FriendsLeaderboard from '../screens/FriendsLeaderboard';
import GlobalLeaderboard from '../screens/GlobalLeaderboard';
import {
    computeRankChange,
    easeInOutSine,
    formatPlacesUp,
    ordinalSuffix,
    siftDurationMs,
    siftStep,
    siftTotalMs,
    siftWindow,
    slotsToTravel,
    smoothRange,
} from '../components/animations/rankChange';
import {monthTag, readSeenRank, saveSeenRank, seenRankKey} from '../components/animations/seenRank';

// Whether the leaderboard tab is focused. Screens start focused; setFocused
// switches tabs away and back.
let mockFocused = true;
const mockFocusListeners = new Set();
jest.mock('@react-navigation/native', () => ({
    useNavigation: () => ({navigate: jest.fn()}),
    useFocusEffect: (effect) => {
        const React = require('react');
        const [focused, setFocused] = React.useState(mockFocused);
        React.useEffect(() => {
            mockFocusListeners.add(setFocused);
            return () => mockFocusListeners.delete(setFocused);
        }, []);
        React.useEffect(() => (focused ? effect() : undefined), [effect, focused]);
    },
}));

const setFocused = async (focused) => {
    mockFocused = focused;
    await act(async () => {
        mockFocusListeners.forEach((listener) => listener(focused));
    });
};

// The phone's Reduce Motion setting, switched per test.
let mockReduceMotion = false;
jest.mock('../components/animations/reduceMotion', () => ({
    isReduceMotionOn: () => mockReduceMotion,
    useReduceMotion: () => mockReduceMotion,
}));

beforeEach(async () => {
    mockReduceMotion = false;
    mockFocused = true;
    await AsyncStorage.clear();
});

describe('rank change helpers', () => {
    it('reports ranks gained when the user moves up', () => {
        expect(computeRankChange(['a', 'b', 'me', 'c'], ['me', 'a', 'b', 'c'], 'me'))
            .toEqual({oldIndex: 2, newIndex: 0, ranksGained: 2});
    });

    it('returns null when the user stays, drops, or is missing', () => {
        expect(computeRankChange(['a', 'me'], ['a', 'me'], 'me')).toBeNull();
        expect(computeRankChange(['me', 'a'], ['a', 'me'], 'me')).toBeNull();
        expect(computeRankChange(['a'], ['me', 'a'], 'me')).toBeNull();
        expect(computeRankChange(['a', 'me'], ['a', 'me'], '')).toBeNull();
    });

    it('holds the user at their old spot and the passed rows one spot higher', () => {
        const rankUp = {oldIndex: 4, newIndex: 1};
        expect(slotsToTravel(rankUp, 1, true)).toBe(3); // user starts 3 rows lower
        expect(slotsToTravel(rankUp, 0, false)).toBe(0); // above: untouched
        expect(slotsToTravel(rankUp, 2, false)).toBe(-1); // passed rows
        expect(slotsToTravel(rankUp, 4, false)).toBe(-1);
        expect(slotsToTravel(rankUp, 5, false)).toBe(0); // below: untouched
        expect(slotsToTravel(null, 2, false)).toBe(0);
        // No cap: the row climbs past everyone it passed.
        expect(slotsToTravel({oldIndex: 40, newIndex: 2}, 2, true)).toBe(38);
    });

    it('passes the nearest row first, then works upward', () => {
        // 5th → 2nd: passes the row now 5th first, then 4th, then 3rd.
        const rankUp = {oldIndex: 4, newIndex: 1};
        expect(siftStep(rankUp, 4)).toBe(1);
        expect(siftStep(rankUp, 3)).toBe(2);
        expect(siftStep(rankUp, 2)).toBe(3);
        expect(siftStep(rankUp, 1)).toBe(0); // the user's own row
        expect(siftStep(rankUp, 5)).toBe(0); // below, not passed
    });

    it('drops each passed row while the user row is going past it', () => {
        // 5th → 2nd over one continuous climb: the nearest row moves in the
        // first third, the next in the middle third, the top one in the last.
        const rankUp = {oldIndex: 4, newIndex: 1};
        expect(siftWindow(rankUp, 4)).toEqual([0, 1 / 3]);
        expect(siftWindow(rankUp, 3)).toEqual([1 / 3, 2 / 3]);
        expect(siftWindow(rankUp, 2)).toEqual([2 / 3, 1]);
        expect(siftWindow(rankUp, 1)).toBeNull();
        expect(siftWindow(rankUp, 5)).toBeNull();
    });

    it('overlaps neighbouring rows when asked, within the climb', () => {
        const rankUp = {oldIndex: 4, newIndex: 1};
        const [start, end] = siftWindow(rankUp, 3, 0.5);
        expect(start).toBeCloseTo(0.5 / 3);
        expect(end).toBeCloseTo(2.5 / 3);
        expect(siftWindow(rankUp, 4, 0.5)[0]).toBe(0); // clamped to the climb
        expect(siftWindow(rankUp, 2, 0.5)[1]).toBe(1);
    });

    it('samples a smooth curve for native interpolations', () => {
        const {inputRange, outputRange} = smoothRange(0.2, 0.6, -50, 0, easeInOutSine, 4);
        expect(inputRange.map((x) => +x.toFixed(2))).toEqual([0.2, 0.3, 0.4, 0.5, 0.6]);
        expect(outputRange[0]).toBe(-50);
        expect(outputRange[2]).toBeCloseTo(-25);
        expect(outputRange[4]).toBeCloseTo(0);
        // Slow at the ends, fast in the middle.
        expect(outputRange[1] - outputRange[0]).toBeLessThan(outputRange[2] - outputRange[1]);
    });

    it('takes longer for bigger climbs, within limits', () => {
        expect(siftDurationMs(1)).toBe(1250);
        expect(siftDurationMs(3)).toBe(1750);
        expect(siftDurationMs(40)).toBe(3000);
        expect(siftTotalMs(3)).toBeGreaterThan(siftDurationMs(3));
    });

    it('writes ordinals', () => {
        expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101, 111].map((n) => `${n}${ordinalSuffix(n)}`))
            .toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th']);
    });

    it('formats places moved', () => {
        expect(formatPlacesUp(1)).toBe('You went up 1 place');
        expect(formatPlacesUp(3)).toBe('You went up 3 places');
    });
});

describe('seen rank storage', () => {
    it('tags ranks with the month', () => {
        expect(monthTag(new Date(2026, 9, 31))).toBe('2026-10');
        expect(monthTag(new Date(2027, 0, 1))).toBe('2027-01');
    });

    it('needs a board, user and period for a key', () => {
        expect(seenRankKey('friends', 'me', 'current')).toBe('thrive.seenRank.friends.me.current');
        expect(seenRankKey(undefined, 'me', 'current')).toBeNull();
        expect(seenRankKey('friends', '', 'current')).toBeNull();
    });

    it('only returns a rank seen this month', async () => {
        const key = seenRankKey('friends', 'me', 'current');
        await saveSeenRank(key, 4, '2026-10');
        expect(await readSeenRank(key, '2026-10')).toBe(4);
        expect(await readSeenRank(key, '2026-11')).toBeNull();
        expect(await readSeenRank(seenRankKey('global', 'me', 'current'), '2026-10')).toBeNull();
    });
});

const renderWithContexts = (ui, netContext) => render(
    <ThemeContext.Provider value={{currentTheme: neutralLightTheme}}>
        <NetworkContext.Provider value={netContext}>{ui}</NetworkContext.Provider>
    </ThemeContext.Provider>
);

// Let the screen's async fetch resolve.
const flush = async () => {
    for (let i = 0; i < 4; i += 1) {
        await act(async () => {});
    }
};

const pullToRefresh = async () => {
    const list = screen.UNSAFE_getByType(FlatList);
    await act(async () => {
        await list.props.refreshControl.props.onRefresh();
    });
};

const advance = (ms) => act(() => {
    jest.advanceTimersByTime(ms);
});

// Long enough for the ring to close (the rank lands on its new value then).
const RING_CLOSES_MS = 1800;

// Wait for the wave and the rank to settle, tap Continue, let it dissolve.
const continuePastCelebration = () => {
    advance(4500);
    fireEvent.press(screen.getByText('Continue'));
    advance(500);
};

const friend = (id, username, xp) => ({
    id, username, firstname: username.toUpperCase(), lastname: 'Friend', monthly_xp: xp,
});

describe('<FriendsLeaderboard /> rank-up', () => {
    let myXp;
    let netContext;

    beforeEach(() => {
        myXp = 10;
        netContext = {
            username: 'me',
            // Deliberately never updated, like the real context value captured
            // by the screen's closure. The screen must use getUserMeta's result.
            userInfo: {firstname: 'Me', lastname: 'User', monthlyXP: 0, lastMonthXP: 0},
            getUserMeta: jest.fn(async () => ({monthly_xp: myXp, last_month_xp: 0})),
            fetchBuddy: jest.fn(async () => [
                friend(1, 'alex', 50),
                friend(2, 'blair', 30),
                friend(3, 'casey', 20),
            ]),
        };
    });

    it('does not animate on the first load', async () => {
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush();
        expect(screen.getByText('@me')).toBeTruthy();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('celebrates full screen, then climbs the list after Continue', async () => {
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush(); // me is 4th with 10 XP

        myXp = 40; // now 2nd, ahead of blair and casey
        await pullToRefresh();

        // 1. Full-screen celebration: photo in a ring, green fill, new rank, one line.
        expect(screen.getByTestId('rank-up-celebration')).toBeTruthy();
        expect(screen.getByTestId('rank-up-avatar')).toBeTruthy();
        // "Me User" has no photo, so the portrait shows initials.
        expect(within(screen.getByTestId('rank-up-avatar')).getByText('MU')).toBeTruthy();
        expect(screen.getByTestId('rank-up-wave', {includeHiddenElements: true})).toBeTruthy();
        expect(screen.getByText('You went up 2 places · Friends')).toBeTruthy();
        // The rank starts at the old one and lands on the new one as the ring closes.
        expect(screen.getByText('4th')).toBeTruthy();
        advance(RING_CLOSES_MS);
        expect(screen.getByText('2nd')).toBeTruthy();
        expect(screen.queryByText('4th')).toBeNull();
        // The row waits behind it, held at its old spot.
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();

        // 2. Continue closes it; the row climbs with a solid backing and no badge.
        continuePastCelebration();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();
        expect(screen.getAllByTestId('rank-up-backdrop')).toHaveLength(1);
        expect(screen.queryByText(/Ranks?!/)).toBeNull();

        // 3. Once it has settled, every row is back to normal.
        advance(siftTotalMs(2) + 100);
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
        expect(screen.queryByTestId('rank-up-backdrop')).toBeNull();
    });

    it('shows everything at once and lets Continue skip ahead', async () => {
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush();
        myXp = 40;
        await pullToRefresh();

        // Rank, caption and button are there from the start, before the green.
        expect(screen.getByText('4th')).toBeTruthy();
        expect(screen.getByText('You went up 2 places · Friends')).toBeTruthy();
        fireEvent.press(screen.getByText('Continue'));
        // The row starts climbing while the celebration is still dissolving.
        advance(200);
        expect(screen.getByTestId('rank-up-celebration')).toBeTruthy();
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();
        advance(300);
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();
    });

    it('celebrates a climb earned while away from the leaderboard', async () => {
        const first = renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush(); // seen at 4th
        first.unmount();

        myXp = 40; // earned elsewhere in the app
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush();
        expect(screen.getByTestId('rank-up-celebration')).toBeTruthy();
        expect(screen.getByText('You went up 2 places · Friends')).toBeTruthy();
        expect(screen.getByText('4th')).toBeTruthy();

        // Seen now, so opening it again does not celebrate twice.
        continuePastCelebration();
        advance(siftTotalMs(2) + 100);
        screen.unmount();
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('ignores a rank seen in an earlier month', async () => {
        await saveSeenRank(seenRankKey('friends', 'me', 'current'), 3, '2000-01');
        myXp = 40;
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush();
        expect(screen.getByText('@me')).toBeTruthy(); // loaded, 2nd
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('with Reduce Motion on, shows the new rank at once and skips the climb', async () => {
        mockReduceMotion = true;
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush(); // 4th
        myXp = 40;
        await pullToRefresh();

        // The finished state from the start: no counting from 4th.
        expect(screen.getByTestId('rank-up-celebration')).toBeTruthy();
        expect(screen.getByText('2nd')).toBeTruthy();
        expect(screen.queryByText('4th')).toBeNull();
        expect(screen.getByText('You went up 2 places · Friends')).toBeTruthy();
        // The green fades in at full size instead of spreading out.
        const wave = screen.getByTestId('rank-up-wave', {includeHiddenElements: true});
        expect(StyleSheet.flatten(wave.props.style).transform).toBeUndefined();

        // Continue: the rows are already in place, with nothing gliding.
        fireEvent.press(screen.getByText('Continue'));
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
        advance(500);
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
    });

    it('starts fresh in a new month, even if the board stayed open', async () => {
        jest.setSystemTime(new Date(2026, 9, 31, 23, 50));
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush(); // 4th in October

        jest.setSystemTime(new Date(2026, 10, 1, 0, 10));
        myXp = 40; // 2nd, but only because November started over
        await pullToRefresh();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();

        // November's first ranking is the new baseline: a real climb still counts.
        myXp = 60;
        await pullToRefresh();
        expect(screen.getByText('You went up 1 place · Friends')).toBeTruthy();
    });

    it('does not celebrate over another tab when a fetch finishes late', async () => {
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush(); // 4th

        // A refresh starts, then the user switches tabs before it comes back.
        let respond;
        netContext.fetchBuddy.mockImplementationOnce(() => new Promise((resolve) => {
            respond = resolve;
        }));
        myXp = 40;
        const list = screen.UNSAFE_getByType(FlatList);
        let refreshing;
        await act(async () => {
            refreshing = list.props.refreshControl.props.onRefresh();
        });
        await setFocused(false);
        await act(async () => {
            respond([friend(1, 'alex', 50), friend(2, 'blair', 30), friend(3, 'casey', 20)]);
            await refreshing;
        });
        await flush();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();

        // The climb wasn't used up: coming back to the board celebrates it.
        await setFocused(true);
        await flush();
        expect(screen.getByText('You went up 2 places · Friends')).toBeTruthy();
    });

    // Starts a pull-to-refresh whose friends list only arrives when `respond` is called.
    const startSlowRefresh = async () => {
        let respond;
        netContext.fetchBuddy.mockImplementationOnce(() => new Promise((resolve) => {
            respond = resolve;
        }));
        const list = screen.UNSAFE_getByType(FlatList);
        let refreshing;
        await act(async () => {
            refreshing = list.props.refreshControl.props.onRefresh();
        });
        return async (friends) => {
            await act(async () => {
                respond(friends);
                await refreshing;
            });
            await flush();
        };
    };

    it('ignores an old refresh that finishes after a newer load', async () => {
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush();

        // Refresh, leave, and come back before the refresh returns.
        const finishOldRefresh = await startSlowRefresh();
        await setFocused(false);
        netContext.fetchBuddy.mockImplementation(async () => [friend(1, 'alex', 50), friend(4, 'drew', 45)]);
        await setFocused(true);
        await flush();
        expect(screen.getByText('@drew')).toBeTruthy();

        // The old response (with blair, no drew) arrives last but changes nothing.
        await finishOldRefresh([friend(1, 'alex', 50), friend(2, 'blair', 30)]);
        expect(screen.getByText('@drew')).toBeTruthy();
        expect(screen.queryByText('@blair')).toBeNull();
    });

    it('does not show a this-month celebration after switching to last month', async () => {
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush(); // 4th this month

        myXp = 40; // a climb this month...
        const finishRefresh = await startSlowRefresh();
        // ...but the user switches to last month before it comes back.
        await act(async () => {
            fireEvent.press(screen.getByText('This Month'));
        });
        await flush();
        expect(screen.getByText('Last Month')).toBeTruthy();

        await finishRefresh([friend(1, 'alex', 50), friend(2, 'blair', 30), friend(3, 'casey', 20)]);
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('does not animate when the user drops', async () => {
        myXp = 40;
        renderWithContexts(<FriendsLeaderboard/>, netContext);
        await flush();

        myXp = 0;
        await pullToRefresh();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
    });
});

describe('<GlobalLeaderboard /> rank-up', () => {
    it('celebrates a one-place climb', async () => {
        let myXp = 5;
        const netContext = {
            username: 'me',
            fetchAllUsers: jest.fn(async () => [
                friend(1, 'alex', 50),
                friend(2, 'blair', 10),
                {id: 9, username: 'me', firstname: 'Me', lastname: 'User', monthly_xp: myXp},
            ]),
        };
        renderWithContexts(<GlobalLeaderboard/>, netContext);
        await flush();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();

        myXp = 25;
        await pullToRefresh();
        expect(screen.getByText('3rd')).toBeTruthy();
        expect(screen.getByText('You went up 1 place · Global')).toBeTruthy();
        advance(RING_CLOSES_MS);
        expect(screen.getByText('2nd')).toBeTruthy();

        continuePastCelebration();
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();
        advance(siftTotalMs(1) + 100);
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
    });

    it('does not animate when nothing changed', async () => {
        const netContext = {
            username: 'me',
            fetchAllUsers: jest.fn(async () => [
                friend(1, 'alex', 50),
                {id: 9, username: 'me', firstname: 'Me', lastname: 'User', monthly_xp: 5},
            ]),
        };
        renderWithContexts(<GlobalLeaderboard/>, netContext);
        await flush();
        await pullToRefresh();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });
});
