import React, {Component} from "react";
import {
    StyleSheet,
    Text,
    View,
    SafeAreaView,
    ScrollView,
    Image,
    Linking,
    Dimensions
} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import {Ionicons} from "@expo/vector-icons";
import {Button} from "react-native-paper";
import QuestCard from "../../components/QuestCard";


class JourneyTreeComponent extends Component {
    static contextType = NetworkContext;

    state = {
        completedQuests: [],
        updated: false,
        showDrop: false,
        incompleteJourney: [],
        isStarting: false,
        showQuests: false,
    };
    getQuestProgress = async () => {
        const {journey} = this.props.route.params;
        const journeyProgress = await this.context.getJourneyProgress(journey.id);
        this.setState({
            completedQuests: journeyProgress.completed,
        });
    };

    startJourney = async () => {
        if (this.state.isStarting) return;
        this.setState({isStarting: true});
        const {journey} = this.props.route.params;
        await this.context.activateJourney(journey.id);

        this.props.navigation.navigate("Home", {
            screen: "Active",
            params: { newJourney: journey }
        });
    }
// Toggle quests visibility
    toggleQuests = () => {
        this.setState(prevState => ({
            showQuests: !prevState.showQuests
        }));
    };

    // Handle quest tap for QuestCard
    handleQuestTap = (quest) => {
        const {journey} = this.props.route.params;
        this.props.navigation.navigate("View Quest", {
            quest: quest,
            journey: journey,
        });
    };

    componentDidMount = async () => {
        const {journey} = this.props.route.params;
        const journeyProgress = await this.context.getJourneyProgress(journey.id);
        const incomplete = await this.context.getIncompleteJourney();
        this.setState({
            completedQuests: journeyProgress.completed,
            incompleteJourney: incomplete,
        });
        this._unsubscribe = this.props.navigation.addListener("focus", () =>
            this.getQuestProgress()
        );
    };

    render() {
        const {journey} = this.props.route.params;
        const {name, quests} = journey;
        const {completedQuests, showQuests} = this.state;

        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => {
                    const styles = createStyles(currentTheme);
                    const MIStyles = createMIStyles(currentTheme);
                    return (
                        <SafeAreaView style={{
                            flex: 1,
                            backgroundColor: currentTheme.background
                        }}>
                            <ScrollView
                                style={{backgroundColor: currentTheme.background}}>
                                <View style={MIStyles.MIPictureContainer}>
                                    {journey.media && (
                                        <Image style={styles.image}
                                               source={{uri: journey.media}}/>
                                    )}

                                    {journey.video && journey.video !== '' && (
                                        <Ionicons
                                            style={styles.play}
                                            name="play-circle"
                                            size={50}
                                            onPress={() => Linking.canOpenURL(journey.video).then(
                                                supported => {
                                                    if (supported) {
                                                        Linking.openURL(journey.video);
                                                    } else {
                                                        console.log("Couldn't load this URL")
                                                    }
                                                })}
                                        />)}
                                </View>
                                <Text style={styles.title}>{journey.name}</Text>

                                <View style={MIStyles.MITextContainer}>
                                    <Text style={MIStyles.MIDescriptionText}>
                                        {journey.description}
                                    </Text>
                                </View>

                                <View style={MIStyles.MIbuttonsView}>
                                    <Button
                                        style={[MIStyles.MIstartButton, {
                                            marginTop: 10,
                                            backgroundColor: currentTheme.cardBackground
                                        }]}
                                        title='show-quests'
                                        mode="outlined"
                                        onPress={this.toggleQuests}>
                                        <Text
                                            style={[MIStyles.MIstartButtonText, {color: currentTheme.headerTitle}]}>
                                            {showQuests ? "Hide All Quests" : "Show All Quests"}
                                        </Text>
                                    </Button>
                                    {showQuests && quests && quests.length > 0 && (
                                        <View style={MIStyles.questsSection}>
                                            <Text style={MIStyles.questsTitle}>
                                                Journey Quests ({quests.length})
                                            </Text>
                                            {quests.map((quest, index) => (
                                                <QuestCard
                                                    key={quest.id}
                                                    item={quest}
                                                    index={index}
                                                    handleJourneyTap={this.handleQuestTap}
                                                    viewingOnly={true}
                                                />
                                            ))}
                                        </View>
                                    )}
                                    <Button
                                        autoCapitalize="none"
                                        style={MIStyles.MIstartButton}
                                        title='continue'
                                        mode="contained"
                                        disabled={this.state.isStarting}
                                        onPress={() => this.startJourney()}>
                                        <Text
                                            style={MIStyles.MIstartButtonText}> Begin
                                            Journey </Text>
                                    </Button>
                                </View>
                            </ScrollView>
                        </SafeAreaView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const createMIStyles = (theme) => StyleSheet.create({
    MITextContainer: {
        marginHorizontal: 25,
        marginTop: 10,
    },
    MIDescriptionText: {
        fontSize: 16,
        textAlign: "left",
        color: theme.text
    },
    MIPictureContainer: {
        flex: 1.3,
        flexDirection: "row",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        shadowColor: '#222',
        shadowOffset: {
            width: 5,
            height: 3
        },
        shadowRadius: 5,
        shadowOpacity: 1.0,
    },
    MIbuttonsView: {
        width: "100%",
        backgroundColor: theme.background,
        paddingVertical: 10,
    },
    MIstartButton: {
        marginVertical: 10,
        width: "70%",
        alignSelf: "center",
        borderRadius: 50,
        backgroundColor: theme.headerTitle,
    },
    MIstartButtonText: {
        color: theme.background,
        fontSize: 15
    },
    questsSection: {
        marginTop: 10,
        paddingHorizontal: 10,
    },
    questsTitle: {
        fontSize: 20,
        fontWeight: "bold",
        color: theme.headerTitle,
        textAlign: "center",
        marginBottom: 10,
    },
});

const createStyles = (theme) => StyleSheet.create({
    title: {
        fontSize: 25,
        color: theme.headerTitle,
        fontWeight: "bold",
        marginHorizontal: 25,
        marginTop: 10,
        padding: 5,
        textAlign: "center",
    },
    play: {
        opacity: 0.8,
        position: "absolute",
        top: 35,
        left: 185,
        backgroundColor: "transparent",
        color: 'white',
    },
    image: {
        width: Dimensions.get('window').width,
        aspectRatio: 16 / 9,
        resizeMode: "cover",
        alignItems: "center",
    },
});

export default JourneyTreeComponent;