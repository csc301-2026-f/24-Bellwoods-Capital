import React, { useCallback, useEffect, useRef, useState, useContext } from 'react';
import {
    FlatList,
    SafeAreaView,
    StyleSheet,
    Text,
    View,
    ActivityIndicator,
    TouchableOpacity,
    RefreshControl,
} from 'react-native';
import { Avatar } from 'react-native-paper';
import { NetworkContext } from '../contexts/Networking';
import { ThemeContext } from '../contexts/ThemeContext';
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { RankUpProvider, RankUpRow, useFocusGuard, useRankUp } from '../components/animations/RankUp';
import RankUpCelebration from '../components/animations/RankUpCelebration';

const VISIBLE_COUNT = 50;



// === Monthly Reset Timer Helpers ===
function getTimeUntilNextMonth() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    // First second of next month in UTC
    const nextMonth = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0));
    const diff = nextMonth - now;
    return {
        totalMs: diff,
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
    };
}



let totalUsers = 0;

const MiniProfile = ({ displayName, imageUri, currentTheme }) => {
    let name = displayName.split(' ').filter(word => word.trim() !== '');
    const initials = name.length >= 2 ? (name[0][0] + name[1][0]).toUpperCase() : name[0][0].toUpperCase();

    if (imageUri) {
        return <Avatar.Image size={42} source={{ uri: imageUri }} />;
    }

    return (
        <Avatar.Text
            size={42}
            label={initials}
            labelStyle={{
                fontSize: 22,
                color: currentTheme.headerTitle,
                lineHeight: 36,
                fontWeight: '400'
            }}
            style={{
                backgroundColor: currentTheme.cardBackground,
                borderWidth: 2,
                borderColor: currentTheme.text + "99",
            }}
        />
    );
};

