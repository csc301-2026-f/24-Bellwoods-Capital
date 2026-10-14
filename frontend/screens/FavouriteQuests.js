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
import {LinearGradient} from 'expo-linear-gradient';
import QuestCard from "../components/QuestCard";

export default class FavouriteQuests extends React.Component {
    static contextType = NetworkContext;

    componentDidMount = async () => {
        this._unsubscribe = this.props.navigation.addListener("focus", () => {
        });
    };

    renderItem = ({item, index}) => (
        <QuestCard
            item={item}
            index={1}
            handleJourneyTap={() =>
                this.props.navigation.navigate("Quest Details", {
                    quest: item,
                    journey: null
                })
            }
            setSnackbarText={this.props.setSnackbarText}
            setSnackbarVisible={this.props.setSnackbarVisible}
            isPlaylist={true}
            getPlaylistQuests={this.props.getPlaylistQuests}
            isUserQuest={item.is_user_quest}
            isSharedQuest={item.is_shared}
        />
    );

    render() {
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
                            {this.props?.playlistQuests?.length === 0 ? (
                                <View style={{marginTop: 50}}>
                                    <Title style={QuestListStyles.title}>Favourite Quests</Title>
                                    <Text style={QuestListStyles.title1}>
                                        This is your own personalized list of quests.
                                    </Text>
                                    <Text style={QuestListStyles.title1}>
                                        To add a quest to your favourites, simply tap the heart button on any quest you come across.
                                    </Text>
                                </View>
                            ) : (
                                <View style={MIStyles.MIContainer}>
                                    <FlatList
                                        nestedScrollEnabled
                                        data={this.props.playlistQuests}
                                        keyExtractor={(item) => item.name}
                                        renderItem={this.renderItem}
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