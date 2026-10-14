import "react-native-gesture-handler";
import React, {useState, useContext} from "react";
import {
    SafeAreaView,
    StyleSheet,
    Text,
    View,
    FlatList,
} from "react-native";
import {Title, Button, Modal, Portal} from "react-native-paper";
import Icon from 'react-native-vector-icons/FontAwesome'
import {LinearGradient} from "expo-linear-gradient";
import {ThemeContext} from "../contexts/ThemeContext";

/*
    Takes in the statistics for a certain property (e.g. Number of quests completed)
    shows additional details when clicked on
    Details are provided through props.
*/
const StatisticsCard = (props) => {
    const {currentTheme} = useContext(ThemeContext);
    const {
        attribute,
        action,
        tail,
        description,
        list,
        category
    } = props;
    const [showModal, setShowModal] = useState(false);

    const styles = createStyles(currentTheme);

    // Based on the category, set the card styling to be CardStyle.
    let CardStyle;
    switch (category) {
        case "quest":
            CardStyle = Mountain;
            break;
        case "rating":
            CardStyle = Ocean;
            break;
        case "journey":
            CardStyle = Mountain;
            break;
        default:
            CardStyle = Mountain;
            break;
    }

    return (
        <>
            <Portal>
                {/* The popup displayed when showing details */}
                <Modal
                    visible={showModal}
                    onDismiss={() => setShowModal(false)}
                    testID="stats-modal"
                >
                    <View style={styles.detailsModalContainer}>
                        <Button icon="close" mode="text" compact textColor={currentTheme.headerTitle}
                                onPress={() => setShowModal(false)}
                                style={{alignSelf: 'flex-end'}}/>
                        <Title style={styles.title1}>{attribute}</Title>
                        <Text style={styles.description}>{description}</Text>
                        <SafeAreaView>
                            <View style={{
                                alignItems: 'center',
                                marginBottom: 20,
                                borderColor: 'black'
                            }}>
                                <FlatList
                                    data={list}
                                    renderItem={
                                        /*
                                            For each item presented as long as there is at least one element object
                                            with a string name we can display it.
                                        */
                                        ({item}) =>
                                            <Text style={{
                                                alignSelf: 'center',
                                                textAlign: 'center',
                                                color: currentTheme.text,
                                            }}>
                                                {
                                                    item.name != "" && typeof (item.name) == "string" ?
                                                        item.name.split(' ').length > 5 ?
                                                            item.name.split(' ').slice(0, 5).join(' ') + "..." + " : " + item.count + " times!"
                                                            :
                                                            item.name + " : " + item.count + " times!"
                                                        :
                                                        ""
                                                }
                                            </Text>
                                    }
                                ></FlatList>
                            </View>
                        </SafeAreaView>
                    </View>
                </Modal>
            </Portal>
            {/* The Actual Initial Card Displayed */}
            <View style={styles.statisticCardContainer}>
                <CardStyle/>
                <Text style={styles.title}>{attribute}</Text>
                <Text style={styles.subtext}>
                    {
                        list.length > 0 && list[0].count > 0 ?
                            "You have " + action + " " + list[0].name + ": " + list[0].count + tail
                            :
                            "Complete more quests to see your statistics"
                    }
                </Text>
                <View style={styles.buttonContainer}>
                    <Button style={styles.button} testID="stats-expand-details"
                            color="#585858" mode="text"
                            onPress={() => setShowModal(true)}>Details</Button>
                </View>
            </View>
        </>
    );
}

export default StatisticsCard;

/*
    THE FOLLOWING ARE ALL THE CURRENTLY AVAILABLE CARD STYLINGS
*/
const Mountain = () => {
    return (
        <View style={mountainStyles.bg}>
            <View style={mountainStyles.mountain}>
                <View style={mountainStyles.mountainTop}>
                    <View style={mountainStyles.mountainCap1}/>
                    <View style={mountainStyles.mountainCap2}/>
                    <View style={mountainStyles.mountainCap3}/>
                </View>
            </View>
            <View style={mountainStyles.mountain2}>
                <View style={mountainStyles.mountainTop}>
                    <View style={mountainStyles.mountainCap1}/>
                    <View style={mountainStyles.mountainCap2}/>
                    <View style={mountainStyles.mountainCap3}/>
                </View>
            </View>
            <View style={mountainStyles.mountain3}>
                <View style={mountainStyles.mountainTop}>
                    <View style={mountainStyles.mountainCap1}/>
                    <View style={mountainStyles.mountainCap2}/>
                    <View style={mountainStyles.mountainCap3}/>
                </View>
            </View>
            <Icon name="cloud" size={40} color={"#F1FCFF"}
                  style={mountainStyles.cloud1}/>
            <Icon name="cloud" size={40} color={"#F1FCFF"}
                  style={mountainStyles.cloud2}/>
        </View>
    );
}

