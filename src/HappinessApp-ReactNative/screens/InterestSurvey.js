import "react-native-gesture-handler";
import React from "react";
import {
  StyleSheet,
  Text,
  View,
  Alert,
  TouchableOpacity, 
  ScrollView,
  TextInput,
} from "react-native";
import { NetworkContext } from "../contexts/Networking";
import { LinearGradient } from 'expo-linear-gradient';
import ScreenWrapper from "../components/ScreenWrapper";


export default class InterestSurvey extends React.Component {
  static contextType = NetworkContext;

  state = {
    surveyID: [],           // The ID of the survey these questions belong to
    name: "",               // The name of the survey
    surveyDescription: "",  // The description of the interest survey
    surveyQuestionIDs: [],  // The ids of all survey questions asked within the survey
    surveyQuestions: [],    // List of all survey questions being asked
    answers: [],            // List of all answers to the survey questions
    submit_time: [],        // The time of submission for this survey
    alert: 0,               // Counter variable that determines whether a user sees a popup
  };

  componentDidMount() {
    this.getSurveyData();
  }

  // Display an alert of introductory text to the user
  displayInstructionAlert = () => {
    Alert.alert("Let us get to know you!", "By filling out this questionnaire, we can better personalize your experience on this app.", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  // Retrive the survey from the database that we will use as our interest survey
  // NOTE: The survey is retrieved based upon it's survey ID, you must change the 
  // value of the attribute surveyID to change which survey is fetched.
  getSurveyData = async () => {
    
    // Retrive the json response for the survey that has the corresponding survey id
    const surveyID = 1
    const resp = await this.context.getSurveyInfo(surveyID)

    // Loop through the array of questions for this survey
    // Store the questions and their ids in temp variables
    var questions = []
    var questions_id = []
    for (var i = 0; i < resp['questions'].length; i++) {
      questions = [...questions, resp['questions'][i]['question']];
      questions_id = [...questions_id, (resp['questions'][i]['id'])];
    }

    // Set all the required attributes for this screen
    this.setState({
      surveyID: resp['id'],
      name: resp['name'],
      surveyDescription: resp['description'],
      surveyQuestions: questions,
      surveyQuestionIDs: questions_id
    });
  } 

  onSubmit = async() => {
    for (let index = 0; index < this.state.surveyQuestionIDs.length; index++) {
      const questionID = this.state.surveyQuestionIDs[index];
      const answer = this.state.answers[index];
      if (answer == null || answer == "") {
        continue;
      }
      await this.context.setQuestionData(this.state.surveyID, questionID, answer);
    }

    this.props.navigation.popToTop();

    Alert.alert("Feedback Submitted", "Thank you for taking the time to fill this out!", [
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
          <Text style={styles.Heading}>{this.state.name}</Text>
          <Text style={styles.description}>{this.state.surveyDescription}</Text>
          </View>

          <View>
          { this.state.surveyQuestions.map((item, index)=>(
            <View key={index}>
              <Text Text style={styles.subheading1}> { item } </Text>
              <TextInput
                editable
                style={styles.input}
                onChangeText={(text) => { this.state.answers[index] = text }}>
              </TextInput>
            </View>
            )
          )}
          </View>

          <View style={styles.buttonsView}>
          <TouchableOpacity
            style={styles.journeyButton}
            onPress={this.onSubmit}>
            <Text style={styles.buttonText}>SUBMIT</Text>
          </TouchableOpacity>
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
  submitButton:{
    marginTop: 50,
    marginVertical: 10,
    width: "70%",
    alignSelf: "center",
    bottom: 10,
    borderRadius: 50
  },
  submitButtonText:{
    color: "white",
    fontSize: 15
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

