import React from "react";
import {
    StyleSheet,
    View,
    FlatList,
    SafeAreaView,
    Text
} from "react-native";
import {Title, Snackbar} from "react-native-paper";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import JourneyCard from "../components/JourneyCard";

export default class FavouriteJourneys extends React.Component {
    static contextType = NetworkContext;

    openJourneyDetails = (item) => {
        this.props.navigation.navigate("Journey Details", {journey: item});
    };

    componentDidMount = async () => {
        this._unsubscribe = this.props.navigation.addListener("focus", () => {
            // Refresh when screen comes into focus
            if (this.props.refreshJourneys) {
                this.props.refreshJourneys();
            }
        });
    };

    componentWillUnmount() {
        if (this._unsubscribe) {
            this._unsubscribe();
        }
    }

    renderItem = ({item}) => (
        <JourneyCard
            item={item}
            handleJourneyTap={this.openJourneyDetails}
            isLiked={true}
            isUserCreated={item.is_user_journey}
            getFavouriteJourneys={this.props.getFavouriteJourneys}
        />
    )

    render() {
        // Use journeys prop if available, otherwise fall back to playlistQuests for backward compatibility
        const journeys = this.props.journeys || this.props.playlistQuests || [];

        return (
            <ThemeContext.Consumer>
                {(themeContext) => {
                    const theme = themeContext.currentTheme;

                    const styles = StyleSheet.create({
                        linearGradient: {
                            flex: 1,
                            alignItems: "center",
                        },
                        container: {
                            flex: 1,
                            alignItems: "center",
                            backgroundColor: theme.background,
                        },
                    });

                    const MIStyles = StyleSheet.create({
                        MIContainer: {
                            flex: 1,
                            alignItems: "center",
                            backgroundColor: "transparent",
                        },
                    });

                    const QuestListStyles = StyleSheet.create({
                        title: {
                            color: theme.headerTitle,
                            fontSize: 25,
                            fontWeight: "500",
                            marginTop: 10,
                            margin: 5,
                            alignSelf: "center",
                            textAlign: "center",
                        },
                        title1: {
                            color: theme.text,
                            fontSize: 16,
                            margin: 5,
                            marginHorizontal: 40,
                            alignSelf: "center",
                            textAlign: "center",
                        },
                        title2: {
                            color: "#561d70",
                            fontSize: 15,
                            marginTop: 20,
                            margin: 10,
                            alignSelf: "center",
                            textAlign: "center",
                        }
                    });

                    return (
                        <SafeAreaView style={styles.container}>
                            {journeys.length === 0 ? (
                                <View style={{marginTop: 50}}>
                                    <Title style={QuestListStyles.title}>Favourite
                                        Journeys</Title>
                                    <Text style={QuestListStyles.title1}>
                                        This is your own personalized list of
                                        journeys.
                                    </Text>
                                    <Text style={QuestListStyles.title1}>
                                        To add a journey to your favourites,
                                        simply tap the heart button on any quest
                                        you come across.
                                    </Text>
                                </View>
                            ) : (
                                <View style={MIStyles.MIContainer}>
                                    <FlatList
                                        nestedScrollEnabled
                                        data={journeys}
                                        keyExtractor={(item) => item.id ? item.id.toString() : item.name}
                                        renderItem={this.renderItem}
                                        style={{paddingTop: 10}}
                                    />
                                </View>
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