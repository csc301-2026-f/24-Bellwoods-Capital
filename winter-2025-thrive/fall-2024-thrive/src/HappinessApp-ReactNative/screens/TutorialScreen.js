import "react-native-gesture-handler";
import React, { useState, useCallback, useRef} from "react";
import {
  StyleSheet,
  Button,
  Text,
  View,
  Alert,
  TouchableOpacity, 
  ScrollView,
  TextInput,
} from "react-native";
import YoutubeIframe from "react-native-youtube-iframe";
import { NetworkContext } from "../contexts/Networking";
import { LinearGradient } from 'expo-linear-gradient';
import ScreenWrapper from "../components/ScreenWrapper";


export default class VideoTutorials extends React.Component {

  state = {
    alert: 0,               // Counter variable that determines whether a user sees a popup
    Video1Playing: false,    // First video playing
  };

  // componentDidMount() {
  //   this.getSurveyData();
  // }

  // Display an alert of introductory text to the user
  displayInstructionAlert = () => {
    Alert.alert("Tutorials!", "You can rewatch all the tutorials here!", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };


  // Render this screen within the app
  render() {
    if (this.state.alert == 0){
      this.displayInstructionAlert()
      this.state.alert += 1;
    }

    return(
      <LinearGradient
          colors={["#D3F6FF", '#f7e4ed', '#FFE6E6', '#FFE6E6']}
          style={styles.linearGradient}
      >
      <ScreenWrapper>
        <ScrollView>

          <View style={styles.container}>
          <Text style={styles.Heading}>{"Home Screen"}</Text>
          </View>

          <View>
            <YoutubeIframe
              height={180}
              width={300}
              play={this.state.Video1Playing}
              videoId={"p0U0PtTb8QI"}
              // onChangeState={onStateChange}
            />
            {/* <Button title={playing? "pause" : "play"} onPress={togglePlaying} /> */}
          </View>    

          <View style={styles.container}>
          <Text style={styles.Heading}>{"Explore"}</Text>
          </View>

          <View>
            <YoutubeIframe
              height={180}
              width={300}
              play={this.state.Video1Playing}
              videoId={"czRAm6I8WcQ"}
              // onChangeState={onStateChange}
            />
            {/* <Button title={playing? "pause" : "play"} onPress={togglePlaying} /> */}
          </View>  

          <View style={styles.container}>
          <Text style={styles.Heading}>{"Journeys"}</Text>
          </View>

          <View>
            <YoutubeIframe
              height={180}
              width={300}
              play={this.state.Video1Playing}
              videoId={"8RG1T_jVQzA"}
              // onChangeState={onStateChange}
            />
            {/* <Button title={playing? "pause" : "play"} onPress={togglePlaying} /> */}
          </View>

          <View style={styles.container}>
          <Text style={styles.Heading}>{"Chat"}</Text>
          </View>

          <View>
            <YoutubeIframe
              height={180}
              width={300}
              play={this.state.Video1Playing}
              videoId={"53qdFJ1FpKM"}
              // onChangeState={onStateChange}
            />
            {/* <Button title={playing? "pause" : "play"} onPress={togglePlaying} /> */}
          </View>  

          <View style={styles.container}>
          <Text style={styles.Heading}>{"Profile"}</Text>
          </View>

          <View>
            <YoutubeIframe
              height={180}
              width={300}
              play={this.state.Video1Playing}
              videoId={"iyBXCwARW7k"}
              // onChangeState={onStateChange}
            />
            {/* <Button title={playing? "pause" : "play"} onPress={togglePlaying} /> */}
          </View>    
        </ScrollView>
      </ScreenWrapper>
      </LinearGradient>
    );
  }
}


// CSS styling for this screen
const styles = StyleSheet.create({
  title:{
    fontSize: 15,
    color: "#561d70",
    fontWeight: 'bold'
  },
  paragraph:{
    color: "black"
  },
  input: {
    width: 350,
    height: 60,
    backgroundColor: 'white',
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderColor: '#561d70',
    borderWidth: 1,
    borderRadius: 10,
    fontSize: 16,
    marginTop: 10,
    marginBottom: 20,
    alignSelf: 'center'
  },
  button:{
    marginTop: 80,
    width: 200
  },
  linearGradient: {
    flex: 1,
    alignItems: "center",
  },
  container: {
    flex: 1,
    alignItems: 'center'
  },
  inputContainer: {
    marginTop: 30,
    width: '100%',
    alignItems: 'center',
  },
  line: {
    backgroundColor: "black",
    height: 10,
    width: "100%",
    position: "absolute",
  },
  Heading: {
    fontSize: 30,
    fontWeight: 'bold',
    textAlign: "center",
    margin: 15
  },
  description: {
    fontSize: 16,
    textAlign: 'left',
    margin: 15
  },
  subheading1: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'left',
    margin: 5
  },
  streakModalContainer: {
    backgroundColor: 'white',
    padding: 30,
    margin: 30,
    borderRadius: 10,
    height: '70%'   
  },
  modalTitle: {
    fontWeight: 'bold',
    fontSize: 32,
  },
  modalBody: {
    fontSize: 17,
    marginTop: 15,
  },
  imageContainer: {
    alignItems: 'center',
  },
  image: {
    height: 150,
    width: 150,
  },
  modalCompletedOptions: {
    alignItems: 'center',
  },
  modalQuit: {
    opacity: 0.5,
    fontSize: 17, 
    fontWeight: 'bold',
    marginTop: 15,
  },
  buttonContainer: {
    marginTop: 8,
    height: 45,
    width: '48%',
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    borderRadius: 30,
    textAlign: "center",
    backgroundColor: "#22AAAA",
  },
  button:{
    marginTop: 80,
    width: 200
  },
  buttonText:{
    color: "white",
  },
  buttonsView: {
    flex: 1,
  },
  journeyButton: {
    flex: 1,
    marginLeft: 20,
    marginRight: 20,
    paddingTop: 5,
    paddingBottom: 5,
    backgroundColor: "#561d70",
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#efefef",
    alignItems: "center",
    justifyContent: "center",
  },
})

