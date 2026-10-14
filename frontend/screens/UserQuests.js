import React from "react";
import {
    StyleSheet,
    View,
    FlatList,
    SafeAreaView,
    Text,
    TouchableOpacity
} from "react-native";
import { Title, Snackbar } from "react-native-paper";
import { NetworkContext } from "../contexts/Networking";
import QuestCard from "../components/QuestCard";
import { ThemeContext } from "../contexts/ThemeContext";

export default class Playground extends React.Component {
    static contextType = NetworkContext;

    componentDidMount = async () => {
        this._unsubscribe = this.props.navigation.addListener("focus", () => {});
    };

    renderItem = ({ item }) => {
        return (
            <QuestCard
                item={item}
                index={1}
                handleJourneyTap={() =>
                    this.props.navigation.navigate("Quest Details", { quest: item, journey: null })
                }
                setSnackbarText={this.props.setSnackbarText}
                setSnackbarVisible={this.props.setSnackbarVisible}
                isUserQuest={true}
                isPlaylist={item.is_playlist}
                navigation={this.props.navigation} 
            />
        );
    };

    render() {
        const { navigate } = this.props.navigation;

        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    return (
                        <SafeAreaView style={styles.container}>
                            {(!this.props.quests || this.props.quests.length === 0) ? (
                                <View style={{ marginTop: 50 }}>
                                    <Title style={QuestListStyles.title(currentTheme)}>Your Quests</Title>
                                    <Text style={QuestListStyles.title1(currentTheme)}>
                                        This is your personal space to let your creativity run wild with
                                        custom-made quests.
                                    </Text>
                                    <Text style={QuestListStyles.title1(currentTheme)}>
                                        To start crafting your unique adventures, you can
                                        click the plus button below. Happy questing!
                                    </Text>
                                </View>
                            ) : (
                                <View style={MIStyles.MIContainer}>
                                    <FlatList
                                        nestedScrollEnabled
                                        data={this.props.quests}
                                        keyExtractor={(item) => item.id.toString()}
                                        renderItem={this.renderItem}
                                    />
                                </View>
                            )}

                            <TouchableOpacity
                                style={styles.createButton}
                                onPress={() => navigate("Create Quest")}
                            >
                                <Text style={styles.createButtonIcon}>+</Text>
                            </TouchableOpacity>

                            <Snackbar
                                visible={this.props.snackbarVisible}
                                onDismiss={() => this.props.setSnackbarVisible(false)}
                                action={{
                                    label: "Dismiss",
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

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        backgroundColor: theme.background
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
        shadowOpacity: 0.3
    },
    createButtonIcon: {
        color: theme.background,
        fontSize: 30,
        fontWeight: "bold"
    }
});

const MIStyles = StyleSheet.create({
    MIContainer: {
        flex: 1,
        alignItems: "center",
        backgroundColor: "transparent",
    }
});

const QuestListStyles = {
    title: (theme) => ({
        color: theme.headerTitle,
        fontSize: 25,
        fontWeight: "500",
        marginTop: 10,
        margin: 5,
        alignSelf: "center",
        textAlign: "center",
    }),
    title1: (theme) => ({
        color: theme.text,
        fontSize: 16,
        margin: 5,
        marginHorizontal: 40,
        alignSelf: "center",
        textAlign: "center",
    }),
};
