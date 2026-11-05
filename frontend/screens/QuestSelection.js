import React from "react";
import {
    StyleSheet,
    View,
    FlatList,
    SafeAreaView,
    Text,
    TextInput,
    TouchableOpacity
} from "react-native";
import {Snackbar, Button} from "react-native-paper";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import QuestCard from "../components/QuestCard";
import {Ionicons} from "@expo/vector-icons";


export default class QuestSelection extends React.Component {
    static contextType = NetworkContext;

    state = {
        selectedQuests: [],
        searchQuery: "",
        filteredQuests: [],
        allQuests: [],
        isLoading: true
    };

    componentDidMount = async () => {
        await this.fetchQuests();
        this._unsubscribe = this.props.navigation.addListener("focus", () => {
            this.fetchQuests();
        });
    };

    componentWillUnmount() {
        if (this._unsubscribe) {
            this._unsubscribe();
        }
    }

    fetchQuests = async () => {
        try {
            this.setState({isLoading: true});
            const featuredQuests = await this.context.getFeaturedQuests();
            this.setState({
                allQuests: featuredQuests || [],
                filteredQuests: featuredQuests || [],
                isLoading: false
            });
        } catch (error) {
            console.error("Failed to fetch quests:", error);
            this.setState({
                allQuests: [],
                filteredQuests: [],
                isLoading: false
            });
        }
    };

    toggleQuestSelection = (quest) => {
        this.setState(prevState => {
            const isSelected = prevState.selectedQuests.some(q => q.id === quest.id);
            let newSelectedQuests;
            if (isSelected) {
                newSelectedQuests = prevState.selectedQuests.filter(q => q.id !== quest.id);
            } else {
                newSelectedQuests = [...prevState.selectedQuests, quest];
            }
            return {selectedQuests: newSelectedQuests};
        });
    };

    handleSearch = (query) => {
        this.setState({searchQuery: query});
        const {allQuests} = this.state;
        if (query.trim() === "") {
            this.setState({filteredQuests: allQuests});
        } else {
            const filtered = allQuests.filter(quest =>
                quest.name.toLowerCase().includes(query.toLowerCase()) ||
                (quest.description && quest.description.toLowerCase().includes(query.toLowerCase()))
            );
            this.setState({filteredQuests: filtered});
        }
    };

    handleConfirmSelection = () => {
        const {selectedQuests} = this.state;
        const {route, navigation} = this.props;
        if (route.params?.onQuestsSelected) {
            route.params.onQuestsSelected(selectedQuests);
        }
        navigation.goBack();
    };

