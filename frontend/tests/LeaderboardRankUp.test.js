import React from 'react';
import {FlatList, StyleSheet} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {act, fireEvent, render, screen, within} from '@testing-library/react-native';
import {NetworkContext} from '../contexts/Networking';
import {ThemeContext} from '../contexts/ThemeContext';
import {neutralLightTheme} from '../themes/themes';
import BuddiesScreen from '../screens/buddies/BuddiesScreen';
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
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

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

// The leaderboard lives in the Buddies tab (Chats | Leaderboard). Ranks 1-3 sit on a podium above
// the list, so a climb that stays below the podium glides a list row, and a climb onto the podium
// pops your podium spot instead.
const navigation = {navigate: jest.fn()};
const renderBoard = async (netContext, {scope = 'Everyone'} = {}) => {
    const utils = render(
        <ThemeContext.Provider value={{currentTheme: neutralLightTheme}}>
            <NetworkContext.Provider value={netContext}><BuddiesScreen navigation={navigation}/></NetworkContext.Provider>
        </ThemeContext.Provider>
    );
    await flush();
    await act(async () => {
        fireEvent.press(screen.getByRole('tab', {name: 'Leaderboard'}));
    });
    await flush();
    if (scope === 'Buddies') {
        await act(async () => {
            fireEvent.press(screen.getByRole('radio', {name: 'Buddies'}));
        });
        await flush();
    }
    return utils;
};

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
// Six buddies ahead of "me" at 10 XP, so I start 7th, below the podium.
const BUDDIES = [
    friend(1, 'alex', 90), friend(2, 'blair', 80), friend(3, 'casey', 70),
    friend(4, 'drew', 50), friend(5, 'eli', 30), friend(6, 'finn', 20),
];
const chatsContext = {
    getChats: jest.fn(async () => []),
    getAllChatMetadata: jest.fn(async () => ({})),
    fetchBuddyRequest: jest.fn(async () => []),
};
const row = (username) => screen.getByLabelText(new RegExp(`@${username},`));
const queryRow = (username) => screen.queryByLabelText(new RegExp(`@${username},`));