const Ocean = () => {
    return (
        <LinearGradient
            colors={["#f9855d", '#fdd288', 'white']}
            start={{x: 0, y: 0}}
            end={{x: 0, y: 1}}
            locations={[0, 0.8, 0.9]}
            style={oceanStyles.oceanContainer}>
            <View>
                <View style={oceanStyles.wave1}></View>
                <View style={oceanStyles.wave2}></View>
                <View style={oceanStyles.wave3}></View>
                <View style={oceanStyles.sun}></View>
            </View>
        </LinearGradient>
    );
}

const createStyles = (theme) => StyleSheet.create({
    // Statistics Card Styles
    detailsModalContainer: {
        flex: 0,
        borderRadius: 10,
        backgroundColor: theme.progressCardBackground,
        marginHorizontal: 15,
    },
    image: {
        maxWidth: '80%',
        height: 200,
        borderRadius: 10,
        resizeMode: "contain",
        marginTop: 20,
        marginBottom: 10,
        opacity: 0.2
    },
    statisticCardContainer: {
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginHorizontal: 10,
        minWidth: "90%",
        marginVertical: 5,
        padding: 15,
        borderRadius: 100
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignSelf: 'stretch',
        marginTop: 15,
        gap: 10,
    },
    button: {
        backgroundColor: 'rgba(255, 255, 255, 0.8)'
    },
    title: {
        color: "#561d70",
        fontSize: 20,
        marginTop: 14,
        margin: 5,
        alignSelf: "center",
        textAlign: "center",
        borderRadius: 10,
        padding: 10,
        fontWeight: 'bold'
    },
    title1: {
        color: theme.headerTitle,
        fontSize: 18,
        fontWeight: 'bold',
        margin: 5,
        alignSelf: "center",
        textAlign: "center",
    },
    subtext: {
        color: "#000000",
        fontSize: 18,
        marginTop: 2,
        marginBottom: 15,
        alignSelf: "flex-end",
        textAlign: "right",
        borderRadius: 10,
        padding: 10
    },
    description: {
        padding: 10,
        textAlign: "center",
        fontWeight: 'bold',
        color: theme.text
    }
});

// Mountain styles (static - no theme needed)
const mountainStyles = StyleSheet.create({
    bg: {
        overflow: 'hidden',
        backgroundColor: '#b4ddf0',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 20
    },
    mountain: {
        position: 'absolute',
        bottom: -5,
        borderLeftWidth: 100,
        borderLeftColor: 'transparent',
        borderRightWidth: 100,
        borderRightColor: 'transparent',
        borderBottomWidth: 120,
        borderBottomColor: '#7ac1e4',
        zIndex: 1
    },
    mountain2: {
        position: 'absolute',
        bottom: -25,
        borderLeftWidth: 100,
        borderLeftColor: 'transparent',
        borderRightWidth: 100,
        borderRightColor: 'transparent',
        borderBottomWidth: 120,
        borderBottomColor: '#7ac1e4',
        left: 80,
        opacity: 0.6,
        zIndex: 0
    },
    mountain3: {
        position: 'absolute',
        bottom: -15,
        borderLeftWidth: 100,
        borderLeftColor: 'transparent',
        borderRightWidth: 100,
        borderRightColor: 'transparent',
        borderBottomWidth: 120,
        borderBottomColor: '#7ac1e4',
        left: -60,
        opacity: 0.75,
        zIndex: 0
    },
    mountainTop: {
        position: 'absolute',
        right: -65,
        borderLeftWidth: 65,
        borderLeftColor: 'transparent',
        borderRightWidth: 65,
        borderRightColor: 'transparent',
        borderBottomWidth: 77,
        borderBottomColor: '#E5FAFF',
        zIndex: 3
    },
    mountainCap1: {
        position: 'absolute',
        top: 70,
        borderRightWidth: 25,
        borderRightColor: 'transparent',
        borderTopWidth: 25,
        borderTopColor: '#E5FAFF',
        left: -55
    },
    cloud1: {
        position: 'absolute',
        right: 10,
        top: 10,
        alignSelf: 'stretch'
    },
    cloud2: {
        position: 'absolute',
        right: 25,
        top: 10,
        alignSelf: 'stretch'
    },
});

// Ocean Styles (static - no theme needed)
const oceanStyles = StyleSheet.create({
    oceanContainer: {
        overflow: 'hidden',
        backgroundColor: '#b4ddf0',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 20
    },
    sun: {
        width: 70,
        height: 70,
        position: "absolute",
        top: 20,
        right: 40,
        backgroundColor: "#F9CB5D",
        borderRadius: 70 / 2,
        zIndex: 2
    },
    wave1: {
        width: 400,
        height: 500,
        left: -150,
        top: 140,
        backgroundColor: "rgba(0, 70, 110, 0.4)",
        borderRadius: 4000,
        zIndex: 1
    },
    wave2: {
        position: 'absolute',
        height: '100%',
        width: '100%',
        left: 0,
        top: 160,
        backgroundColor: "rgba(0, 190, 255, 0.4)",
        borderRadius: 500,
        zIndex: 1
    },
    wave3: {
        position: 'absolute',
        height: '200%',
        width: '200%',
        left: 0,
        top: 150,
        backgroundColor: "rgba(0, 70, 110, 0.4)",
        borderRadius: 500,
        zIndex: 1
    },
});