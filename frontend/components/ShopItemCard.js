import "react-native-gesture-handler";
import React, {useState, useContext, useRef} from "react";
import {
    StyleSheet,
    View,
    Dimensions,
    FlatList,
    Alert
} from "react-native";

import ShopQuestCard from "./ShopQuestCard";

import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";


const screenWidth = Dimensions.get('window').width;

// Someone needs to look into why this renders nothing
const ShopItemCard = (props) => {

    const {
        quests,
        handleButtonPress,
        numUserQuests,
    } = props

    const context = useContext(NetworkContext);

    const purchaseInProgress = useRef(false);

    const [userQuests, setUserQuests] = useState([]);
    const snackbarVisible = props.snackbarVisible;
    const setSnackbarVisible = props.setSnackbarVisible;
    const snackbarText = props.snackbarText;
    const setSnackbarText = props.setSnackbarText;

    const handleSubmission = (quest) => {
        Alert.alert("Warning",
            "Are you sure you would like to unlock this quest?",
            [
                {
                    text: "Yes",
                    onPress: async () => {
                        if (purchaseInProgress.current) return;
                        purchaseInProgress.current = true;
                        try {
                            const response = await context.unlockQuest(quest.id);
                            if (response) props.onQuestPurchased(quest.id);
                        } finally {
                            purchaseInProgress.current = false;
                        }
                    }
                },
                {text: "No"}
            ],
            {cancelable: true}
        );
    }

    const renderItem = ({item}) => {
        return (
            <View>
                <ShopQuestCard
                    item={item}
                    index={1}
                    unlocked={item.is_unlocked}
                    handleJourneyTap={() => {
                        props.navigation.navigate("Quest", {
                            quest: item, journey: null,
                        });
                    }}
                    setSnackbarText={setSnackbarText}
                    setSnackbarVisible={setSnackbarVisible}
                    handleUnlock={() => handleSubmission(item)}
                />
            </View>
        );
    };

    return (
        <ThemeContext.Consumer>
            {({ currentTheme }) => {
                const MIStyles = createMIStyles(currentTheme);
                return (
                    <>
                        <View style={MIStyles.MIContainer}>
                            <FlatList
                                nestedScrollEnabled
                                data={quests}
                                keyExtractor={(item) => item.id.toString()}
                                renderItem={renderItem}
                            />
                        </View>
                    </>
                );
            }}
        </ThemeContext.Consumer>
    )
}


export default ShopItemCard;

const createMIStyles = (theme) => StyleSheet.create({
    MIContainer: {
        flex: 1,
        alignItems: "center",
        backgroundColor: theme.background,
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
        // justifyContent: "center",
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

const styles = StyleSheet.create({

    progressCardContainer: {
        backgroundColor: "white",
        borderRadius: 10,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginHorizontal: 10,
        minWidth: "95%",
        marginVertical: 10,
        padding: 17,
    },
    progressCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignSelf: 'stretch'
    },
    purpleTitle: {
        color: '#590de4',
        fontSize: 19,
        fontWeight: '600',
        maxWidth: 200,
    },
    subtitle: {
        color: '#590de4',
        fontSize: 16,
        fontWeight: '500'
    },

    progressBarBackground: {
        height: '100%',
        width: '100%',
        backgroundColor: '#EEE',
        borderRadius: 100,
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 1
    },

    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignSelf: 'stretch',
        marginTop: 15,
        gap: 10
    },
    buttonStyle1: {
        width: "50%",
        borderColor: "purple"
    },
    buttonStyle2: {
        width: "50%",
    },

    buttonStyle3: {
        width: "50%",
        // backgroundColor: "transparent",
        borderColor: "blue",
        alignSelf: 'center',

    },

    buttonLabelStyle: {
        fontSize: screenWidth * 0.035
    },
    title: {
        color: "#561d70",
        fontSize: 21,
        marginTop: 10,
        margin: 5,
        alignSelf: "center",
        textAlign: "center",
    },

    title1: {
        color: "#561d70",
        fontSize: 12,
        margin: 5,
        alignSelf: "center",
        textAlign: "center",
    },
    title3: {
        color: "#000000",
        fontSize: 18,
        marginVertical: 5,
    },
})
