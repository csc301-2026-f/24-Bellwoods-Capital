import React from "react";
import {
    StyleSheet,
    View,
    FlatList,
    SafeAreaView,
    TextInput,
    TouchableOpacity,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import {Snackbar} from "react-native-paper";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import QuestCard from "../components/QuestCard";
import HideQuestConfirmation from "../components/HideQuestConfirmation";
import FilterSection, {FilterSectionHeader} from "../components/FilterSection";
import {TIME_BUCKETS, matchesTime} from "./filters/timeFilter";
import {DIFFICULTY_BUCKETS, matchesDifficulty} from "./filters/difficultyFilter";
import {RECENT_OPTIONS, buildLastCompleted, matchesRecent} from "./filters/recentFilter";
import {Text, Modal, ScrollView, Dimensions} from "react-native";

export default class FeaturedQuests extends React.Component {
    static contextType = NetworkContext;

    state = {
        searchQuery: "",
        filterModalVisible: false,
        allJourneys: this.props.allJourneys,
        selectedJourneys: new Set(),
        questToHide: null,
        undoableHiddenQuest: null,
        undoableHiddenIndex: null,
        selectedTimes: new Set(),
        selectedDifficulties: new Set(),
        selectedRecent: new Set(),
        lastCompleted: new Map(),
        selectedOthers: false,
    };

    hideInProgress = false;
    undoInProgress = false;

    componentDidMount = async () => {
        this.loadLastCompleted();
        this._unsubscribe = this.props.navigation.addListener("focus", () => {
           this.setState({ allJourneys: this.context.journeys });
           this.loadLastCompleted();
        });
        this._unsubscribeBlur = this.props.navigation.addListener("blur", () => {
        this.dismissHideConfirmation();
        this.dismissUndoPrompt();
        });
    };

    // Loads when each quest was last completed, for the "Recently completed" filter
    loadLastCompleted = async () => {
        if (!this.context || typeof this.context.fetchQuestHistory !== "function") return;
        const history = await this.context.fetchQuestHistory();
        if (history === null || history === undefined) return; // fetch failed: keep what we had
        this.setState({lastCompleted: buildLastCompleted(history)});
    };

    // Single-select: tapping a chip selects only it, tapping it again turns it off
    selectRecent = (id) => {
        this.setState((prevState) => ({
            selectedRecent: prevState.selectedRecent.has(id) ? new Set() : new Set([id]),
        }));
    };

    componentWillUnmount() {
        this._unsubscribe && this._unsubscribe();
        this._unsubscribeBlur && this._unsubscribeBlur();
    }

    // Toggle a journey checkbox.
    toggleJourneySelection = (journeyId) => {
        this.setState((prevState) => {
            const selected = new Set(prevState.selectedJourneys);
            if (selected.has(journeyId)) {
                selected.delete(journeyId);
            } else {
                selected.add(journeyId);
            }
            return {selectedJourneys: selected};
        });
    };

    // Toggles one option id in a Set held in state (used by the Time and Difficulty sections)
    toggleSelection = (stateKey, id) => {
        this.setState((prevState) => {
            const selected = new Set(prevState[stateKey]);
            if (selected.has(id)) {
                selected.delete(id);
            } else {
                selected.add(id);
            }
            return {[stateKey]: selected};
        });
    };


    // Toggle the Others checkbox.
    toggleOthersSelection = () => {
        this.setState((prevState) => ({
            selectedOthers: !prevState.selectedOthers,
        }));
    };

    // Render a checkbox for each journey.
    renderJourneys = (theme) => (
        <>
            {this.state.allJourneys.map((journey) => (
                <TouchableOpacity
                    key={journey.id}
                    onPress={() => this.toggleJourneySelection(journey.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{checked: this.state.selectedJourneys.has(journey.id)}}
                    style={{
                        padding: 7,
                        borderBottomColor: "#ddd",
                        flexDirection: "row",
                        alignItems: "center",
                    }}
                >
                    <View style={{
                        flexDirection: "row",
                        alignItems: "center",
                        flex: 1,
                    }}>
                        <Icon
                            accessible={false}
                            accessibilityElementsHidden
                            importantForAccessibility="no"
                            name={
                                this.state.selectedJourneys.has(journey.id)
                                    ? "checkbox-marked"
                                    : "checkbox-blank-outline"
                            }
                            size={24}
                            color={theme.text}
                            style={{marginRight: 8}}
                        />
                        <Text
                            style={{
                                fontSize: 16,
                                flex: 1,
                                color: theme.text,
                            }}
                        >
                            {journey.name}
                        </Text>
                    </View>
                </TouchableOpacity>
            ))}
        </>
    );

    // Render the Others checkbox.
    renderOthers = (theme) => (
        <TouchableOpacity
            onPress={this.toggleOthersSelection}
            accessibilityRole="checkbox"
            accessibilityState={{checked: this.state.selectedOthers}}
            style={{
                padding: 7,
                borderBottomColor: "#ddd",
                flexDirection: "row",
                alignItems: "center",
            }}
        >
            <View style={{flexDirection: "row", alignItems: "center", flex: 1}}>
                <Icon
                    accessible={false}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={
                        this.state.selectedOthers
                            ? "checkbox-marked"
                            : "checkbox-blank-outline"
                    }
                    size={24}
                    color={theme.text}
                    style={{marginRight: 8}}
                />
                <Text style={{fontSize: 16, flex: 1, color: theme.text}}>
                    Others
                </Text>
            </View>
        </TouchableOpacity>
    );

    // after the 'Filter' button is pressed
    applyFilter = () => {
        this.setState(
            {
                filterModalVisible: false,
            },
            () => {
            }
        );
    };

    // Clear all filter selections.
    resetFilter = () => {
        this.setState({
            selectedJourneys: new Set(),
            selectedOthers: false,
            selectedTimes: new Set(),
            selectedDifficulties: new Set(),
            selectedRecent: new Set(),
        });
    };

    handleSearch = (query) => {
        this.setState({
            searchQuery: query,
        });
    };

    setFilterModalVisible = (visible) => {
        this.setState({
            filterModalVisible: visible,
        });
    };

    //used during seraching/filtering, function used to filter the quest as what is searched/filtered.
    searchFilterQuests = () => {
        const {
            searchQuery,
            allJourneys,
            selectedJourneys,
            selectedOthers,
            selectedTimes,
            selectedDifficulties,
            selectedRecent,
            lastCompleted,
        } = this.state;
        let filteredQuests = this.props.allQuests;

        // Filter quests by search query if there is one
        if (searchQuery && searchQuery.trim() !== "") {
            filteredQuests = filteredQuests.filter((quest) =>
                quest.name.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }
        // If there are selected journeys, filter quests by the selected journeys' quest IDs
        if (selectedJourneys.size > 0 || selectedOthers) {
            const selectedQuestIds = new Set();
            allJourneys.forEach((journey) => {
                if (selectedJourneys.has(journey.id)) {
                    journey.quests.forEach((quest) => {
                        selectedQuestIds.add(quest.id);
                    });
                }
            });

            if (selectedOthers) {
                // Collect quests linked to any predefined journey.
                const allJourneyQuestIds = new Set();
                allJourneys.forEach((journey) => {
                    journey.quests.forEach((quest) => allJourneyQuestIds.add(quest.id));
                });

                // Include quests not linked to any predefined journey.
                this.props.allQuests.forEach((quest) => {
                    if (!quest.is_unlocked && !allJourneyQuestIds.has(quest.id)) {
                        selectedQuestIds.add(quest.id);
                    }
                });
            }

            filteredQuests = filteredQuests.filter((quest) =>
                quest.is_unlocked ? selectedOthers : selectedQuestIds.has(quest.id)
            );
        }

        // Time and Difficulty: OR within a section, AND with the other sections
        filteredQuests = filteredQuests.filter(
            (quest) =>
                matchesTime(quest, selectedTimes) &&
                matchesDifficulty(quest, selectedDifficulties) &&
                matchesRecent(quest, selectedRecent, lastCompleted)
        );

        return filteredQuests;
    };

    handleHideQuest = (quest) => {
        if (this.hideInProgress) return;
        this.setState({questToHide: quest});
    };

    dismissHideConfirmation = () => {
        this.setState({questToHide: null});
    };

    confirmHideQuest = async () => {
        const {questToHide} = this.state;
        if (!questToHide || this.hideInProgress) return;
        this.hideInProgress = true;
        this.dismissHideConfirmation();
        const originalIndex = this.props.allQuests.findIndex(
            (quest) => !quest.is_unlocked && quest.id === questToHide.id
        );
        try {
            const result = await this.context.hideQuest(questToHide.id);
            if (result) {
                this.setState({undoableHiddenQuest:questToHide, undoableHiddenIndex: originalIndex});
            }
        } finally {
            this.hideInProgress = false;
        }
    };

    undoHideQuest = async (quest) => {
        if (!quest || this.undoInProgress) {
            return;
        }
        this.undoInProgress = true;
        const {undoableHiddenIndex} = this.state;
        this.setState({undoableHiddenQuest: null, undoableHiddenIndex: null});
        try {
            const result = await this.context.unhideQuest(quest.id);
            if (result) {
                this.context.insertHiddenQuestInPlace(quest, undoableHiddenIndex);
            }
        } finally {
            this.undoInProgress = false;
        }
    };

    dismissUndoPrompt = async () => {
        this.setState({undoableHiddenQuest: null, undoableHiddenIndex: null});
    };

    renderItem = ({item}) => {
        return (
            <QuestCard
                item={item}
                index={1}
                handleJourneyTap={() => {
                    this.props.navigation.navigate("Quest Details", {
                        quest: item,
                        journey: null,
                    });
                }}
                setSnackbarText={this.props.setSnackbarText}
                setSnackbarVisible={this.props.setSnackbarVisible}
                isPlaylist={item.is_playlist}
                onHide={this.handleHideQuest}
            />
        );
    };

    render() {
        const filteredQuests = this.searchFilterQuests();
        const {filterModalVisible, allJourneys, questToHide, undoableHiddenQuest} = this.state;
        // Size caps for the filter popup: about two rows of chips per section at default text size.
        const windowHeight = Dimensions.get("window").height;
        const sectionMaxHeight = windowHeight * 0.1;

        return (
            <ThemeContext.Consumer>
                {(themeContext) => {
                    const theme = themeContext.currentTheme;

                    const styles = StyleSheet.create({
                        searchContainer: {
                            flexDirection: "row",
                            alignItems: "center",
                            backgroundColor: theme.cardBackground,
                            borderRadius: 10,
                            margin: 10,
                            paddingHorizontal: 10,
                        },
                        searchInput: {
                            flex: 1,
                            padding: 10,
                            color: theme.text,
                        },
                        filterButton: {
                            padding: 10,
                        },
                        modalOverlay: {
                            flex: 1,
                            justifyContent: "center",
                            alignItems: "center",
                            backgroundColor: "rgba(0, 0, 0, 0.5)",
                        },
                        modalContent: {
                            backgroundColor: theme.progressCardBackground,
                            borderRadius: 20,
                            padding: 20,
                            alignItems: "center",
                            shadowColor: "#000",
                            shadowOffset: {
                                width: 0,
                                height: 2,
                            },
                            shadowOpacity: 0.25,
                            shadowRadius: 4,
                            elevation: 5,
                            width: "80%",
                            maxHeight: "90%",
                        },
                        modalHeading: {
                            fontSize: 24,
                            fontWeight: "bold",
                            color: theme.headerTitle,
                            marginBottom: 15,
                        },
                        modalButton: {
                            marginTop: 10,
                            backgroundColor: theme.headerTitle,
                            borderRadius: 5,
                            padding: 10,
                            elevation: 2,
                        },
                        modalButtonText: {
                            color: theme.background,
                            fontWeight: "bold",
                            textAlign: "center",
                        },
                        linearGradient: {
                            flex: 1,
                            alignItems: "center",
                        },
                        title: {
                            marginRight: 20,
                            marginTop: 5,
                            fontSize: 18,
                            color: "#561d70",
                            fontWeight: "bold",
                        },
                        paragraph: {
                            color: "black",
                            fontSize: 12,
                        },
                        backButtonText: {
                            color: "white",
                            fontSize: 15,
                        },
                        play: {
                            opacity: 0.8,
                            position: "absolute",
                            top: 35,
                            left: 185,
                            backgroundColor: "transparent",
                            color: "white",
                        },
                        container: {
                            flex: 1,
                            alignItems: "center",
                            backgroundColor: theme.background,
                        },
                        image: {
                            width: 425,
                            height: 150,
                            resizeMode: "stretch",
                        },
                        journeyButton: {
                            width: 200,
                            marginRight: 40,
                            marginLeft: 40,
                            marginTop: 10,
                            paddingTop: 10,
                            paddingBottom: 10,
                            backgroundColor: "transparent",
                            borderRadius: 30,
                            borderColor: "#fff",
                            alignItems: "center",
                        },
                        backButton: {
                            width: 200,
                            marginRight: 40,
                            marginLeft: 40,
                            marginTop: 2,
                            marginBottom: 2,
                            paddingTop: 10,
                            paddingBottom: 10,
                            backgroundColor: "transparent",
                            borderRadius: 30,
                            borderWidth: 1,
                            borderColor: "#fff",
                            alignItems: "center",
                        },
                        centerView: {
                            width: "100%",
                            height: "100%",
                            justifyContent: "center",
                            alignItems: "center",
                        },
                        scrollView: {
                            flex: 9,
                            flexDirection: "column",
                            width: "100%",
                        },
                        scrollContents: {
                            alignItems: "center",
                        },
                        heading: {
                            fontSize: 32,
                            color: "#6A8099",
                            textAlign: "center",
                            fontWeight: "bold",
                            margin: 15,
                        },
                        heading2: {
                            fontSize: 16,
                            color: "#7E6847",
                            textAlign: "center",
                        },
                        text: {
                            fontSize: 16,
                            color: "#27214D",
                            textAlign: "center",
                            margin: 2,
                        },
                    });

                    const MIStyles = StyleSheet.create({
                        MIContainer: {
                            flex: 1,
                            alignItems: "center",
                            backgroundColor: "transparent",
                        },
                        MITextContainer: {
                            marginHorizontal: 10,
                            marginTop: 10,
                        },
                        MIDescriptionText: {
                            fontSize: 20,
                            textAlign: "center",
                        },
                        MIPicture: {
                            width: "100%",
                            height: 200,
                        },
                        MIPictureContainer: {
                            flexDirection: "row",
                            justifyContent: "center",
                            margin: 10,
                        },
                        MIButtonContainer: {
                            marginBottom: 15,
                            flex: 1,
                            justifyContent: "flex-end",
                        },
                        MIButton: {
                            borderWidth: 1,
                            borderRadius: 10,
                            borderColor: "blue",
                        },
                    });

                    const cardStyles = StyleSheet.create({
                        cardContainer: {
                            margin: 10,
                            marginHorizontal: 10,
                            padding: 10,
                            shadowRadius: 15,
                            backgroundColor: "#edf7f5",
                            elevation: 4,
                            minWidth: "90%",
                        },
                    });

                    // Check whether any filter option is selected.
                    const hasSelection =
                        this.state.selectedJourneys.size > 0 ||
                        this.state.selectedOthers ||
                        this.state.selectedTimes.size > 0 ||
                        this.state.selectedDifficulties.size > 0 ||
                        this.state.selectedRecent.size > 0;

                    return (
                        <SafeAreaView style={styles.container}>
                            <View style={styles.searchContainer}>
                                <TextInput
                                    placeholder="Search Quests"
                                    accessibilityLabel="Search quests"
                                    placeholderTextColor={theme.text + "99"}
                                    style={styles.searchInput}
                                    onChangeText={this.handleSearch}
                                    value={this.state.searchQuery}
                                    selectTextOnFocus={true}
                                    selectionColor={theme.headerTitle}
                                />

                                {/* Show the clear button when the search has text. */}
                                {this.state.searchQuery.length > 0 &&(
                                    <TouchableOpacity
                                        style={styles.filterButton}
                                        onPress={() => this.handleSearch("")}
                                        testID="clear-search"
                                        accessibilityRole="button"
                                        accessibilityLabel="Clear quest search"
                                    >
                                        <Icon accessible={false} accessibilityElementsHidden importantForAccessibility="no" name="close-circle" size={22} color={theme.text}/>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                    style={styles.filterButton}
                                    onPress={() => this.setFilterModalVisible(true)}
                                    testID="filter-icon"
                                    accessibilityRole="button"
                                    accessibilityLabel="Filter quests"
                                >
                                    <Icon accessible={false} accessibilityElementsHidden importantForAccessibility="no" name="filter-variant" size={24} color={theme.text}/>
                                </TouchableOpacity>
                            </View>
                            <Modal
                                animationType="slide"
                                transparent={true}
                                visible={filterModalVisible}
                                onRequestClose={() => {
                                    this.setFilterModalVisible(!filterModalVisible);
                                }}
                            >
                                <View style={styles.modalOverlay}>
                                    <View accessibilityViewIsModal style={styles.modalContent}>
                                        <Text accessibilityRole="header" style={styles.modalHeading}>Filter Quests</Text>

                                        {/* Journeys heading, styled like the other sections; Others counts as one selection. */}
                                        <View style={{width: "100%"}}>
                                            <FilterSectionHeader
                                                title="Journeys"
                                                count={this.state.selectedJourneys.size + (this.state.selectedOthers ? 1 : 0)}
                                                theme={theme}
                                            />
                                        </View>

                                        {/* Each section scrolls on its own, so nothing is cut off on short screens
                                            or with large text. Journeys can shrink, but never below its minimum. */}
                                        <ScrollView
                                            style={{
                                                width: "100%",
                                                flexGrow: 0,
                                                flexShrink: 1,
                                                maxHeight: windowHeight * 0.3,
                                                minHeight: windowHeight * 0.12,
                                            }}
                                            nestedScrollEnabled
                                            testID="filter-journeys-scroll"
                                        >
                                            {this.renderJourneys(theme)}
                                            {this.renderOthers(theme)}
                                        </ScrollView>

                                        <View style={{width: "100%", flexShrink: 0}}>
                                            <FilterSection
                                                title="Time"
                                                options={TIME_BUCKETS}
                                                selected={this.state.selectedTimes}
                                                onToggle={(id) => this.toggleSelection("selectedTimes", id)}
                                                theme={theme}
                                                testID="filter-time"
                                                maxHeight={sectionMaxHeight}
                                            />
                                            <FilterSection
                                                title="Difficulty"
                                                options={DIFFICULTY_BUCKETS}
                                                selected={this.state.selectedDifficulties}
                                                onToggle={(id) => this.toggleSelection("selectedDifficulties", id)}
                                                theme={theme}
                                                testID="filter-difficulty"
                                                maxHeight={sectionMaxHeight}
                                            />
                                            <FilterSection
                                                title="Recently completed"
                                                options={RECENT_OPTIONS}
                                                selected={this.state.selectedRecent}
                                                onToggle={this.selectRecent}
                                                theme={theme}
                                                testID="filter-recent"
                                                singleSelect
                                                maxHeight={sectionMaxHeight}
                                            />
                                        </View>

                                        {/* Filter and reset buttons. */}
                                        <View style={{flexDirection: "row", alignItems: "center", gap: 30}}>
                                            {/* Reset button. */}

                                            {hasSelection && (
                                                <TouchableOpacity 
                                                    style={[styles.modalButton, {backgroundColor: theme.cardBackground}]}
                                                    onPress={this.resetFilter}
                                                    accessibilityRole="button"
                                                >
                                                    <Text style={[styles.modalButtonText, {color: theme.text}]}>
                                                        Reset
                                                    </Text>
                                                </TouchableOpacity>
                                            )}
                                                
                                            {/* Filter/close button. */}
                                            <TouchableOpacity
                                                style={styles.modalButton}
                                                accessibilityRole="button"
                                                onPress={() => {
                                                    if (hasSelection) {
                                                        this.applyFilter();
                                                    } else {
                                                        this.setFilterModalVisible(!filterModalVisible);
                                                    }
                                                }}
                                            >
                                                <Text style={styles.modalButtonText}>
                                                    {hasSelection ? "Filter" : "Close"}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>

                                    </View>
                                </View>
                            </Modal>
                            <View style={MIStyles.MIContainer}>
                                <FlatList
                                    nestedScrollEnabled
                                    data={this.searchFilterQuests()}
                                    keyExtractor={(item) =>
                                        `${item.is_unlocked ? "locked" : "quest"}-${item.id}`
                                    }
                                    renderItem={this.renderItem}
                                />
                            </View>
                            <Snackbar
                                visible={this.props.snackbarVisible && !questToHide && !undoableHiddenQuest}
                                onDismiss={() => this.props.setSnackbarVisible(false)}
                                action={{
                                    label: "Dismiss",
                                    onPress: () => this.props.setSnackbarVisible(false),
                                }}
                            >
                                {this.props.snackbarText}
                            </Snackbar>
                            <HideQuestConfirmation
                                visible={questToHide !== null}
                                onDismiss={this.dismissHideConfirmation}
                                onConfirm={this.confirmHideQuest}
                            />
                            <Snackbar
                                visible={undoableHiddenQuest!=null}
                                duration={3000}
                                onDismiss={this.dismissUndoPrompt}
                                onIconPress={this.dismissUndoPrompt}
                                iconAccessibilityLabel="Dismiss"
                                action={{
                                    label: "Undo",
                                    onPress: () => this.undoHideQuest(undoableHiddenQuest),
                                }}
                            >
                                Quest has been Hidden
                            </Snackbar>
                        </SafeAreaView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}
