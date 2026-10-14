import React from "react";
import {
    StyleSheet,
    View,
    FlatList,
    SafeAreaView,
    Text
} from "react-native";
import { Title, Snackbar } from "react-native-paper";
import { NetworkContext } from "../contexts/Networking";
import { ThemeContext } from "../contexts/ThemeContext";
import QuestCard from "../components/QuestCard";

export default class SharedQuests extends React.Component {
    static contextType = NetworkContext;

    componentDidMount = async () => {
        this._unsubscribe = this.props.navigation.addListener("focus", () => {});
    };

    renderItem = ({ item }) => {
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
                isSharedQuest={true}
                getSharedQuests={this.props.getSharedQuests}
                isPlaylist={item.is_playlist}
            />
        );
    };

    render() {
        return (
            <ThemeContext.Consumer>
                {({ currentTheme }) => {
                    const styles = createStyles(currentTheme);
                    const MIStyles = createMIStyles(currentTheme);
                    const QuestListStyles = createQuestListStyles(currentTheme);

                    return (
                        <SafeAreaView style={styles.container}>
                            {this.props?.sharedQuests?.length === 0 ? (
                                <View style={{ marginTop: 50 }}>
                                    <Title style={QuestListStyles.title}>Shared Quests</Title>
                                    <Text style={QuestListStyles.title1}>
                                        This is where you'll see user-created quests shared by your buddies.
                                    </Text>
                                    <Text style={QuestListStyles.title1}>
                                        To add a user-quest to your shared quests, click the Add Shared Quest button in the chat.
                                    </Text>
                                </View>
                            ) : (
                                <View style={MIStyles.MIContainer}>
                                    <FlatList
                                        nestedScrollEnabled
                                        data={this.props.sharedQuests}
                                        keyExtractor={(item) => item.name}
                                        renderItem={this.renderItem}
                                    />
                                </View>
                            )}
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

const createStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            alignItems: "center",
            backgroundColor: theme.background,
        },
    });

const createMIStyles = (theme) =>
    StyleSheet.create({
        MIContainer: {
            flex: 1,
            alignItems: "center",
            backgroundColor: "transparent",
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
        title2: {
            color: "#561d70",
            fontSize: 15,
            marginTop: 20,
            margin: 10,
            alignSelf: "center",
            textAlign: "center",
        },
    });