describe('Buddies leaderboard rank-up', () => {
    let myXp;
    let netContext;

    beforeEach(() => {
        myXp = 10;
        netContext = {
            ...chatsContext,
            username: 'me',
            // Deliberately never updated, like the real context value captured
            // by the screen's closure. The screen must use getUserMeta's result.
            userInfo: {firstname: 'Me', lastname: 'User', monthlyXP: 0, lastMonthXP: 0},
            getUserMeta: jest.fn(async () => ({monthly_xp: myXp, last_month_xp: 0})),
            fetchBuddy: jest.fn(async () => BUDDIES),
        };
    });

    it('does not animate on the first load', async () => {
        await renderBoard(netContext, {scope: 'Buddies'});
        expect(row('me')).toBeTruthy();
        expect(screen.getByLabelText('7. You, @me, 10 XP')).toBeTruthy();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('celebrates full screen, then climbs the list after Continue', async () => {
        await renderBoard(netContext, {scope: 'Buddies'}); // me is 7th with 10 XP

        myXp = 40; // now 5th, ahead of eli and finn
        await pullToRefresh();

        // 1. Full-screen celebration: photo in a ring, green fill, new rank, one line.
        expect(screen.getByTestId('rank-up-celebration')).toBeTruthy();
        // "Me User" has no photo, so the portrait shows initials.
        expect(within(screen.getByTestId('rank-up-avatar')).getByText('MU')).toBeTruthy();
        expect(screen.getByTestId('rank-up-wave', {includeHiddenElements: true})).toBeTruthy();
        expect(screen.getByText('You went up 2 places · Buddies')).toBeTruthy();
        // The rank starts at the old one and lands on the new one as the ring closes.
        expect(screen.getByText('7th')).toBeTruthy();
        advance(RING_CLOSES_MS);
        expect(screen.getByText('5th')).toBeTruthy();
        expect(screen.queryByText('7th')).toBeNull();
        // The row waits behind it, held at its old spot.
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();

        // 2. Continue closes it; the row climbs with a solid backing.
        continuePastCelebration();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();
        expect(screen.getAllByTestId('rank-up-backdrop')).toHaveLength(1);

        // 3. Once it has settled, every row is back to normal.
        advance(siftTotalMs(2) + 100);
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
        expect(screen.queryByTestId('rank-up-backdrop')).toBeNull();
        expect(screen.getByLabelText('5. You, @me, 40 XP')).toBeTruthy();
    });

    it('celebrates a climb onto the podium, with no list row to glide', async () => {
        await renderBoard(netContext, {scope: 'Buddies'});
        myXp = 85; // 2nd
        await pullToRefresh();
        expect(screen.getByText('You went up 5 places · Buddies')).toBeTruthy();
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();

        continuePastCelebration();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        expect(screen.getByLabelText('2. You, @me, 85 XP')).toBeTruthy();
        advance(siftTotalMs(5) + 100);
        expect(screen.getByLabelText('2. You, @me, 85 XP')).toBeTruthy();
    });

    it('shows everything at once and lets Continue skip ahead', async () => {
        await renderBoard(netContext, {scope: 'Buddies'});
        myXp = 40;
        await pullToRefresh();

        // Rank, caption and button are there from the start, before the green.
        expect(screen.getByText('7th')).toBeTruthy();
        expect(screen.getByText('You went up 2 places · Buddies')).toBeTruthy();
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
        const first = await renderBoard(netContext, {scope: 'Buddies'});
        first.unmount(); // seen at 7th

        myXp = 40; // earned elsewhere in the app
        await renderBoard(netContext, {scope: 'Buddies'});
        expect(screen.getByTestId('rank-up-celebration')).toBeTruthy();
        expect(screen.getByText('You went up 2 places · Buddies')).toBeTruthy();
        expect(screen.getByText('7th')).toBeTruthy();

        // Seen now, so opening it again does not celebrate twice.
        continuePastCelebration();
        advance(siftTotalMs(2) + 100);
        screen.unmount();
        await renderBoard(netContext, {scope: 'Buddies'});
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('ignores a rank seen in an earlier month', async () => {
        await saveSeenRank(seenRankKey('friends', 'me', 'current'), 6, '2000-01');
        myXp = 40;
        await renderBoard(netContext, {scope: 'Buddies'});
        expect(row('me')).toBeTruthy(); // loaded, 5th
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('with Reduce Motion on, shows the new rank at once and skips the climb', async () => {
        mockReduceMotion = true;
        await renderBoard(netContext, {scope: 'Buddies'}); // 7th
        myXp = 40;
        await pullToRefresh();

        // The finished state from the start: no counting from 7th.
        expect(screen.getByTestId('rank-up-celebration')).toBeTruthy();
        expect(screen.getByText('5th')).toBeTruthy();
        expect(screen.queryByText('7th')).toBeNull();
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
        await renderBoard(netContext, {scope: 'Buddies'}); // 7th in October

        jest.setSystemTime(new Date(2026, 10, 1, 0, 10));
        myXp = 40; // 5th, but only because November started over
        await pullToRefresh();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();

        // November's first ranking is the new baseline: a real climb still counts.
        myXp = 60;
        await pullToRefresh();
        expect(screen.getByText('You went up 1 place · Buddies')).toBeTruthy();
    });

    it('does not celebrate over another tab when a fetch finishes late', async () => {
        await renderBoard(netContext, {scope: 'Buddies'}); // 7th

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
            respond(BUDDIES);
            await refreshing;
        });
        await flush();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();

        // The climb wasn't used up: coming back to the board celebrates it.
        await setFocused(true);
        await flush();
        expect(screen.getByText('You went up 2 places · Buddies')).toBeTruthy();
    });

    it('ignores an old refresh that finishes after a newer load', async () => {
        await renderBoard(netContext, {scope: 'Buddies'});

        // Refresh, leave, and come back before the refresh returns.
        let respond;
        netContext.fetchBuddy.mockImplementationOnce(() => new Promise((resolve) => {
            respond = resolve;
        }));
        const list = screen.UNSAFE_getByType(FlatList);
        let refreshing;
        await act(async () => {
            refreshing = list.props.refreshControl.props.onRefresh();
        });
        await setFocused(false);
        netContext.fetchBuddy.mockImplementation(async () => [...BUDDIES, friend(7, 'gale', 45)]);
        await setFocused(true);
        await flush();
        expect(row('gale')).toBeTruthy();

        // The old response (without gale) arrives last but changes nothing.
        await act(async () => {
            respond(BUDDIES);
            await refreshing;
        });
        await flush();
        expect(row('gale')).toBeTruthy();
    });

    it('keeps each board separate: switching to Everyone and back is not a climb', async () => {
        netContext.fetchAllUsers = jest.fn(async () => [
            friend(1, 'alex', 90), {id: 9, username: 'me', firstname: 'Me', lastname: 'User', monthly_xp: 10},
        ]);
        await renderBoard(netContext, {scope: 'Buddies'}); // 7th of buddies
        await act(async () => {
            fireEvent.press(screen.getByRole('radio', {name: 'Everyone'}));
        });
        await flush(); // 2nd of everyone: a different board, not a climb
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        await act(async () => {
            fireEvent.press(screen.getByRole('radio', {name: 'Buddies'}));
        });
        await flush();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });

    it('does not animate when the user drops', async () => {
        myXp = 40;
        await renderBoard(netContext, {scope: 'Buddies'});

        myXp = 0;
        await pullToRefresh();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
    });

    it('does not play while the Chats tab is showing', async () => {
        render(
            <ThemeContext.Provider value={{currentTheme: neutralLightTheme}}>
                <NetworkContext.Provider value={netContext}><BuddiesScreen navigation={navigation}/></NetworkContext.Provider>
            </ThemeContext.Provider>
        );
        await flush();
        expect(netContext.fetchBuddy).not.toHaveBeenCalled();
        expect(queryRow('me')).toBeNull();
    });
});

describe('Everyone leaderboard rank-up', () => {
    const everyone = (myXp) => [
        friend(1, 'alex', 90), friend(2, 'blair', 80), friend(3, 'casey', 70), friend(4, 'drew', 20),
        {id: 9, username: 'me', firstname: 'Me', lastname: 'User', monthly_xp: myXp},
    ];

    it('celebrates a one-place climb', async () => {
        let myXp = 5;
        const netContext = {...chatsContext, username: 'me', fetchAllUsers: jest.fn(async () => everyone(myXp))};
        await renderBoard(netContext);
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();

        myXp = 25;
        await pullToRefresh();
        expect(screen.getByText('5th')).toBeTruthy();
        expect(screen.getByText('You went up 1 place · Everyone')).toBeTruthy();
        advance(RING_CLOSES_MS);
        expect(screen.getByText('4th')).toBeTruthy();

        continuePastCelebration();
        expect(screen.getByTestId('rank-up-moving-row')).toBeTruthy();
        advance(siftTotalMs(1) + 100);
        expect(screen.queryByTestId('rank-up-moving-row')).toBeNull();
    });

    it('does not animate when nothing changed', async () => {
        const netContext = {...chatsContext, username: 'me', fetchAllUsers: jest.fn(async () => everyone(5))};
        await renderBoard(netContext);
        await pullToRefresh();
        expect(screen.queryByTestId('rank-up-celebration')).toBeNull();
    });
});

// The user list sends no XP for people whose profile is private to you (#123), so they stay off the board.
describe('Everyone leaderboard privacy', () => {
    it('leaves off people whose stats are private to you', async () => {
        const netContext = {
            ...chatsContext, username: 'me',
            fetchAllUsers: jest.fn(async () => [
                {id: 1, username: 'me', firstname: 'Me', lastname: 'User', monthly_xp: 10},
                friend(2, 'alex', 50),
                {...friend(3, 'hidden', 0), monthly_xp: null},
            ]),
        };
        await renderBoard(netContext);
        expect(row('alex')).toBeTruthy();
        expect(queryRow('hidden')).toBeNull();
    });

    it('leaves off buddies whose stats are private to you', async () => {
        const netContext = {
            ...chatsContext, username: 'me',
            userInfo: {firstname: 'Me', lastname: 'User', monthlyXP: 0, lastMonthXP: 0},
            getUserMeta: jest.fn(async () => ({monthly_xp: 10, last_month_xp: 0})),
            fetchAllUsers: jest.fn(async () => []),
            fetchBuddy: jest.fn(async () => [friend(2, 'alex', 50), {...friend(3, 'hidden', 0), monthly_xp: null}]),
        };
        await renderBoard(netContext, {scope: 'Buddies'});
        expect(row('alex')).toBeTruthy();
        expect(queryRow('hidden')).toBeNull();
    });
});