export default function FriendsLeaderboard() {
    const netContext = useContext(NetworkContext);
    const { currentTheme } = useContext(ThemeContext);
    const navigation = useNavigation();

    const [leaderboardData, setLeaderboardData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const rankUpState = useRankUp(netContext.username, { visibleCount: VISIBLE_COUNT, board: 'friends' });
    const focusGuard = useFocusGuard();

    // Monthly reset countdown state
    const [resetTime, setResetTime] = useState(getTimeUntilNextMonth());
    const [selectedPeriod, setSelectedPeriod] = useState('current'); // 'this month' or 'last month'

    useEffect(() => {
        const interval = setInterval(() => {
            setResetTime(getTimeUntilNextMonth());
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    // animate: opening the board or pulling to refresh can play the rank-up
    // animation; switching between this month and last month does not.
    const fetchLeaderboard = async ({ animate = false } = {}) => {
        // Stops counting once the user leaves or a newer request starts.
        const isActive = focusGuard.begin();
        try {
            // Use what getUserMeta returns: netContext.userInfo comes from the
            // last render, so it would be one refresh behind and hide rank-ups.
            const meta = await netContext.getUserMeta();
            const friends = await netContext.fetchBuddy();
            const mainUser = netContext.userInfo;

            const normalizedMainUser = {
                ...mainUser,
                username: netContext.username,
                monthly_xp: meta?.monthly_xp ?? mainUser.monthlyXP ?? 0,
                last_month_xp: meta?.last_month_xp ?? mainUser.lastMonthXP ?? 0,
            };

            const allUsers = [normalizedMainUser, ...(friends || [])];
            const xpField = selectedPeriod === 'current' ? 'monthly_xp' : 'last_month_xp';
            const sorted = allUsers.sort((a, b) => (b[xpField] || 0) - (a[xpField] || 0));
            // Compare the full ranking, so moving into the top 50 still counts.
            await rankUpState.recordRanking(sorted, selectedPeriod, { animate, isActive });
            // Outdated (the user left, or a newer request started): ignore it.
            if (!isActive()) return;
            totalUsers = allUsers.length;
            setLeaderboardData(sorted.slice(0, VISIBLE_COUNT));
        } catch (error) {
            console.error('Error fetching leaderboard:', error);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchLeaderboard({ animate: true });
        setRefreshing(false);
    };

    // Refetch every time the board is opened. The tab stays mounted, so
    // without this a climb earned elsewhere would only show after a pull.
    const latestFetch = useRef(fetchLeaderboard);
    latestFetch.current = fetchLeaderboard;
    // Leaving the board cancels any fetch still on its way, so it can't open
    // a celebration over another screen.
    useFocusEffect(useCallback(() => {
        const onBlur = focusGuard.onFocus();
        (async () => {
            await latestFetch.current({ animate: true });
            setLoading(false);
        })();
        return onBlur;
    }, [focusGuard]));

    useEffect(() => {
        if (!loading) {
            fetchLeaderboard();
        }
    }, [selectedPeriod]);

    const renderItem = ({ item, index }) => {
        let rowStyle = styles(currentTheme).row;
        if (index === 0) rowStyle = styles(currentTheme).rowGold;
        else if (index === 1 && totalUsers > 2) rowStyle = styles(currentTheme).rowSilver;
        else if (index === 2 && totalUsers > 3) rowStyle = styles(currentTheme).rowBronze;

        return (
            <RankUpRow
                item={item}
                index={index}
                backdrop={{ color: currentTheme.background, radius: 12, bottomGap: 10 }}
            >
                <TouchableOpacity
                    onPress={() => navigation.navigate("Profile", { username: item.username })}
                    activeOpacity={0.7}
                >
                    <View style={rowStyle}>
                        <Text style={styles(currentTheme).rank}>{index + 1}</Text>
                        <MiniProfile
                            displayName={`${item.firstname || ''} ${item.lastname || ''}`}
                            imageUri={item.profile_picture}
                            currentTheme={currentTheme}
                        />
                        <View style={styles(currentTheme).infoContainer}>
                            <Text style={styles(currentTheme).displayName}>
                                {`${item.firstname || ''} ${item.lastname || ''}`}
                            </Text>
                            <Text style={styles(currentTheme).username}>@{item.username}</Text>
                        </View>
                        <View style={styles(currentTheme).scoreContainer}>
                        <Text style={styles(currentTheme).displayName}>
                            {selectedPeriod === 'current' ? (item.monthly_xp || 0) : (item.last_month_xp || 0)} XP
                        </Text>
                        </View>
                    </View>
                </TouchableOpacity>
            </RankUpRow>
        );
    };

    return (
        <SafeAreaView style={styles(currentTheme).container}>
            <View style={styles(currentTheme).headerContainer}>
                <TouchableOpacity onPress={() => setSelectedPeriod(selectedPeriod === 'current' ? 'last' : 'current')}>
                    <Text style={styles(currentTheme).title}>
                        {selectedPeriod === 'current' ? 'This Month' : 'Last Month'}
                    </Text>
                </TouchableOpacity>
                {selectedPeriod === 'current' && (
                    <Text style={styles(currentTheme).title2}>
                        Resets in: {resetTime.days}d {resetTime.hours}h {resetTime.minutes}m {resetTime.seconds}s
                    </Text>
                )}
            </View>
            {loading ? (
                <ActivityIndicator
                    size="large"
                    color={currentTheme.headerTitle}
                    style={{ marginTop: 40 }}
                />
            ) : (
                <RankUpProvider value={rankUpState}>
                    <FlatList
                        {...rankUpState.listProps}
                        data={leaderboardData}
                        renderItem={renderItem}
                        keyExtractor={(item) => item.id?.toString() || item.username}
                        contentContainerStyle={styles(currentTheme).listContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={handleRefresh}
                                tintColor={currentTheme.headerTitle}
                                colors={[currentTheme.headerTitle]}
                                progressBackgroundColor={currentTheme.background}
                            />
                        }
                    />
                    <RankUpCelebration boardName="Friends" />
                </RankUpProvider>
            )}
        </SafeAreaView>
    );
}

const styles = (currentTheme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: currentTheme.background,
        paddingTop: 10,
    },
    headerContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 17,
        marginBottom: 12,
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        color: currentTheme.headerTitle,
    },
    title2: {
        fontSize: 17,
        fontWeight: '500',
        color: currentTheme.text,
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 50,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: currentTheme.cardBackground,
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
    },
    rowGold: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(212, 175, 55, 0.7)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
    },
    rowSilver: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(176, 176, 176, 0.6)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
    },
    rowBronze: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(205, 127, 50, 0.4)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
    },
    rank: {
        fontSize: 18,
        fontWeight: '700',
        color: currentTheme.text2,
        width: 30,
        textAlign: 'center',
    },
    infoContainer: {
        flex: 1,
        marginLeft: 10,
    },
    scoreContainer: {
        marginRight: 10,
        alignItems: 'flex-end',
    },
    username: {
        fontSize: 14,
        fontWeight: '500',
        color: currentTheme.text,
    },
    displayName: {
        fontSize: 16,
        fontWeight: '600',
        color: currentTheme.text2,
    },
    resetTime: {
        fontSize: 11,
        fontWeight: '500',
        color: currentTheme.text2,
    },
});
