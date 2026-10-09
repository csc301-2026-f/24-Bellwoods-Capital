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
import { LinearGradient } from 'expo-linear-gradient';
import QuestCard from "../components/QuestCard";


export default class Playlist extends React.Component{
    static contextType = NetworkContext;
   
    componentDidMount= async() => {
        this._unsubscribe  = this.props.navigation.addListener("focus", () => {
            
        });
    };
  
    renderItem = ({item}) => (
        <QuestCard
            item={item}
            index={1}
            handleJourneyTap={() => {this.props.navigation.navigate("Quest", {quest: item, journey: null })}}
            setSnackbarText={this.props.setSnackbarText}
            setSnackbarVisible={this.props.setSnackbarVisible}
            isPlaylist={true}
            getPlaylistQuests={this.props.getPlaylistQuests}
            isUserQuest={item.is_user_quest}
        />
    );

    render() {
        return (
            <LinearGradient
            colors={["#c1cdf5", '#f7e4ed', '#c1cdf5', '#F9E5E8']}
            style={styles.linearGradient}
            >
            <SafeAreaView style={styles.container}>
                {this.props?.playlistQuests?.length == 0 ? (
                <View style={{ marginTop: 50 }}>
                    <Title style={QuestListStyles.title}>Playlist</Title>
                    <Text style={QuestListStyles.title1}>This is your own personalized list of quests.</Text>
                    <Text style={QuestListStyles.title1}>To add a quest to your playlist, click the "..." on any quest card then select "Add to Playlist".</Text>
                </View >
                ) : (
                <View style={MIStyles.MIContainer}>
                        <FlatList
                            nestedScrollEnabled
                            data={this.props.playlistQuests}
                            keyExtractor = {(item) => item.name}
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
            </LinearGradient>
        )
    }
};

const styles = StyleSheet.create({
    linearGradient: {
        flex: 1,
        alignItems: "center",
    },
    container: {
      flex: 1,
      alignItems: "center",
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
