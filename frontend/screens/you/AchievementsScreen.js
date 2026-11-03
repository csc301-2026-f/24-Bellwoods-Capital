import React, {useContext, useEffect, useState} from "react";
import {View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {Card, Icon, Loading, NavBar, ProgressBar, Screen, Txt, colors} from "../../ui";

const ICONS = ["check", "star", "flame", "sun", "users", "heart", "path", "trophy"];

/** Achievements (Figma: 06 Achievements): a grid with progress toward locked badges. */
const AchievementsScreen = ({navigation}) => {
    const context = useContext(NetworkContext);
    const [list, setList] = useState(null);

    useEffect(() => {
        context.getAllAchievements().then((a) => setList(Array.isArray(a) ? a : []));
    }, []);

    const earned = (list || []).filter((a) => a.progress >= a.threshold).length;
    const rows = [];
    (list || []).forEach((a, i) => {
        if (i % 3 === 0) rows.push([]);
        rows[rows.length - 1].push({...a, icon: ICONS[i % ICONS.length]});
    });

    return (
        <Screen scroll header={<NavBar title="Achievements" onBack={() => navigation.goBack()}/>}
                contentStyle={{gap: 12}}>
            {list === null ? <Loading/> : (
                <>
                    <Card padded style={{gap: 10}}>
                        <View style={{flexDirection: "row", alignItems: "baseline", gap: 8}}>
                            <Txt variant="title">{earned}</Txt>
                            <Txt color={colors.ink2}>of {list.length} earned</Txt>
                        </View>
                        <ProgressBar progress={list.length ? earned / list.length : 0}/>
                    </Card>
                    {rows.map((row, r) => (
                        <View key={r} style={{flexDirection: "row", gap: 10}}>
                            {row.map((a) => {
                                const on = a.progress >= a.threshold;
                                return (
                                    <View key={a.title} style={{flex: 1, alignItems: "center", gap: 6, padding: 12,
                                        borderRadius: 18, backgroundColor: on ? colors.surface : "transparent",
                                        borderWidth: on ? 2 : 0, borderBottomWidth: on ? 4 : 0, borderColor: colors.edge}}>
                                        <View style={{width: 56, height: 56, borderRadius: 28, alignItems: "center",
                                            justifyContent: "center", backgroundColor: on ? colors.accentTint : colors.sunken}}>
                                            <Icon name={on ? a.icon : "lock-simple"} size={24}
                                                  color={on ? colors.accent : colors.muted}/>
                                        </View>
                                        <Txt variant="smallStrong" align="center" color={on ? colors.ink : colors.ink2}
                                             numberOfLines={2}>{a.title}</Txt>
                                        <Txt variant="caption" align="center" color={on ? colors.accent : colors.muted}>
                                            {on ? "Earned" : `${a.progress} of ${a.threshold}`}
                                        </Txt>
                                    </View>
                                );
                            })}
                            {row.length < 3 ? Array.from({length: 3 - row.length}).map((_, i) => (
                                <View key={`pad${i}`} style={{flex: 1}}/>
                            )) : null}
                        </View>
                    ))}
                </>
            )}
        </Screen>
    );
};

export default AchievementsScreen;
