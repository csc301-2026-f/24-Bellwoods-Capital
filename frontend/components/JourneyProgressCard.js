import "react-native-gesture-handler";
import React, {useMemo, useState, useContext} from "react";
import {
    StyleSheet,
    Text,
    Image,
    View,
    SafeAreaView,
    ScrollView,
    Dimensions,
    FlatList,
    TouchableOpacity
} from "react-native";
import {Title, Button, Modal, Portal} from "react-native-paper";
import Icon from 'react-native-vector-icons/FontAwesome5';
import {LinearGradient} from 'expo-linear-gradient';
import PlaylistCard from "./PlaylistCard";
import {Ionicons} from "@expo/vector-icons";
import {ThemeContext} from "../contexts/ThemeContext";

const screenWidth = Dimensions.get('window').width;

const JourneyProgressCard = (props) => {
    const {currentTheme} = useContext(ThemeContext);

    const {
        incompleteJourney,
        completeQuestsNum,
        totalTimeSpent,
        totalTime,
        dropJourney,
        startNextQuest,
        renderItem,
        incompleteQuests,
        ListFooterComponent
    } = props;

    const [showModal, setShowModal] = useState(false);
    const [expanded, setExpanded] = useState(false);

    const formatTime = (time) => {
        let hours = Math.floor(time / 60);
        let minutes = time % 60;
        if (hours > 0) return `${hours}h ${minutes}m`;
        return `${minutes}m`;
    };

    const Playlist = () => (
        <View>
            <PlaylistCard
                style={styles.container}
                numUserQuests={playlistQuests?.length}
                handleButtonPress={() => {
                    props.navigation.navigate("Explore", {
                        screen: 'Explore',
                        params: {screen: 'FavouriteQuests'}
                    });
                }}
            />
        </View>
    );

    const dynamicStyles = StyleSheet.create({
        detailsModalContainer: {
            height: '80%',
            width: '90%',
            borderRadius: 10,
            backgroundColor: currentTheme.progressCardBackground,
            alignSelf: 'center'
        },
        progressCardContainer: {
            backgroundColor: currentTheme.progressCardBackground,
            borderRadius: 10,
            flexDirection: "column",
            alignItems: "center",
            marginHorizontal: 10,
            minWidth: "95%",
            marginVertical: 10,
            padding: 17,
        },
        purpleTitle: {
            color: currentTheme.headerTitle,
            fontSize: 19,
            fontWeight: '600',
        },
        subtitle: {
            color: currentTheme.text,
            fontSize: 14,
        },
        progressBarBackground: {
            height: '100%',
            width: '100%',
            backgroundColor: currentTheme.unfilledProgressBar,
            borderRadius: 100,
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: 1
        },
        progressBar: {
            height: '100%',
            minWidth: 45,
            borderRadius: 100,
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: 10
        },
        buttonStyle2: {
            width: "45%",
            backgroundColor: currentTheme.headerTitle,
        },
        buttonLabelStyle: {
            fontSize: Math.min(16, screenWidth * 0.035),
            color: currentTheme.background
        },
        buttonLabelStyle2: {
            fontSize: Math.min(16, screenWidth * 0.035),
            color: currentTheme.headerTitle
        },
        title3: {
            color: currentTheme.headerTitle,
            fontWeight: "bold",
            fontSize: 18
        },
        title4: {
            color: currentTheme.headerTitle,
            fontWeight: "bold",
            fontSize: 20,
            alignSelf: "center",
        },
        description: {
            color: currentTheme.text,
            fontSize: 14
        }
    });

    return (
        <>
            <Portal>
                <Modal
                    visible={showModal}
                    onDismiss={() => setShowModal(false)}
                    testID="modal-pop-up"
                >
                    <ScrollView
                        style={dynamicStyles.detailsModalContainer}
                        contentContainerStyle={{flexGrow: 1}}
                        testID="details-modal"
                    >
                        <View style={{position: 'relative', aspectRatio: 16/9}}>
                            <Image
                                style={styles.image}
                                source={{uri: incompleteJourney.media}}
                            />
                            <TouchableOpacity
                                onPress={() => setShowModal(false)}
                                accessibilityRole="button"
                                accessibilityLabel="Close quest progress details"
                                style={styles.closeButton}
                            >
                                <Ionicons accessible={false} accessibilityElementsHidden importantForAccessibility="no" name="close" size={20} color={"white"} />
                            </TouchableOpacity>
                        </View>

                        <View style={{padding: 20}}>
                            <Title style={dynamicStyles.title4}>{incompleteJourney.name}</Title>
                            <Title style={dynamicStyles.title3}>Details</Title>
                            <Text style={dynamicStyles.description}>Quests Complete: {completeQuestsNum}</Text>
                            <Text style={dynamicStyles.description}>
                                Quests Remaining: {incompleteJourney.quests.length - completeQuestsNum}
                            </Text>
                            <Text style={dynamicStyles.description}>Time Spent: {formatTime(totalTimeSpent)}</Text>
                            <Text style={dynamicStyles.description}>Time Remaining: {formatTime(totalTime - totalTimeSpent)}</Text>
                            <Title style={dynamicStyles.title3}>Journey Description</Title>
                            <Text style={dynamicStyles.description}>{incompleteJourney.description}</Text>
                            <Button
                                icon={() => <Ionicons name="trash-outline" size={20} color="crimson" />}
                                mode="text"
                                compact
                                onPress={dropJourney}
                                style={{marginTop: 10}}
                                textColor={"crimson"}
                            >
                                Drop
                            </Button>
                        </View>
                    </ScrollView>
                </Modal>
            </Portal>

            <View style={dynamicStyles.progressCardContainer}>
                <View style={styles.progressCardHeader}>
                    <View style={{flexDirection: 'column', gap: 3, flex: 1}}>
                        <Text style={dynamicStyles.purpleTitle}>{incompleteJourney.name}</Text>
                    </View>
                    <View style={{flexDirection: 'column', gap: 3, alignItems: 'flex-end', width: 'auto'}}>
                        <Text style={dynamicStyles.purpleTitle}>{completeQuestsNum} of {incompleteJourney.quests.length}</Text>
                        <Text style={dynamicStyles.subtitle}>completed</Text>
                    </View>
                </View>

                <View
                    accessible
                    accessibilityRole="progressbar"
                    accessibilityLabel={`Quest progress for ${incompleteJourney.name}`}
                    accessibilityValue={{min: 0, max: incompleteJourney.quests.length, now: completeQuestsNum, text: `${completeQuestsNum} of ${incompleteJourney.quests.length} quests completed`}}
                    style={styles.progressBarContainer}>
                    <View style={dynamicStyles.progressBarBackground}>
                        <Icon name="flag-checkered" size={22} color={currentTheme.inactiveTint} style={{
                            position: 'absolute',
                            right: 10,
                            top: 8
                        }} accessible={false} accessibilityElementsHidden importantForAccessibility="no"/>
                    </View>
                    <LinearGradient testID="progress-bar"
                                    colors={[currentTheme.filledProgressBar1, currentTheme.filledProgressBar2]}
                                    start={[0, 1]} end={[1, 0]}
                                    style={{
                                        ...dynamicStyles.progressBar,
                                        width: (completeQuestsNum * 100 / incompleteJourney.quests.length) + "%"
                                    }}>
                        <Icon name="hiking" size={22} color="white" style={{
                            position: 'absolute',
                            right: 15,
                            top: 7
                        }} accessible={false} accessibilityElementsHidden importantForAccessibility="no"/>
                    </LinearGradient>
                </View>

                <View style={styles.timeContainer}>
                    <Text style={dynamicStyles.subtitle}>{formatTime(totalTimeSpent)} spent</Text>
                    <Text style={dynamicStyles.subtitle}>{formatTime(totalTime - totalTimeSpent)} remaining</Text>
                </View>

                <View style={styles.buttonContainer}>
                    <Button testID="expand-details" mode="text"
                            onPress={() => setShowModal(true)}
                            style={styles.buttonStyle1}
                            labelStyle={dynamicStyles.buttonLabelStyle2}>Expand Details</Button>
                    <Button mode="contained" onPress={() => setExpanded(!expanded)}
                            style={dynamicStyles.buttonStyle2}
                            labelStyle={dynamicStyles.buttonLabelStyle}>
                        {expanded == null ? "START QUEST" : (expanded ? "HIDE QUESTS" : "SHOW QUESTS")}
                    </Button>
                </View>

                <View style={{flex: 1}}>
                    <FlatList
                        overScrollMode="never"
                        bounces={false}
                        data={expanded ? incompleteQuests : []}
                        renderItem={renderItem}
                        keyExtractor={(item, index) => index.toString()}
                    />
                </View>
            </View>
        </>
    );
};

const styles = StyleSheet.create({
    image: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover'
    },
    progressCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignSelf: 'stretch'
    },
    progressBarContainer: {
        height: 40,
        alignSelf: 'stretch',
        marginTop: 15,
        position: 'relative'
    },
    timeContainer: {
        marginTop: 8,
        flexDirection: 'row',
        alignSelf: 'stretch',
        justifyContent: 'space-between'
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignSelf: 'stretch',
        marginTop: 15
    },
    buttonStyle1: {
        width: '55%',
    },
    closeButton: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    }
});

export default JourneyProgressCard;
