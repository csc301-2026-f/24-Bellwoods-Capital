import React, {useCallback, useContext, useState} from "react";
import {Pressable, View} from "react-native";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {
    Avatar, Card, Divider, Icon, IconButton, ListRow, ProgressBar, Screen, Txt, colors, initialsFor,
} from "../../ui";
import {historyList} from "../../utils/questHelpers";

const BADGE_ICONS = ["check", "star", "flame", "path", "sun", "users", "heart", "trophy"];

/** You tab (Figma: 06 You): profile, level, stats, achievements and the library. */
const YouScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [stats, setStats] = useState({history: [], achievements: [], favourites: null, created: null, hidden: null});

    useFocusEffect(useCallback(() => {
        (async () => {
            const [history, achievements, favourites, created, hidden, shared] = await Promise.all([
                context.fetchQuestHistory(), context.getAllAchievements(), context.getPlaylistQuests(),
                context.getUserQuests(), context.getHiddenQuests({quiet: true}), context.getSharedQuests(),
                context.getUserMeta(), context.getStreak(), context.getCoins(),
            ]);
            setStats({
                history: historyList(history),
                achievements: Array.isArray(achievements) ? achievements : [],
                favourites: Array.isArray(favourites) ? favourites.length : null,
                created: Array.isArray(created) ? created.length : null,
                hidden: Array.isArray(hidden) ? hidden.length : null,
                shared: Array.isArray(shared) ? shared.length : null,
            });
        })();
    }, [context.token]));

    const info = context.userInfo || {};
    const name = `${info.firstname || ""} ${info.lastname || ""}`.trim() || context.username;
    const xp = info.xpCarryover || 0;
    const requirement = info.levelXpRequirement || 100;
    const earned = stats.achievements.filter((a) => a.progress >= a.threshold);
    const preview = [...earned, ...stats.achievements.filter((a) => a.progress < a.threshold)].slice(0, 4);

    return (
        <Screen tab scroll contentStyle={{gap: 14, paddingTop: 12}}>
            <View style={{flexDirection: "row", alignItems: "center", gap: 16}}>
                <Avatar uri={info.profile_picture} size={64} initials={initialsFor(info.firstname, info.lastname,
                    context.username)}/>
                <Pressable style={{flex: 1, gap: 2}}
                           onPress={() => navigation.navigate("Profile", {username: context.username})}>
                    <Txt variant="heading" numberOfLines={1}>{name}</Txt>
                    <Txt variant="caption" color={colors.ink2}>@{context.username} · View profile</Txt>
                </Pressable>
                <IconButton icon="gear-six" accessibilityLabel="Settings" onPress={() => navigation.navigate("Settings")}/>
            </View>

            <Card padded style={{gap: 10}}>
                <View style={{flexDirection: "row", alignItems: "center"}}>
                    <Txt variant="bodyStrong" style={{flex: 1}}>Level {info.level || 1}</Txt>
                    <Txt variant="small" color={colors.ink2}>{xp} / {requirement} XP</Txt>
                </View>
                <ProgressBar progress={xp / requirement}/>
                <Txt variant="caption" color={colors.ink2}>
                    {Math.max(requirement - xp, 0)} XP to Level {(info.level || 1) + 1}
                </Txt>
            </Card>

            <View style={{flexDirection: "row", gap: 10}}>
                <Stat value={stats.history.length} label="Quests done"/>
                <Stat value={`${context.streak?.longest_streak || 0} ${context.streak?.longest_streak === 1 ? "day" : "days"}`}
                      label="Best streak"/>
                <Stat value={context.coins ?? 0} label="Coins"/>
            </View>

            {preview.length ? (
                <>
                    <View style={{flexDirection: "row", alignItems: "center"}}>
                        <Txt variant="bodyStrong" style={{flex: 1}}>Achievements</Txt>
                        <Pressable onPress={() => navigation.navigate("Achievements")} hitSlop={8}>
                            <Txt variant="smallStrong" color={colors.ink2}>See all</Txt>
                        </Pressable>
                    </View>
                    <View style={{flexDirection: "row", gap: 8}}>
                        {preview.map((a, i) => {
                            const on = a.progress >= a.threshold;
                            return (
                                <View key={a.title} style={{flex: 1, alignItems: "center", gap: 6}}>
                                    <View style={{width: 56, height: 56, borderRadius: 28, alignItems: "center",
                                        justifyContent: "center", backgroundColor: on ? colors.accentTint : colors.sunken}}>
                                        <Icon name={on ? BADGE_ICONS[i % BADGE_ICONS.length] : "lock-simple"} size={24}
                                              color={on ? colors.accent : colors.muted}/>
                                    </View>
                                    <Txt variant="caption" align="center" color={on ? colors.ink : colors.muted}
                                         numberOfLines={2}>{a.title}</Txt>
                                </View>
                            );
                        })}
                    </View>
                </>
            ) : null}

            <Card style={{paddingHorizontal: 16}}>
                <ListRow icon="heart" title="Favourites" value={stats.favourites ?? ""}
                         onPress={() => navigation.navigate("Library", {tab: "Favourites"})}/>
                <Divider/>
                <ListRow icon="pencil-simple" title="Created by you" value={stats.created ?? ""}
                         onPress={() => navigation.navigate("Library", {tab: "Created"})}/>
                <Divider/>
                <ListRow icon="share-network" title="Shared quests" value={stats.shared ?? ""}
                         onPress={() => navigation.navigate("Library", {tab: "Shared"})}/>
                <Divider/>
                <ListRow icon="clock" title="History" value={stats.history.length}
                         onPress={() => navigation.navigate("History")}/>
                <Divider/>
                <ListRow icon="eye-slash" title="Hidden quests" value={stats.hidden ?? ""}
                         onPress={() => navigation.navigate("Hidden Quests")}/>
                <Divider/>
                <ListRow icon="chart-bar" title="Statistics" onPress={() => navigation.navigate("UserStatistics")}/>
            </Card>
        </Screen>
    );
};

const Stat = ({value, label}) => (
    <Card style={{flex: 1, padding: 14, borderRadius: 18, gap: 2}}>
        <Txt variant="heading">{value}</Txt>
        <Txt variant="caption" color={colors.ink2}>{label}</Txt>
    </Card>
);

export default YouScreen;
