import React, {useCallback, useContext, useEffect, useMemo, useRef, useState} from "react";
import {FlatList, Pressable, ScrollView, View, useWindowDimensions} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {useFocusEffect} from "@react-navigation/native";
import {NetworkContext} from "../../contexts/Networking";
import {ChatSelectModal} from "../../components/ChatSelectModal";
import {LibraryList} from "../../components/LibraryList";
import {TIME_BUCKETS, matchesTime} from "../filters/timeFilter";
import {DIFFICULTY_BUCKETS, matchesDifficulty} from "../filters/difficultyFilter";
import {RECENT_OPTIONS, buildLastCompleted, matchesRecent} from "../filters/recentFilter";
import {filterJourneyOptions, matchesJourneyQuery} from "../filters/journeyFilter";
import {
    Button, Card, Chip, Coins, Divider, EmptyState, Icon, IconWell, Illustration, Loading, ProgressBar, QuestRow,
    Screen, SearchField, Segmented, Sheet, Tag, TitleRow, Toast, Txt, colors,
} from "../../ui";
import {categoryForJourney} from "../../theme/tokens";
import {
    categoryForQuest, difficultyLabel, journeyByQuestId, journeyPhoto, minutesLabel, questMeta, questPhoto, realText,
    shortJourneyName,
} from "../../utils/questHelpers";

const COOLDOWN_MS = 24 * 60 * 60 * 1000;
const OTHER = "other";
const CREATED_TABS = ["Quests", "Journeys", "AI picks"];
const OUR_PICKS = 2;
const createdHint = (kind) => `You can also find your created ${kind.toLowerCase()} in You → Created by you → ${kind}.`;

const toggleIn = (set, id) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
};

// Purchased quests (is_unlocked) live in the quest list too, but they're a different kind of quest whose ids can
// match a normal quest's id. So list keys include the kind, and they never count as part of a journey.
export const questKey = (q) => `${q.is_unlocked ? "locked" : "quest"}-${q.id}`;
const isPurchased = (q) => q?.is_unlocked === true || q?.is_unlocked === "True";

/** Same rules as the merged filter: OR within a section, AND across sections. */
export const filterQuests = (quests, journeys, {search, selectedJourneys, times, difficulties, recent, lastCompleted}) => {
    let list = Array.isArray(quests) ? quests : [];
    if (search) list = list.filter((q) => q.name.toLowerCase().includes(search.toLowerCase()));
    if (selectedJourneys.size > 0) {
        const ids = new Set();
        const inAnyJourney = new Set();
        journeys.forEach((j) => j.quests.forEach((q) => {
            inAnyJourney.add(q.id);
            if (selectedJourneys.has(j.id)) ids.add(q.id);
        }));
        const others = selectedJourneys.has(OTHER);
        list = list.filter((q) => (isPurchased(q) ? others
            : ids.has(q.id) || (others && !inAnyJourney.has(q.id))));
    }
    return list.filter((q) => matchesTime(q, times) && matchesDifficulty(q, difficulties)
        && matchesRecent(q, recent, lastCompleted));
};

const SectionHead = ({title, note}) => (
    <View style={{flexDirection: "row", alignItems: "center", marginBottom: 10}}>
        <Txt variant="smallStrong" color={colors.ink2} style={{flex: 1}}>{title}</Txt>
        <Txt variant="caption" color={colors.muted}>{note}</Txt>
    </View>
);

const ExploreScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const {height: windowHeight} = useWindowDimensions();
    const [tab, setTab] = useState(route.params?.tab ?? 0);
    const [createdTab, setCreatedTab] = useState(0);
    const [quests, setQuests] = useState(null);
    const [lastCompleted, setLastCompleted] = useState(new Map());
    const [search, setSearch] = useState("");
    const [filterOpen, setFilterOpen] = useState(false);
    const [selectedJourneys, setSelectedJourneys] = useState(new Set());
    const [journeyQuery, setJourneyQuery] = useState("");
    const [selectedOnly, setSelectedOnly] = useState(false);
    const [journeyCatalogQuery, setJourneyCatalogQuery] = useState("");
    const [times, setTimes] = useState(new Set());
    const [difficulties, setDifficulties] = useState(new Set());
    const [recent, setRecent] = useState(new Set());
    const [options, setOptions] = useState(null);
    const [shareQuest, setShareQuest] = useState(null);
    const [toast, setToast] = useState(null);
    const [toastAction, setToastAction] = useState(null);
    const [confirmHide, setConfirmHide] = useState(null);
    const hidingInProgress = useRef(false);
    const [hiddenCount, setHiddenCount] = useState(0);
    const [active, setActive] = useState([]);
    const [aiQuests, setAiQuests] = useState(null);
    const [cooldownUntil, setCooldownUntil] = useState(0);
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        if (route.params?.tab !== undefined) setTab(route.params.tab);
    }, [route.params?.tab]);

    useEffect(() => {
        if (!route.params?.created) return;
        showToast(createdHint(route.params.created));
        navigation.setParams({created: undefined});
    }, [route.params?.created]);

    useFocusEffect(useCallback(() => {
        (async () => {
            const [q, history, act] = await Promise.all([
                context.getFeaturedQuests(),
                context.fetchQuestHistory(),
                context.getActiveJourneys(),
                context.getCoins(),
                context.journeys?.length ? null : context.getFeaturedJourneys(),
            ]);
            setQuests(q || []);
            const hidden = await context.getHiddenQuests({quiet: true});
            setHiddenCount(Array.isArray(hidden) ? hidden.length : 0);
            if (history !== null && history !== undefined) setLastCompleted(buildLastCompleted(history));
            if (Array.isArray(act)) {
                const withProgress = await Promise.all(act.map(async (j) => {
                    const p = await context.getJourneyProgress(j.id);
                    const list = Array.isArray(p) && p.length ? p : j.quests || [];
                    return {...j, done: list.filter((x) => x.completed).length, total: list.length};
                }));
                setActive(withProgress);
            }
        })();
    }, [context.token]));

    // The AI picks load the first time Created → AI picks is opened.
    useEffect(() => {
        if (tab !== 2 || createdTab !== OUR_PICKS || aiQuests !== null) return;
        (async () => {
            const last = Number(await AsyncStorage.getItem("lastQuestGenerationTimestamp")) || 0;
            setCooldownUntil(last + COOLDOWN_MS);
            const data = await context.getAIGeneratedQuests();
            setAiQuests(Array.isArray(data) ? data : []);
        })();
    }, [tab, createdTab]);

    const journeys = Array.isArray(context.journeys) ? context.journeys : [];
    const selectedOnlyActive = selectedOnly && selectedJourneys.size > 0;
    const visibleJourneys = filterJourneyOptions(journeys, {
        query: journeyQuery,
        selectedIds: selectedJourneys,
        selectedOnly: selectedOnlyActive,
    });
    const journeyNeedle = journeyQuery.trim().toLowerCase();
    const showOther = selectedOnlyActive
        ? selectedJourneys.has(OTHER)
        : !journeyNeedle || "other quests".includes(journeyNeedle);
    const journeyMap = useMemo(() => journeyByQuestId(journeys), [journeys]);
    const filterState = {search, selectedJourneys, times, difficulties, recent, lastCompleted};
    const results = useMemo(() => filterQuests(quests, journeys, filterState),
        [quests, journeys, search, selectedJourneys, times, difficulties, recent, lastCompleted]);
    const activeCount = selectedJourneys.size + times.size + difficulties.size + recent.size;
    const sheetResults = filterQuests(quests, journeys, {...filterState, search: ""}).length;

    const clearFilters = () => {
        setSelectedJourneys(new Set());
        setTimes(new Set());
        setDifficulties(new Set());
        setRecent(new Set());
        setJourneyQuery("");
        setSelectedOnly(false);
    };

    const closeFilter = () => {
        setFilterOpen(false);
        setJourneyQuery("");
        setSelectedOnly(false);
    };

    const toggleJourney = (id) => {
        setSelectedJourneys((prev) => {
            const next = toggleIn(prev, id);
            if (next.size === 0) setSelectedOnly(false);
            return next;
        });
    };

    const activeChips = [
        ...[...selectedJourneys].map((id) => ({
            key: `j${id}`, label: id === OTHER ? "Other quests" : shortJourneyName(journeys.find((j) => j.id === id)?.name),
            remove: () => setSelectedJourneys(toggleIn(selectedJourneys, id)),
        })),
        ...[...times].map((id) => ({key: `t${id}`, label: TIME_BUCKETS.find((b) => b.id === id).label,
            remove: () => setTimes(toggleIn(times, id))})),
        ...[...difficulties].map((id) => ({key: `d${id}`, label: DIFFICULTY_BUCKETS.find((b) => b.id === id).label,
            remove: () => setDifficulties(toggleIn(difficulties, id))})),
        ...[...recent].map((id) => ({key: `r${id}`, label: RECENT_OPTIONS.find((b) => b.id === id).label,
            remove: () => setRecent(new Set())})),
    ];

    const openQuest = (quest, journey = null) => navigation.navigate("Quest Details", {quest, journey});

    const toggleFavourite = async (quest) => {
        const fav = quest.is_playlist === true || quest.is_playlist === "True";
        setOptions(null);
        if (fav) {
            await context.removeFromPlaylist(quest.id, false);
            showToast("Removed from favourites");
        } else {
            await context.addToPlaylist(quest.id);
            showToast("Added to favourites");
        }
        quest.is_playlist = !fav;
    };

    const showToast = (text, action = null) => {
        setToastAction(action);
        setToast(text);
    };

    // Hiding only applies to the Quests list. The backend leaves hidden quests out of the featured list.
    const hide = async () => {
        const quest = confirmHide;
        if (!quest || hidingInProgress.current) return;
        hidingInProgress.current = true;
        setConfirmHide(null);
        let result;
        try {
            result = await context.hideQuest(quest.id);
        } finally {
            hidingInProgress.current = false;
        }        
        if (!result) return;
        // Remember where it was, so Undo can put it back in exactly the same spot.
        let index = -1;
        setQuests((list) => {
            index = (list || []).findIndex((q) => !isPurchased(q) && q.id === quest.id);
            return (list || []).filter((q) => isPurchased(q) || q.id !== quest.id);
        });
        setHiddenCount((n) => n + 1);
        let undoing = false;
        showToast("Quest hidden", {label: "Undo", onPress: async () => {
            if (undoing) return;
            undoing = true;
            setToast(null);
            const restored = await context.unhideQuest(quest.id);
            if (restored) {
                setQuests((list) => {
                    const next = [...(list || [])];
                    if (next.some((q) => !isPurchased(q) && q.id === quest.id)) return next;
                    next.splice(index < 0 ? next.length : Math.min(index, next.length), 0, quest);
                    return next;
                });
                setHiddenCount((n) => Math.max(n - 1, 0));
            }
        }});
    };

    const generate = async () => {
        if (generating || Date.now() < cooldownUntil) return;
        setGenerating(true);
        try {
            const data = await context.generateNewAIQuests();
            if (Array.isArray(data)) setAiQuests(data);
            const now = Date.now();
            await AsyncStorage.setItem("lastQuestGenerationTimestamp", String(now));
            setCooldownUntil(now + COOLDOWN_MS);
        } finally {
            setGenerating(false);
        }
    };

    const header = (
        <View style={{paddingHorizontal: 24, paddingTop: 8}}>
            <TitleRow title="Explore" right={(
                <Pressable onPress={() => navigation.navigate("Shop")} accessibilityLabel="Unlock quests with coins">
                    <Coins amount={context.coins}/>
                </Pressable>
            )}/>
            <Segmented options={["Quests", "Journeys", "Created"]} value={tab} onChange={setTab}/>
        </View>
    );

    // ---------- Quests ----------
    const questsTab = quests === null ? <Loading/> : (
        <FlatList
            data={results}
            keyExtractor={questKey}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{paddingHorizontal: 24, paddingBottom: 24}}
            ItemSeparatorComponent={Divider}
            ListHeaderComponent={(
                <View style={{gap: 12, paddingTop: 14, paddingBottom: 4}}>
                    <View style={{flexDirection: "row", gap: 10}}>
                        <SearchField value={search} onChangeText={setSearch} onClear={() => setSearch("")}
                                     placeholder={`Search ${quests.length} quests`} active={!!search}/>
                        <Pressable onPress={() => setFilterOpen(true)} accessibilityRole="button" testID="filter-button"
                                   accessibilityLabel={activeCount ? `Filters, ${activeCount} on` : "Filter quests"}
                                   style={{width: 48, height: 48, borderRadius: 14, alignItems: "center",
                                       justifyContent: "center", borderWidth: activeCount ? 0 : 1,
                                       borderColor: colors.lineStrong,
                                       backgroundColor: activeCount ? colors.ink : "transparent"}}>
                            <Icon name="sliders-horizontal" size={20} color={activeCount ? colors.onInk : colors.ink}/>
                            {activeCount ? (
                                <View style={{position: "absolute", top: -6, right: -6, minWidth: 20, height: 20,
                                    borderRadius: 10, backgroundColor: colors.accent, alignItems: "center",
                                    justifyContent: "center", paddingHorizontal: 6}}>
                                    <Txt variant="micro" color={colors.onInk}>{activeCount}</Txt>
                                </View>
                            ) : null}
                        </Pressable>
                    </View>
                    {activeChips.length ? (
                        <View style={{flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center"}}>
                            {activeChips.map((c) => (
                                <Pressable key={c.key} onPress={c.remove} accessibilityLabel={`Remove ${c.label}`}
                                           style={{height: 32, borderRadius: 10, paddingLeft: 12, paddingRight: 8,
                                               flexDirection: "row", alignItems: "center", gap: 6,
                                               backgroundColor: colors.sunken}}>
                                    <Txt variant="small">{c.label}</Txt>
                                    <Icon name="x" size={14} color={colors.ink2}/>
                                </Pressable>
                            ))}
                            <Pressable onPress={clearFilters} hitSlop={8} style={{marginLeft: "auto"}}>
                                <Txt variant="smallStrong" color={colors.ink2}>Clear all</Txt>
                            </Pressable>
                        </View>
                    ) : (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={{gap: 8}} style={{marginHorizontal: -24}}
                                    contentInset={{left: 24, right: 24}}>
                            <View style={{width: 16}}/>
                            <Chip small label="All" selected={selectedJourneys.size === 0}
                                  onPress={() => setSelectedJourneys(new Set())}/>
                            {journeys.map((j) => (
                                <Chip key={j.id} small label={shortJourneyName(j.name)} dot={categoryForJourney(j.name)}
                                      selected={selectedJourneys.has(j.id)}
                                      onPress={() => setSelectedJourneys(new Set([j.id]))}/>
                            ))}
                            <View style={{width: 16}}/>
                        </ScrollView>
                    )}
                    {search || activeCount ? (
                        <Txt variant="captionStrong" color={colors.muted}>
                            {results.length} {results.length === 1 ? "quest" : "quests"}
                        </Txt>
                    ) : null}
                </View>
            )}
            renderItem={({item}) => (
                <QuestRow
                    title={item.name}
                    meta={isPurchased(item) ? `Unlocked · ${questMeta(item, journeyMap)}` : questMeta(item, journeyMap)}
                    category={categoryForQuest(item, journeyMap)}
                    image={questPhoto(item)}
                    onPress={() => openQuest(item)}
                    onLongPress={() => setOptions(item)}
                />
            )}
            ListFooterComponent={hiddenCount ? (
                <Pressable onPress={() => navigation.navigate("Hidden Quests")} accessibilityRole="button"
                           accessibilityLabel={`View ${hiddenCount} hidden ${hiddenCount === 1 ? "quest" : "quests"}`}
                           style={{flexDirection: "row", alignItems: "center", gap: 8, padding: 14, marginTop: 12,
                               borderRadius: 14, backgroundColor: colors.sunken}}>
                    <Icon name="eye-slash" size={16} color={colors.ink2}/>
                    <Txt variant="small" color={colors.ink2} style={{flex: 1}}>
                        {hiddenCount} hidden {hiddenCount === 1 ? "quest isn’t" : "quests aren’t"} shown
                    </Txt>
                    <Txt variant="smallStrong">View</Txt>
                </Pressable>
            ) : null}
            ListEmptyComponent={(
                <EmptyState icon="magnifying-glass" title="No quests match"
                            body="Try a different search, or clear some filters."
                            action={<Button inline small variant="secondary" title="Clear all" onPress={() => {
                                setSearch("");
                                clearFilters();
                            }}/>}/>
            )}
        />
    );

    // ---------- Journeys ----------
    const restingJourneys = journeys.filter((j) => !active.some((a) => a.id === j.id));
    const activeShown = active.filter((j) => matchesJourneyQuery(j, journeyCatalogQuery));
    const restingShown = restingJourneys.filter((j) => matchesJourneyQuery(j, journeyCatalogQuery));
    const catalogSize = active.length + restingJourneys.length;
    const catalogMatches = activeShown.length + restingShown.length;
    const journeysTab = (
        <FlatList
            data={restingShown}
            keyExtractor={(j) => String(j.id)}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={12}
            maxToRenderPerBatch={16}
            windowSize={7}
            ItemSeparatorComponent={Divider}
            contentContainerStyle={{padding: 24, paddingTop: 14, gap: 14}}
            ListHeaderComponent={(
                <View style={{gap: 14}}>
                    <SearchField value={journeyCatalogQuery} onChangeText={setJourneyCatalogQuery}
                                 onClear={() => setJourneyCatalogQuery("")} placeholder="Search journeys"
                                 active={!!journeyCatalogQuery.trim()} clearTestID="clear-journey-list-search"
                                 accessibilityLabel="Search journeys"/>
                    {journeyCatalogQuery.trim() ? (
                        <Txt variant="caption" color={colors.muted} testID="journey-search-count">
                            {catalogMatches} of {catalogSize}
                        </Txt>
                    ) : null}
                    {activeShown.map((j) => (
                        <Pressable key={j.id} onPress={() => navigation.navigate("Journey Details", {journey: j})}
                                   accessibilityRole="button"
                                   accessibilityLabel={`View journey: ${j.name}, ${j.done} of ${j.total} quests done`}>
                            <Card>
                                <Illustration name={categoryForJourney(j.name)} uri={journeyPhoto(j)} height={110}/>
                                <View style={{padding: 18, paddingTop: 14, gap: 8}}>
                                    <View style={{flexDirection: "row", alignItems: "center", gap: 8}}>
                                        <Txt variant="cardTitle" style={{flex: 1}}>{j.name}</Txt>
                                        <Tag label="In progress" tone="accent"/>
                                    </View>
                                    <Txt variant="caption" color={colors.ink2}>{j.done} of {j.total} quests done</Txt>
                                    <ProgressBar progress={j.total ? j.done / j.total : 0}/>
                                </View>
                            </Card>
                        </Pressable>
                    ))}
                    <Txt variant="bodyStrong" style={{marginTop: activeShown.length ? 6 : 0}}>
                        {active.length ? "More journeys" : "Pick a journey"}
                    </Txt>
                </View>
            )}
            renderItem={({item}) => (
                <Pressable onPress={() => navigation.navigate("Journey Details", {journey: item})}
                           accessibilityRole="button"
                           accessibilityLabel={`View journey: ${item.name}, ${(item.quests || []).length} quests`}
                           style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 14,
                               paddingVertical: 10, opacity: pressed ? 0.7 : 1})}>
                    <Illustration name={categoryForJourney(item.name)} uri={journeyPhoto(item)} width={64} height={64} radius={16}/>
                    <View style={{flex: 1, gap: 2}}>
                        <Txt variant="bodyStrong">{item.name}</Txt>
                        <Txt variant="caption" color={colors.ink2}>{(item.quests || []).length} quests</Txt>
                    </View>
                    <Icon name="caret-right" size={20} color={colors.muted}/>
                </Pressable>
            )}
            ListEmptyComponent={journeyCatalogQuery.trim() && catalogMatches === 0 ? (
                <EmptyState icon="magnifying-glass" title="No journeys match"
                            body="Try a different name or tag."/>
            ) : null}
        />
    );

    // ---------- Created → AI picks ----------
    const coolingDown = Date.now() < cooldownUntil;
    const ourPicks = aiQuests === null ? <Loading/> : (
        <ScrollView contentContainerStyle={{padding: 24, paddingTop: 6, gap: 14}}>
            <View style={{flexDirection: "row", gap: 12, padding: 16, borderRadius: 20,
                backgroundColor: colors.sunken}}>
                <Icon name="sparkle" size={20} color={colors.ink2}/>
                <View style={{flex: 1, gap: 2}}>
                    <Txt variant="bodyStrong">AI-generated quests</Txt>
                    <Txt variant="small" color={colors.ink2}>
                        Written by AI from the quests you’ve finished and how they felt. They aren’t reviewed by
                        our team. New picks every 24 hours.
                    </Txt>
                </View>
            </View>
            {aiQuests.length === 0 ? (
                <EmptyState icon="sparkle" title="No picks yet"
                            body="Get two quests made for you, based on what you’ve done so far."/>
            ) : aiQuests.map((q) => (
                <Card key={q.id} padded style={{gap: 12}}>
                    <View style={{flexDirection: "row", gap: 14}}>
                        <Illustration name="optimism" width={72} height={72} radius={16}/>
                        <View style={{flex: 1, gap: 4}}>
                            <View style={{flexDirection: "row", gap: 6, flexWrap: "wrap"}}>
                                <Tag label="AI-generated" icon="sparkle"/>
                                {minutesLabel(q.estimated_time) ? <Tag label={minutesLabel(q.estimated_time)} icon="clock"/> : null}
                                {difficultyLabel(q.difficulty) ? <Tag label={difficultyLabel(q.difficulty)}/> : null}
                            </View>
                            <Txt variant="bodyStrong">{q.name}</Txt>
                            {realText(q.instructions) ? (
                                <Txt variant="small" color={colors.ink2} numberOfLines={3}>{realText(q.instructions)}</Txt>
                            ) : null}
                        </View>
                    </View>
                    <Button small inline title="Start" onPress={() => openQuest(q)}/>
                </Card>
            ))}
            <Button variant="ghost" small icon="arrows-clockwise" disabled={coolingDown} loading={generating}
                    title={coolingDown ? "New picks tomorrow" : "Get new picks"} onPress={generate}/>
        </ScrollView>
    );
    // ---------- Created----------
    const createdView = (
        <View style={{flex: 1}}>
            <View testID="created-tabs" accessibilityRole="tablist"
                  style={{flexDirection: "row", gap: 8, paddingHorizontal: 24, paddingTop: 14, paddingBottom: 4}}>
                {CREATED_TABS.map((label, i) => (
                    <Chip key={label} small label={label} selected={createdTab === i} accessibilityRole="tab"
                          onPress={() => setCreatedTab(i)}/>
                ))}
            </View>
            {createdTab === OUR_PICKS ? ourPicks : (
                <LibraryList section={`Created-${CREATED_TABS[createdTab]}`} navigation={navigation} onToast={showToast}/>
            )}
        </View>
    );

    return (
        <Screen tab padded={false} header={header} contentStyle={{paddingTop: 0}}>
            {tab === 0 ? questsTab : tab === 1 ? journeysTab : createdView}

            <Sheet visible={filterOpen} onClose={closeFilter} gap={18}>
                <View style={{flexDirection: "row", alignItems: "center"}}>
                    <Txt variant="heading" style={{flex: 1}}>Filter quests</Txt>
                    {activeCount ? (
                        <Pressable onPress={clearFilters} hitSlop={10}>
                            <Txt variant="smallStrong" color={colors.ink2}>Reset</Txt>
                        </Pressable>
                    ) : null}
                </View>
                {/* Sized to the screen so the "Show quests" button stays visible on small phones and with large text. */}
                <ScrollView style={{maxHeight: Math.min(460, windowHeight * 0.55)}} contentContainerStyle={{gap: 18}}
                            testID="filter-scroll">
                    <View style={{gap: 8}}>
                        <SectionHead title="Journey"
                                     note={selectedJourneys.size ? `${selectedJourneys.size} selected` : "None"}/>
                        <SearchField value={journeyQuery} onChangeText={setJourneyQuery}
                                     onClear={() => setJourneyQuery("")} placeholder="Search journeys"
                                     active={!!journeyNeedle} clearTestID="clear-journey-search"
                                     accessibilityLabel="Search journeys"/>
                        <View style={{flexDirection: "row", alignItems: "center"}}>
                            <Txt variant="caption" color={colors.muted} style={{flex: 1}} testID="journey-filter-count">
                                {journeyNeedle || selectedOnlyActive
                                    ? `${visibleJourneys.length} of ${journeys.length}`
                                    : `${journeys.length} ${journeys.length === 1 ? "journey" : "journeys"}`}
                            </Txt>
                            {selectedJourneys.size > 0 ? (
                                <Pressable onPress={() => setSelectedOnly((on) => !on)} hitSlop={8}
                                           testID="journey-filter-selected-only">
                                    <Txt variant="smallStrong" color={colors.ink2}>
                                        {selectedOnlyActive ? "Show all" : "Show selected"}
                                    </Txt>
                                </Pressable>
                            ) : null}
                        </View>
                        {visibleJourneys.length === 0 ? (
                            <Txt variant="small" color={colors.ink2} testID="journey-filter-empty">
                                {journeyNeedle ? "No journeys match" : "No journeys"}
                            </Txt>
                        ) : (
                            <FlatList
                                data={visibleJourneys}
                                keyExtractor={(j) => String(j.id)}
                                extraData={selectedJourneys}
                                nestedScrollEnabled
                                keyboardShouldPersistTaps="handled"
                                initialNumToRender={12}
                                maxToRenderPerBatch={16}
                                windowSize={5}
                                testID="filter-journeys-scroll"
                                style={{
                                    height: Math.min(Math.max(visibleJourneys.length, 1) * 44, 220),
                                    flexGrow: 0,
                                }}
                                renderItem={({item}) => (
                                    <View style={{alignItems: "flex-start", justifyContent: "center", minHeight: 44}}>
                                        <Chip small label={shortJourneyName(item.name)} dot={categoryForJourney(item.name)}
                                              selected={selectedJourneys.has(item.id)}
                                              onPress={() => toggleJourney(item.id)}/>
                                    </View>
                                )}
                            />
                        )}
                        {showOther ? (
                            <View style={{alignItems: "flex-start"}}>
                                <Chip small label="Other quests" selected={selectedJourneys.has(OTHER)}
                                      onPress={() => toggleJourney(OTHER)}/>
                            </View>
                        ) : null}
                    </View>
                    <View>
                        <SectionHead title="Time" note={times.size ? `${times.size} selected` : "None"}/>
                        <View style={{flexDirection: "row", flexWrap: "wrap", gap: 8}}>
                            {TIME_BUCKETS.map((b) => (
                                <Chip key={b.id} small label={b.label.replace("-", "–")} selected={times.has(b.id)}
                                      testID={`filter-time-${b.id}`} onPress={() => setTimes(toggleIn(times, b.id))}/>
                            ))}
                        </View>
                    </View>
                    <View>
                        <SectionHead title="Difficulty"
                                     note={difficulties.size ? `${difficulties.size} selected` : "None"}/>
                        <View style={{flexDirection: "row", flexWrap: "wrap", gap: 8}}>
                            {DIFFICULTY_BUCKETS.map((b) => (
                                <Chip key={b.id} small label={b.label} selected={difficulties.has(b.id)}
                                      testID={`filter-difficulty-${b.id}`}
                                      onPress={() => setDifficulties(toggleIn(difficulties, b.id))}/>
                            ))}
                        </View>
                    </View>
                    <View>
                        <SectionHead title="Recently completed" note="Choose one"/>
                        <View style={{flexDirection: "row", flexWrap: "wrap", gap: 8}}>
                            {RECENT_OPTIONS.map((b) => (
                                <Chip key={b.id} small label={b.label} selected={recent.has(b.id)}
                                      accessibilityRole="radio" testID={`filter-recent-${b.id}`}
                                      onPress={() => setRecent(recent.has(b.id) ? new Set() : new Set([b.id]))}/>
                            ))}
                        </View>
                    </View>
                </ScrollView>
                <Button title={`Show ${sheetResults} ${sheetResults === 1 ? "quest" : "quests"}`}
                        onPress={closeFilter}/>
            </Sheet>

            <Sheet visible={!!options} onClose={() => setOptions(null)} gap={6}>
                {options ? (
                    <>
                        <View style={{flexDirection: "row", alignItems: "center", gap: 14, paddingBottom: 10}}>
                            <Illustration name={categoryForQuest(options, journeyMap)} width={52} height={52} radius={14}/>
                            <View style={{flex: 1}}>
                                <Txt variant="cardTitle">{options.name}</Txt>
                                <Txt variant="caption" color={colors.ink2}>{questMeta(options, journeyMap)}</Txt>
                            </View>
                        </View>
                        <Divider/>
                        {[
                            // Purchased quests can only be started: no sharing, favourites or hiding (as before).
                            {icon: "play", title: "Start quest", run: () => {
                                const q = options;
                                setOptions(null);
                                openQuest(q);
                            }},
                            {icon: "paper-plane-tilt", title: "Share with a buddy", run: () => {
                                setShareQuest(options);
                                setOptions(null);
                            }},
                            {icon: "heart", title: options.is_playlist === true || options.is_playlist === "True"
                                    ? "Remove from favourites" : "Add to favourites",
                                run: () => toggleFavourite(options)},
                            {icon: "eye-slash", title: "Hide this quest",
                                subtitle: "It moves to Hidden quests. Restore it any time.", run: () => {
                                    const q = options;
                                    setOptions(null);
                                    // Let the options sheet finish closing before the next sheet opens.
                                    setTimeout(() => setConfirmHide(q), 350);
                                }},
                        ].filter((a, i) => i === 0 || !isPurchased(options)).map((a) => (
                            <Pressable key={a.title} onPress={a.run}
                                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 14,
                                           paddingVertical: 10, opacity: pressed ? 0.6 : 1})}>
                                <IconWell icon={a.icon}/>
                                <View style={{flex: 1}}>
                                    <Txt variant="bodyStrong">{a.title}</Txt>
                                    {a.subtitle ? <Txt variant="caption" color={colors.ink2}>{a.subtitle}</Txt> : null}
                                </View>
                            </Pressable>
                        ))}
                        <Button variant="secondary" title="Cancel" style={{marginTop: 8}} onPress={() => setOptions(null)}/>
                    </>
                ) : null}
            </Sheet>

            <ChatSelectModal
                visible={!!shareQuest}
                setVisible={(v) => !v && setShareQuest(null)}
                title="Who would you like to share this quest with?"
                onPressChatRoom={async (chat) => {
                    const q = shareQuest;
                    setShareQuest(null);
                    if (q && await context.sendSharedQuestMessage(chat.chat_id, q.id)) showToast("Shared with your buddy");
                }}
            />
            <Sheet visible={!!confirmHide} onClose={() => setConfirmHide(null)} gap={10}>
                <Txt variant="heading">Move to Hidden?</Txt>
                <Txt variant="small" color={colors.ink2}>
                    It won’t appear in your quests. You can restore it any time from Hidden quests.
                </Txt>
                <View style={{height: 6}}/>
                <Button title="Hide quest" onPress={hide} testID="confirm-hide-quest"/>
                <Button title="Cancel" variant="ghost" onPress={() => setConfirmHide(null)}/>
            </Sheet>
            <Toast visible={!!toast} text={toast || ""} action={toastAction}
                   duration={toast?.startsWith("You can also find") ? 4000 : undefined}
                   onHide={() => {
                       setToast(null);
                       setToastAction(null);
                   }}/>
        </Screen>
    );
};

export default ExploreScreen;
