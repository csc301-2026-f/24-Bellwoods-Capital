import React from "react";
import {
    StyleSheet,
    View,
    FlatList,
    SafeAreaView,
    Text,
    TouchableOpacity,
    Dimensions
} from "react-native";
import { Title } from "react-native-paper";
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";
import JourneyCard from "../components/JourneyCard";

export default class UserJourneys extends React.Component {
    static contextType = NetworkContext;

    openJourneyDetails = (item) => {
        this.props.navigation.navigate("Journey Details", { journey: item });
    };

    componentDidMount = async () => {
        this._unsubscribe = this.props.navigation.addListener("focus", () => {});
    };

    render() {
        const { navigate } = this.props.navigation;

        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    const QuestListStyles = createQuestListStyles(currentTheme);

                    return (
                        <SafeAreaView style={styles.container}>
                            {(!this.props.journeys || this.props.journeys.length === 0) ? (
                                <View style={{ marginTop: 50 }}>
                                    <Title style={QuestListStyles.title}>Created Journeys</Title>
                                    <Text style={QuestListStyles.title1}>
                                        This is your personal space to let your creativity run wild with
                                        custom-made journeys.
                                    </Text>
                                </View>
                            ) : (
                                <SafeAreaView style={{ flex: 1, backgroundColor: "transparent" }}>
                                    <FlatList
                                        nestedScrollEnabled
                                        data={this.props.journeys}
                                        keyExtractor={(item) => item.id.toString()}
                                        renderItem={({ item }) => (
                                            <JourneyCard
                                                item={item}
                                                handleJourneyTap={this.openJourneyDetails}
                                                isLiked={item.is_favourite}
                                                isUserCreated={true}
                                                navigation={this.props.navigation} 
                                            />
                                        )}
                                        style={{ paddingTop: 10 }}
                                    />
                                </SafeAreaView>
                            )}

                            <TouchableOpacity
                                style={styles.createButton}
                                onPress={() => navigate("Create Journey")}
                            >
                                <Text style={styles.createButtonIcon}>+</Text>
                            </TouchableOpacity>
                        </SafeAreaView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            alignItems: "center",
            backgroundColor: theme.background,
        },
        createButton: {
            position: "absolute",
            bottom: 30,
            right: 30,
            width: 60,
            height: 60,
            borderRadius: 30,
            backgroundColor: theme.headerTitle,
            justifyContent: "center",
            alignItems: "center",
            elevation: 5,
            shadowColor: "#000",
            shadowOpacity: 0.3,
        },
        createButtonIcon: {
            color: theme.background,
            fontSize: 30,
            fontWeight: "bold",
        },
    });

const createQuestListStyles = (theme) =>
    StyleSheet.create({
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
    });
