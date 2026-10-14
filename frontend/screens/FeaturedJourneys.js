import "react-native-gesture-handler";
import React from "react";
import {
    StyleSheet,
    View,
    SafeAreaView,
    FlatList,
    TextInput
} from "react-native";
import JourneyTreeComponent from "./journey_components/JourneyDetails";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {ActivityIndicator} from "react-native-paper";
import JourneyCard from "../components/JourneyCard";


export default class FeaturedJourneys extends React.Component {
    static contextType = NetworkContext;

    state = {
        // Create a list of all the journey icons to be displayed
        allJourneys: [],
        activeJourneys: [], // A list of active journeys
        showIcons: true, // If false, then show the journey tree
        selectedJourney: null, // This will be used to pass down what journey the user has selected
        showPopup: false, // This will determine whether we show the modal popup for JourneyPopupComponent
        streak: null, // Set after the first quest in a day is completed
        showStreak: true, // Determines whether we show the streak graphic
        isLoading: true,
        searchQuery: "",
    };

    getJourneys = async () => {
        this.setState({isLoading: true});
        await this.context.getFeaturedJourneys();
        this.setState({
            allJourneys: this.context.journeys,
            isLoading: false,
        });
    };

    getStreak = async () => {
        await this.context.getStreak();

        this.setState({
            streak: this.context.streak["streak"],
        });
    };
    openJourneyDetails = (item) => {
        this.props.navigation.navigate("Journey Details", {journey: item});
    }

    initializeJourneys = () => {
        if (!this.context.journeys || this.context.journeys.length === 0) {
            this.getJourneys();
        } else {
            this.setState({
                allJourneys: this.context.journeys,
                isLoading: false
            });
        }

        if (!this.context.streak) {
            this.getStreak();
        }
    };


    componentDidMount() {
        this._unsubscribe = this.props.navigation.addListener("focus", () => {
            this.initializeJourneys();
        });
        // Initialize the journeys and streak
        this.initializeJourneys();
    }

    renderItem = ({item}) => (
        <JourneyCard
            item={item}
            isLiked={item.is_playlist}
            handleJourneyTap={() => this.openJourneyDetails(item)}
        />
    );

    componentWillUnmount() {
        this._unsubscribe();
    }

    // This is when the user hits the back button on the JourneyTreeComponent
    handleBack = () => {
        this.setState({showIcons: true});
        this.setState({showPopup: false});
    };

    handleSearch = (query) => {
        this.setState({searchQuery: query});
    };

    getFilteredJourneys = () => {
        const {allJourneys, searchQuery} = this.state;

        if (!searchQuery || searchQuery.trim() === "") {
            return allJourneys;
        }

        return allJourneys.filter(journey =>
            journey.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
    };

    render() {
        const {showIcons, selectedJourney} = this.state;

        return (
            <ThemeContext.Consumer>
                {(themeContext) => {
                    const theme = themeContext.currentTheme;

                    const styles = StyleSheet.create({
                        container: {
                            flex: 1,
                            alignItems: "center",
                            backgroundColor: theme.background,
                        },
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
                    });
                    StyleSheet.create({
                        cardContainer: {
                            minWidth: "85%",
                            margin: 10,
                            padding: 10,
                            shadowRadius: 15,
                            backgroundColor: "#edf7f5",
                            elevation: 10,
                            borderRadius: 10,
                        },
                    });
                    // If showIcons is true, then show all the journey icons
                    if (showIcons) {
                        return (
                            <>
                                {this.state.isLoading ? (
                                    <SafeAreaView style={styles.container}>
                                        <View style={{marginTop: 50}}>
                                            <ActivityIndicator
                                                color={theme.headerTitle}/>
                                        </View>
                                    </SafeAreaView>
                                ) : (
                                    <SafeAreaView style={styles.container}>
                                        <View style={styles.searchContainer}>
                                            <TextInput
                                                placeholder="Search Journeys"
                                                placeholderTextColor={theme.text + "99"}
                                                style={styles.searchInput}
                                                onChangeText={this.handleSearch}
                                                value={this.state.searchQuery}
                                                selectTextOnFocus={true}
                                                selectionColor={theme.headerTitle}
                                            />
                                        </View>
                                        <FlatList
                                            nestedScrollEnabled
                                            data={this.getFilteredJourneys()}
                                            keyExtractor={(item) => item.name}
                                            renderItem={this.renderItem}
                                            style={{paddingBottom: 10}}
                                        />
                                    </SafeAreaView>
                                )}
                            </>
                        );
                    }
                    // If it is false, then we are showing the journey card
                    else {
                        return (
                            <JourneyTreeComponent
                                journey={selectedJourney}
                                navigation={this.props.navigation}
                                onBack={this.handleBack}
                            />
                        );
                    }
                }}
            </ThemeContext.Consumer>
        );
    }
}

// Journey Objects that will be used to get passed around
require("../assets/journey_icons/gratitude_icon.png");
require("../assets/journey_icons/exercise_icon.png");
require("../assets/journey_icons/kindness_icon.png");
require("../assets/journey_icons/mindfulness_icon.png");
require("../assets/journey_icons/optimism_icon.png");
require("../assets/journey_icons/productivity_icon.png");
require("../assets/journey_icons/relationships_icon.png");
require("../assets/journey_icons/sleep_icon.png");
