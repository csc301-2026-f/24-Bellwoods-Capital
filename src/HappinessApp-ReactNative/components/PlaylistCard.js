import "react-native-gesture-handler";
import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  Dimensions
} from "react-native";
import { Button } from "react-native-paper";


const screenWidth = Dimensions.get('window').width;

const PlaylistCard = (props) => {

    const {
        handleButtonPress,
        numUserQuests,
    } = props
    
    const [showModal, setShowModal] = useState(false);
    

    return (
        <>
            <SafeAreaView style={styles.container}>
                <View style={styles.progressCardContainer}>
                    <View style={styles.progressCardHeader}>
                        <View style={{flexDirection:'column', gap:3}}>
                            <Text style={styles.purpleTitle}>My Playlist</Text>
                        </View>

                        {/* Temporarily removing this text which shows off how many quests we are displaying*/}
                        {/* <View style={{flexDirection:'column', gap:3, alignItems:'flex-end'}}>
                            <Text style={styles.subtitle}>Showing top {Math.min(numUserQuests, 3)} of {numUserQuests} quests</Text>
                        </View> */}
                    </View>

                    <Button
                        labelStyle={{
                            fontSize: 14,
                            cborderColor: "purple",
                        }}
                        onPress={() => handleButtonPress()}
                    >
                        View all Playlist Quests
                    </Button>

                </View>
                
            </SafeAreaView>

        </>
    )
}


export default PlaylistCard;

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
        maxWidth: 200,
    },
    subtitle: {
        color:'#590de4', 
        fontSize:16,
        fontWeight: '500'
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
    
    buttonContainer: {
        flexDirection:'row', 
        justifyContent:'center', 
        alignSelf:'stretch', 
        marginTop:15,
        gap:10
    },
    buttonStyle1: {
        width: "50%",
        borderColor: "purple"
    },
    buttonStyle2: {
        width: "50%", 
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