    render() {
        const {
            selectedQuests,
            searchQuery,
            filteredQuests,
            isLoading
        } = this.state;
        // ChatGPT was used to help with creating this quest selection page UI
        return (
            <ThemeContext.Consumer>
                {(themeContext) => {
                    const theme = themeContext.currentTheme;
                    const styles = StyleSheet.create({
                        container: {
                            flex: 1,
                            backgroundColor: theme.background,
                        },
                        header: {
                            paddingHorizontal: 16,
                            paddingBottom: 4,
                            backgroundColor: theme.background,
                            borderBottomWidth: 1,
                            borderBottomColor: theme.tabBarBorder,
                        },
                        searchContainer: {
                            flexDirection: "row",
                            alignItems: "center",
                            backgroundColor: theme.cardBackground,
                            borderRadius: 10,
                            paddingHorizontal: 12,
                            marginBottom: 4,
                        },
                        searchInput: {
                            flex: 1,
                            padding: 12,
                            color: theme.text,
                            fontSize: 16,
                        },
                        selectionInfo: {
                            flexDirection: "row",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: 8,
                        },
                        selectedCount: {
                            color: theme.text,
                            fontSize: 16,
                            fontWeight: "500",
                        },
                        confirmButton: {
                            backgroundColor: theme.headerTitle,
                            borderRadius: 25,
                        },
                        confirmButtonText: {
                            color: theme.background,
                            fontWeight: "bold",
                        },
                        selectionIndicator: {
                            position: "absolute",
                            bottom: 18,
                            left: 20,
                            zIndex: 10,
                            backgroundColor: theme.cardBackground,
                            borderRadius: 8,
                            padding: 6,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 6,
                        },
                        checkboxLabel: {
                            fontSize: 14,
                            fontWeight: "bold",
                            color: theme.text,
                        },
                        emptyState: {
                            flex: 1,
                            justifyContent: "center",
                            alignItems: "center",
                            padding: 20,
                        },
                        emptyText: {
                            color: theme.text,
                            fontSize: 16,
                            textAlign: "center",
                            marginTop: 10,
                        },
                        loadingContainer: {
                            flex: 1,
                            justifyContent: "center",
                            alignItems: "center",
                        },
                        loadingText: {
                            color: theme.text,
                            fontSize: 16,
                            marginTop: 10,
                        },
                    });

                    const renderItem = ({item}) => (
                        <View>
                            <QuestCard
                                item={item}
                                index={1}
                                handleJourneyTap={() => {
                                    this.props.navigation.navigate("View Quest", {
                                        quest: item,
                                        journey: null
                                    });
                                }}
                                setSnackbarText={this.props.setSnackbarText}
                                setSnackbarVisible={this.props.setSnackbarVisible}
                                isPlaylist={true}
                                getPlaylistQuests={this.fetchQuests}
                                viewingOnly={true}
                            />
                            <TouchableOpacity
                                style={styles.selectionIndicator}
                                onPress={() => this.toggleQuestSelection(item)}
                                accessibilityRole="checkbox"
                                accessibilityLabel={`Select quest: ${item.name}`}
                                accessibilityState={{checked: this.state.selectedQuests.some(q => q.id === item.id)}}
                            >
                                <Ionicons
                                    name={this.state.selectedQuests.some(q => q.id === item.id) ? "checkbox" : "checkbox-outline"}
                                    accessible={false}
                                    accessibilityElementsHidden
                                    importantForAccessibility="no"
                                    size={32}
                                    color={this.state.selectedQuests.some(q => q.id === item.id) ? theme.headerTitle : theme.text}
                                />
                                <Text style={styles.checkboxLabel}>
                                    {this.state.selectedQuests.some(q => q.id === item.id) ? "Selected" : "Select"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    );

                    return (
                        <SafeAreaView style={styles.container}>
                            <View style={styles.header}>
                                <View style={styles.searchContainer}>
                                    <Ionicons name="search" size={20}
                                              accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                              color={theme.text + "99"}/>
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder="Search quests..."
                                        accessibilityLabel="Search quests"
                                        placeholderTextColor={theme.text + "99"}
                                        value={searchQuery}
                                        onChangeText={this.handleSearch}
                                        selectionColor={theme.headerTitle}
                                    />
                                </View>

                                <View style={styles.selectionInfo}>
                                    <Text style={styles.selectedCount}>
                                        {selectedQuests.length} quest{selectedQuests.length !== 1 ? 's' : ''} selected
                                    </Text>
                                    <Button
                                        mode="contained"
                                        style={styles.confirmButton}
                                        labelStyle={styles.confirmButtonText}
                                        onPress={this.handleConfirmSelection}
                                        disabled={selectedQuests.length === 0}
                                    >
                                        Confirm Selection
                                    </Button>
                                </View>
                            </View>

                            {isLoading ? (
                                <View style={styles.loadingContainer}>
                                    <Ionicons name="hourglass-outline" size={64}
                                              accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                              color={theme.text + "99"}/>
                                    <Text style={styles.loadingText}>Loading
                                        quests...</Text>
                                </View>
                            ) : (
                                filteredQuests.length === 0 ? (
                                    <View style={styles.emptyState}>
                                        <Ionicons name="search-outline"
                                                  accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                                                  size={64}
                                                  color={theme.text + "99"}/>
                                        <Text style={styles.emptyText}>
                                            {searchQuery ? "No quests found matching your search" : "No quests available"}
                                        </Text>
                                    </View>
                                ) : (
                                    <FlatList
                                        data={filteredQuests}
                                        keyExtractor={(item) => item.id?.toString() || item.name}
                                        renderItem={renderItem}
                                        contentContainerStyle={{paddingBottom: 20}}
                                        showsVerticalScrollIndicator={false}
                                    />
                                )
                            )}
                            <Snackbar
                                visible={this.props.snackbarVisible}
                                onDismiss={() => this.props.setSnackbarVisible(false)}
                                action={{
                                    label: 'Dismiss',
                                    onPress: () => this.props.setSnackbarVisible(false),
                                }}
                            >
                                {this.props.snackbarText}
                            </Snackbar>
                        </SafeAreaView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}