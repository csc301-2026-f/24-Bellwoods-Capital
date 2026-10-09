import "react-native-gesture-handler";
import React, { useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  Image,
  View,
  Alert,
  SafeAreaView,
  ScrollView,
  Dimensions
} from "react-native";
import { Title, Button, Modal, Portal } from "react-native-paper";
import Icon from 'react-native-vector-icons/FontAwesome5'
import { LinearGradient } from 'expo-linear-gradient';

const screenWidth = Dimensions.get('window').width;

const JourneyProgressCard = (props) => {

    const {
        incompleteJourney,
        completeQuestsNum,
        totalTimeSpent,
        totalTime,
        dropJourney,
        startNextQuest,
        expanded
    } = props
    
    const [showModal, setShowModal] = useState(false);

    const showWarning = () => {
      Alert.alert(
          "Warning",
          "Do you want to permanently delete this journey?",
          [
              { text: "Yes", onPress: () => dropJourney() },
              { text: "No", onPress: () => console.log("Cancel Pressed"), style: "cancel" }
          ],
          { cancelable: true }
      );
    };
    
      const formatTime = (time) => {
        hours = Math.floor(time/60)
        minutes = time % 60
        if (hours > 0) {
          return hours + "h " + minutes + "m"
        }
        return minutes + "m"
      }

    return (
        <>
            <Portal>
              <Modal
                visible={showModal}
                onDismiss={() => setShowModal(false)}
                testID="modal-pop-up"
              >
                <ScrollView style={styles.detailsModalContainer} testID="details-modal">
                  <View style={{padding:20}}>
                  <Button icon="close" mode="text" compact onPress={() => setShowModal(false)} style={{alignSelf:'flex-end'}}/>

                  <Title style={styles.title3}>{incompleteJourney.name} Details</Title>
                  <Text style={styles.description}>Quests Complete: {completeQuestsNum}</Text>
                  <Text style={styles.description}>Quests Remaining: {incompleteJourney.quests.length - completeQuestsNum}</Text>
                  <Text style={styles.description}>Time Spent: {formatTime(totalTimeSpent)}</Text>
                  <Text style={styles.description}>Time Remaining: {formatTime(totalTime - totalTimeSpent)}</Text>
                  <Title style={styles.title3}>Journey Description</Title>

                  <Image
                    style={styles.image}
                    source={{uri: incompleteJourney.media }}/>

                  <Text style={styles.description}>{incompleteJourney.description}</Text>

                  <Button icon="delete" mode="text" compact onPress={showWarning} style={{alignSelf:'flex-start', marginTop:10}}>Drop</Button>
                  </View>
                </ScrollView>
              </Modal>
            </Portal>
            <View style={styles.progressCardContainer}>
              <View style={styles.progressCardHeader}>
                <View style={{flexDirection:'column', gap:3, flex: 1}}>
                  {/* Adjust font size of jouney title to fit in the container */}
                  <Text adjustsFontSizeToFit={true} numberOfLines={2} style={styles.journeyTitle}>{incompleteJourney.name}</Text>
                </View>
                <View style={{flexDirection:'column', gap:3, alignItems:'flex-end', width: 'auto'}}>
                  <Text style={styles.purpleTitle}>{completeQuestsNum} of {incompleteJourney.quests.length}</Text>
                  <Text style={styles.subtitle}>completed</Text>
                </View>
              </View>
              <View style={styles.progressBarContainer}>
                <View style={styles.progressBarBackground}>
                  <Icon name="flag-checkered" size={22} color="#747474" style={{position:'absolute', right:10, top:8}}/>
                </View>
                <LinearGradient testID="progress-bar" colors={['#c4adf0', '#9066de']} start={[0, 1]} end={[1, 0]} style={{...styles.progressBar, width:(completeQuestsNum * 100/incompleteJourney.quests.length) + "%"}}>
                  <Icon name="hiking" size={22} color="white" style={{position:'absolute', right:15, top:7}}/>
                </LinearGradient>
              </View>
              <View style={styles.timeContainer}>
                <Text style={styles.subtitle}>{formatTime(totalTimeSpent)} spent</Text>
                <Text style={styles.subtitle}>{formatTime(totalTime - totalTimeSpent)} remaining</Text>
              </View>
              <View style={styles.buttonContainer}>
                <Button testID="expand-details" mode="text" onPress={() => setShowModal(true)} style={styles.buttonStyle1} labelStyle={styles.buttonLabelStyle}>Expand Details</Button>
                <Button mode="contained" onPress={startNextQuest} style={styles.buttonStyle2} labelStyle={styles.buttonLabelStyle}>{
                  expanded == null ? "START QUEST" : (expanded ? "HIDE QUESTS" : "SHOW QUESTS")
                  }</Button>
              </View>
            </View>

        </>
    )
}

const styles = StyleSheet.create({
    detailsModalContainer: {
        height:'80%', 
        borderRadius: 10, 
        backgroundColor:'white', 
        margin: 20
    },
    image: {
      maxWidth: '80%',
      height: 200,
      borderRadius: 10,
      resizeMode:"contain",
      marginTop: 20,
      marginBottom: 10
    },
    progressCardContainer: {
        backgroundColor: "white",
        borderRadius: 10,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        marginHorizontal: 10,
        minWidth: "95%",
        marginVertical: 10,
        padding:17,
    },
    progressCardHeader: {
        flexDirection:'row', 
        justifyContent:'space-between', 
        alignSelf:'stretch'
    },
    purpleTitle: {
        color:'#590de4', 
        fontSize: 19, 
        fontWeight: '600', 
    },
    journeyTitle: {
      color:'#590de4', 
      fontSize: 20, 
      fontWeight: '600', 
  },
    subtitle: {
        color:'#787878', 
        fontSize:14, 
    },
    progressBarContainer: {
        height:40, 
        alignSelf:'stretch', 
        marginTop:15, 
        position:'relative'
    },
    progressBarBackground: {
        height:'100%', 
        width:'100%', 
        backgroundColor:'#EEE', 
        borderRadius:100, 
        position:'absolute', 
        top:0, 
        left:0, 
        zIndex:1
    },
    progressBar: {
        height:'100%', 
        minWidth:45, 
        backgroundColor:'red', 
        borderRadius:100, 
        position:'absolute', 
        top:0, 
        left:0, 
        zIndex:10
    },
    timeContainer: {
        marginTop:8, 
        flexDirection:'row', 
        alignSelf: 'stretch', 
        justifyContent: 'space-between'
    },
    buttonContainer: {
        flexDirection:'row', 
        justifyContent:'space-between', 
        alignSelf:'stretch', 
        marginTop:15
    },
    // Width percent value should be adjusted to prevent button title being cut off
    buttonStyle1: {
        width: '45%',
    },
    buttonStyle2: {
        width: "55%", 
    },
    buttonLabelStyle: {
        fontSize: Math.min(16, screenWidth * 0.035),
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


export default JourneyProgressCard
