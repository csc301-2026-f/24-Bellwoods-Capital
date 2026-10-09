import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Alert,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Share,
} from "react-native";
import { registerForPushNotificationsAsync } from "./networkingHelpers/notifications";
import * as Notifications from "expo-notifications";
import { LogBox } from "react-native";
import { Modal, Portal, Button } from "react-native-paper";
import url from "./networkingHelpers/BackendURL";

// The following lines were added to ignore warnings when testing with Expo Go.
// I got them from this post:
// https://stackoverflow.com/questions/35309385/how-do-you-hide-the-warnings-in-react-native-ios-simulator
// LogBox.ignoreLogs(['Warning: ...']); // Ignore log notification by message
// LogBox.ignoreAllLogs();//Ignore all log notifications

export const NetworkContext = React.createContext({
  // User Authentication and info
  token: null,
  isAuthenticated: false,
  isLoading: true,
  isAdmin: false,
  username: "",
  // showNotification: false,


  //Phone number
  setUserNumber: (inputNumber) => {},
  numberIsConnected: (inputNumber) => {},

  signUp: () => {},
  signIn: async () => {},
  signOut: () => {},
  loadToken: () => {},
  getUserMeta: () => {},
  getUserEmail: () => {},
  ForgotPassword: () => {},
  // Cached data and methods to retrieve it
  journeys: [],
  buddies: "",
  registerSuccess: "",
  buddy_requests: "",
  userInfo: {
    firstname: "",
    lastname: "",
    age: -1,
    level: 0,
    xpCarryover: 0,
    levelXpRequirement: 0, 
    phoneNumber: -1,
  },
  messageThread: [],
  chats: [],
  curr_chat_id: -1,
  streak: null,
  interests: null,

  getJourneys: async () => {},
  getIncompleteJourney: () => {},
  getStreak: async () => {},

  // Methods to retrieve non-cached data
  getJourneyInfo: () => {},
  getJourneyProgress: () => {},

  deleteUser: () => {},

  // Methods to complete a quest
  activateJourney: () => {},
  completeQuest: () => {},
  completeSubmittedQuest: () => {},
  checkThirdJourney: () => {},
  dropJourney: () => {},
  getActiveJourneys: () => {},
  checkCompleteJourney: () => {},
  getAllQuests: () => {},
  getUserQuests: () => {},
  getPlaylistQuests: () => {},
  getSharedQuests: () => {},
  addToPlaylist: () => {},
  removeFromPlaylist: () => {},
  finishJourney: () => {},
  addUserSubmittedQuest: () => {},
  deleteUserSubmittedQuest: () => {},
  addSharedQuest: () => {},

  // BuddyRequest
  updateSuggestedUsers: async(keyWord) => {},
  getRealName: async(user) => {},
  sendBuddyRequest: () => {},
  acceptBuddyRequest: async(buddy) => {},
  rejectBuddyRequest: () => {},
  fetchBuddyRequest: () => {},
  sendNotification: () => {},

  // submit a journey or quest
  uploadJourney: () => {},
  newQuest: () => {},

  // Alerts
  displayNoConnectionAlert: () => {},
  displayInvalidInfoAlert: () => {},
  phoneFailAlert: () => {},

  //Messages
  getChats: () => {},
  getAllChatMessages: () => {},
  getAllChatLastAccessTimes: () => {},
  updateChatLastAccessTime: (chat_id) => {},
  sendMessage: (chat_id, text) => {},
  sendSystemMessage: (chat_id, text) => {},
  sendSharedQuestMessage: () => {},
  sendSharedSubmittedQuestMessage: () => {},
  sendQuestSuccessMessage: () => {},
  sendSubmittedQuestSuccessMessage: () => {},
  sendQuestResponseMessage: () => {},
  sendSubmittedQuestResponseMessage: () => {},
  createChat: () => {},

  // Methods related to Surveys and Survey Data
  getSurveyInfo: () => {},
  setQuestionData: () => {},

  // Methods Related to user Interests
  getUserInterests: () => {},
  setUserInterests: () => {},

  // Methods Related to User Statistics
  getMostCompletedQuests: () => {},
  getAvgRating: () => {},

  // Methods relating to Achievements
  getAllAchievements: async () => {},
});

export class NetworkContextProvider extends React.Component {
  state = {
    token: null,
    isAuthenticated: false,
    isLoading: true,
    isAdmin: false,
    // showNotification: false,
    username: "",
    registerSuccess: "",
    journeys: [],
    incompleteJourney: {
      description: "",
      id: null,
      media: null,
      name: "",
      quests: [],
    },
    streak: null,
    interests: null,

    buddies: [],
    buddy_requests: [],
    prev_buddy_requests: [],

    userInfo: {
      firstname: "",
      lastname: "",
      age: -1,
      level: 0,
      xpCarryover: 0,
      levelXpRequirement: 0,
      phoneNumber: -1,
    },

    messageThread: [],
    chats: [],
    curr_chat_id: -1,
  };

  //Phone number
  setUserNumber = async (inputNumber) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        user: this.state.user,
        phone_number: inputNumber,
      }),
    };
    console.log(this.state.username);
    console.log(inputNumber);
    try {
      let fetchResponse = await fetch(url + "/api/auth/set-phone-number/", data);

      //Debugging purposes:
      // let rawResponseText = await fetchResponse.text();
      // console.log('Raw response text:', rawResponseText);
      
      let respJson = await fetchResponse.json();
      if (fetchResponse.status != 200){
        this.phoneFailAlert(respJson.error);
      } else {
        console.log("connected phone number properly");
      }
    } catch (e) {
      console.log("failed to connect phone number");
      console.log(e);
    }
  };


  numberIsConnected = async (inputNumber) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        phone_number: inputNumber,
      }),
    };
    try {
      let fetchResponse = await fetch(url + "/api/auth/get-user-with-phone-number/", data);
      let respJson = await fetchResponse.json();

      if (fetchResponse.status != 200){
        return { linked: false, username: "" };
      } else {
        const username = respJson.response;
        return { linked: true, username };
      }
    } catch (e) {
      console.log("failed to find a user with such a phone number");
      console.log(e);
    }
  };

  // Send new user registration date to the server, get new token
  signUp = async (username, password, email, firstName, lastName, age, sex, phone_number) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        firstname: firstName,
        lastname: lastName,
        username: username,
        email: email,
        password: password,
        age: age,
        sex: sex,
        ...(phone_number && phone_number !== "" && { phone_number: phone_number }),
      }),
    };

    console.log("PHONE NUMBER: " + phone_number);
  
    //Changed register function on the backend will accomdate for the phone number
    try {
      let fetchResponse = await fetch(url + "/api/auth/register/", data);
      let respJson = await fetchResponse.json();
      console.log("fetchResponse.ok value:");
      console.log(fetchResponse.ok)

      if (!fetchResponse.ok) {
        this.registerFailAlert(respJson);
        console.log(respJson);
        this.setState({
          registerSuccess: "f",
        });
      } else {
        this.registerSuccessAlert();
        console.log("The user was registered, not activated yet.");
        this.setState({
          registerSuccess: "t",
        });
      }
    } catch (e) {
      console.log("signUp fails");
      console.log(e);
    }
  };

  // Send username/password to the server, get token
  signIn = async (login, password) => {
    console.log("Username:" + login);
    // Check that the user has activated their account before trying to sign in
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/is_active/?username=" + login,
        data
      );
      let respJson = await fetchResponse.json();
      if (respJson.active == false) {
        this.notActivatedAlert();
        return;
      } else if (respJson.active == "Unsuccessful") {
        this.WrongPasswordAlert();
        return;
      }
    } catch (e) {
      console.log("Activation check failed");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return;
    }
    const data2 = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        username: login,
        password: password,
      }),
    };
    try {
      let fetchResponse = await fetch(url + "/api/auth/login/", data2);
      let respJson = await fetchResponse.json();

      if (respJson.token) {
        console.log("Authenticated!");
        this.setState({
          token: respJson.token,
          isAuthenticated: true,
          username: login,
        });
        await this.setToken(respJson.token);
        await AsyncStorage.setItem("username", login);
        await this.checkIfAdmin();
        await this.getUserMeta();
        await registerForPushNotificationsAsync(this.state.token); // not using those notifications right now
      } else {
        console.log("Authentication Failed!");
        this.WrongPasswordAlert();
        // await this.fetchBuddy();
        // await this.fetchBuddyRequest();
      }
    } catch (e) {
      console.log("signIn failed");
      console.log(e);
      this.displayNoConnectionAlert(e);
    }
  };

  // SignOut
  signOut = async () => {
    this.setState({
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      username: "",
      buddies: [],
      buddy_requests: [],
      streak: null,
    });
    console.log("SignOut called");
    // Cancel all scheduled notifications as user signed out
    // await Notifications.cancelAllScheduledNotificationsAsync().then(() => {
    //   console.log('All scheduled notifications cancelled as user signed out.')
    // }).catch(() => {
    //   console.log('Error cancelling scheduled notifications')
    // })

    await fetch(url + "/api/auth/set-expo-token/", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        expo_token: "",
      }),
    })
      .then((response) => response.json())
      .then((data) => console.log(data));

    await this.removeToken();
  };

  //Send forgot password email to the user
  ForgotPassword = async (email) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        email: email,
      }),
    };
    try {
      let fetchResponse = await fetch(url + "/api/auth/reset_password/", data);
      let respJson = await fetchResponse.json();
      if (respJson.response == "Unsuccessful") {
        this.forgotFailAlert();
        this.setState({
          registerSuccess: "f",
        });
      } else {
        this.forgotSuccessAlert();
        console.log("Forgot password request successfully recorded.");
        this.setState({
          registerSuccess: "t",
        });
      }
    } catch (e) {
      console.log("ForgotPassword fails");
      console.log(e);
    }
  };

  deleteUser = async () => {
    const data = {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      console.log("1");
      let fetchResponse = await fetch(url + "/api/auth/delete_user/", data);
      console.log("2");
      console.log(fetchResponse.response);

      let respJson = await fetchResponse.json();
      console.log("3");

      if (respJson.response == "User deleted successfully.") {
        console.log("User deleted successfully.");
        try {
          this.signOut();
        } catch (e) {
          console.log(e);
        }
      } else {
        console.log("Forgot password request successfully recorded.");
        this.setState({
          registerSuccess: "t",
        });
      }
    } catch (e) {
      console.log("delete fails");
      console.log(fetchResponse);
      console.log(e);
    }
  };

  controller = new AbortController();

  componentWillUnmount() {
    this.controller.abort();
  }

  // Load token
  loadToken = async () => {
    await AsyncStorage.getItem("token").then(async (value) => {
      if (value == null) {
        this.setState({
          token: null,
          isAuthenticated: false,
          isLoading: false,
        });
      } else {
        if (await this.isValidToken(value)) {
          this.setState({
            token: value,
            isAuthenticated: true,
            isLoading: false,
          });
          // registerForPushNotificationsAsync(); // not using those notifications right now
        } else {
          await this.removeToken();
          this.setState({
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      }
    });
    await this.checkIfAdmin();

    AsyncStorage.getItem("username").then((value) => {
      this.setState({ ...this.state, username: value });
    });
  };

  // Set token
  setToken = async (token) => {
    await AsyncStorage.setItem("token", token);
  };

  // Remove token from the storage
  removeToken = async () => {
    await AsyncStorage.removeItem("token");
  };

  // Check if a token is valid
  isValidToken = async (token) => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + token,
      },
    };
    try {
      let response = await fetch(url + "/api/auth/is_valid_token/", data);
      if (response.status == 401) {
        return false;
      }
      return true;
    } catch (e) {
      return true;
    }
  };

  // Check if user is an Admin
  checkIfAdmin = async () => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let response = await fetch(url + "/api/auth/is_admin/", data);
      let respJson = await response.json();
      if (respJson.status) {
        this.setState({
          isAdmin: true,
        });
        return true;
      }
      return false;
    } catch (e) {
      console.log("checkIfAdmin fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return false;
    }
  };

  getUserMeta = async () => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let response = await fetch(url + "/api/auth/get_user_meta/", data);
      let respJson = await response.json();
      this.setState({
        userInfo: {
          firstname: respJson.firstname,
          lastname: respJson.lastname,
          age: respJson.age,
          level: respJson.level,
          xpCarryover: respJson.xp_carryover,
          levelXpRequirement: respJson.level_xp_requirement,
          phoneNumber: respJson.phone_number,
        },
      });
      return respJson;
    } catch (e) {
      console.log("getUserMeta fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
    }
  };

  // Get the logged-in user's email
  getUserEmail = async () => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let response = await fetch(url + "/api/auth/get-user-email/", data);
      let email = await response.json();
      return email.email;
    } catch (e) {
      console.log("getUserEmail fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
    }
  };

  // Get journeys from the server
  getJourneys = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(url + "/api/journeys/", data);
      let respJson = await fetchResponse.json();
      //console.log(respJson)
      this.setState({
        journeys: respJson,
      });
    } catch (e) {
      console.log("getJourneys fails");
      console.log(e);
      this.displayGetJourneyAlert();
    }
  };

  // Get the current streak for the given user
  getStreak = async (stats) => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(url + "/api/progress/get-streak", data);
      let respJson = await fetchResponse.json();
      // Early return when updating network context state is
      // not required e.g. when fetching statistics
      if (stats) {
        return respJson;
      }
      this.setState({
        streak: respJson,
      });
    } catch (e) {
      console.log("getStreak failed");
      console.log(e);
    }
  };

  // Get the information of the incomplete journey
  getIncompleteJourney = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/progress/incompleteJourney/",
        data
      );
      if (fetchResponse == null) {
        return null;
      }
      let respJson = await fetchResponse.json();
      // this.setState({
      //   incompleteJourney: {
      //     description: respJson.description,
      //     id: respJson.id,
      //     media: respJson.media,
      //     name: respJson.name,
      //     quests: respJson.quests
      //   }
      // });
      return respJson;
    } catch (e) {
      console.log("getIncomepleteJourney fails");
      console.log(e);
      this.displayNoDailyQuestAlert();
      return null;
    }
  };

  // Get info of a particular journey with given id
  getJourneyInfo = async (journeyId) => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/journeys/" + journeyId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      // let Response = await fetch(
      //    url + "api/journeys/" + journeyId + "/quests/", data);

      // const Json = await Response.json();
      // respJson.quests = Json;
      return respJson;
    } catch (e) {
      console.log("getJourneyInfo fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  // Get progress of a particular journey with given id
  getJourneyProgress = async (journeyId) => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    if (!journeyId) {
      return [];
    }

    try {
      let fetchResponse = await fetch(
        url + "/api/progress/getJourneyProgressNew/" + journeyId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      return respJson.data;
    } catch (e) {
      console.log("getJourneyProgress fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  activateJourney = async (journeyId) => {
    const data = {
      method: "POST",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/active_journeys/" + journeyId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      this.displayActivateJourneyAlert();

      return respJson;
    } catch (e) {
      console.log("activateJourney fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  startJourneyProgress = async (journeyId) => {
    const data = {
      method: "POST",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/progress/startJourney/" + journeyId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("startJourneyProgress fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  // Drop a journey based on the given jid
  dropJourney = async (journeyId) => {
    const data = {
      method: "DELETE",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/progress/dropJourney/" + journeyId + "/",
        data
      );
      let response = await fetch(
        url + "/api/auth/active_journeys/" + journeyId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      const respJ = await response.json();
      // this.displayDropJourneyAlert();
      if (respJson.success == "Success" && respJ.response == "Success") {
        return respJson;
      } else {
        return null;
      }
    } catch (e) {
      console.log("dropJourney fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  finishJourney = async (journeyId) => {
    const data = {
      method: "DELETE",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let response = await fetch(
        url + "/api/auth/active_journeys/" + journeyId + "/",
        data
      );
      const respJ = await response.json();
      if (respJ.response == "Success") {
        return respJ;
      } else {
        return null;
      }
    } catch (e) {
      console.log("finishJourney fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  getActiveJourneys = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/get_active_journeys/",
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("getActiveJourneys fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  // Set a particular quest to be complete with given id
  completeQuest = async (
    journeyId,
    questId,
    answer,
    feelingRating,
    questRating,
    surveyAnswer,
    numericField
  ) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        jid: journeyId,
        answer: answer,
        feeling_rating: feelingRating,
        quest_rating: questRating,
        survey_answer: surveyAnswer,
        numeric_field: numericField,
      }),
    };
    const datata = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/progress/completeQuest/" + questId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      if (journeyId == "Playground") {
        return [];
      }
      let fetchresp = await fetch(
        url + "/api/progress/checkCompleteJourney/" + journeyId + "/",
        datata
      );
      const respJ = await fetchresp.json();
      // if(respJ.response == "true"){
      //   return true
      // }
      return respJson;
    } catch (e) {
      console.log("completeJourney fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  // Set a particular quest to be complete with given id
  completeSubmittedQuest = async (
    questId,
    answer,
    feelingRating,
    questRating,
    surveyAnswer,
    numericField
  ) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        answer: answer,
        feeling_rating: feelingRating,
        quest_rating: questRating,
        survey_answer: surveyAnswer,
        numeric_field: numericField,
      }),
    };
    try {
      console.log("i am here");
      let fetchResponse = await fetch(
        url + "/api/progress/completeSubmittedQuest/" + questId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      return [];
    } catch (e) {
      console.log("completeJourney fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  // submit journey
  uploadJourney = async (
    journeyName,
    journeyDescription,
    quests,
    emaill,
    namae
  ) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        name: journeyName,
        description: journeyDescription,
        email: emaill,
        user_name: namae,
        quests: quests,
      }),
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/journeys/submit-journeys",
        data
      );
      const respJson = await fetchResponse.json();
      if (!fetchResponse.ok) {
        throw new Error();
      } else {
        this.displaySuccessAlert();
      }
      return respJson;
    } catch (e) {
      console.log("uploadJourney fails");
      console.log(e);
      this.displayInvalidInfoAlert();
      return [];
    }
  };

  checkCompleteJourney = async (jid) => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/progress/checkCompleteJourney/" + jid + "/",
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("checkCompleteJourney fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  checkThirdJourney = async (jid) => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/get_active_journeys/",
        data
      );
      const respJson = await fetchResponse.json();
      const respLis = [];
      for (let i = 0; i < respJson.length; i++) {
        respLis.push(respJson[i].id);
      }
      if (respLis.length >= 2 && !respLis.includes(jid)) {
        this.displayThirdJourneyAlert();
        return null;
      }
      return respJson;
    } catch (e) {
      console.log("checkThirdJourney fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  fetchQuestHistory = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(url + "/api/questdata/gethistory/", data);
      const respJson = await fetchResponse.json();
      console.log("hehehe ", respJson);
      return respJson;
    } catch (e) {
      console.log("fetchQuestHistory fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  getAllQuests = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(url + "/api/journeys/allquests/", data);
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("getAllQuests fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  getUserQuests = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(url + "/api/journeys/userquests/", data);
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("getUserQuests fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  getPlaylistQuests = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/get-user-playlist/",
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("getPlaylistQuests fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  getSharedQuests = async () => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/journeys/sharedquests/",
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("getSharedQuests fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  addToPlaylist = async (questID) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
      body: JSON.stringify({
        quest_id: questID,
        loop: -1,
      }),
    };
    try {
      let fetchResponse = await fetch(
        url + `/api/auth/add-user-quest-playlist/${questID}/`,
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("addToPlaylist fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  addUserSubmittedQuest = async (questID) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
    };
    try {
      let fetchResponse = await fetch(
        url + `/api/auth/add-user-submitted-quest-playlist/${questID}/`,
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("addToPlaylist fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  removeFromPlaylist = async (questID, isUserQuest) => {
    const data = {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
      body: JSON.stringify({
        is_user_quest: isUserQuest,
      }),
    };
    try {
      let fetchResponse = await fetch(
        url + `/api/auth/delete-playlist-quest/${questID}/`,
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("removeFromPlaylist fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };

  // Delete a user submitted quest from the database
  deleteUserSubmittedQuest = async (questID) => {
    // make breakpoint here, so that we can see the response from the server in console
    console.log("deleteUserSubmittedQuest called");
    const data = {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
    };
    try {
      let fetchResponse = await fetch(
        url + `/api/auth/delete-user-submitted-quest/${questID}/`,
        data
      );
      const respJson = await fetchResponse.json();
      console.log(
        "deleteUserSubmittedQuest response:" + JSON.stringify(respJson)
      );
      return respJson;
    } catch (e) {
      console.log("deleteUserSubmittedQuest fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };


  addSharedQuest = async (questID) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
    };
    console.log(this.state.token);
    try {
      let fetchResponse = await fetch(
        url + `/api/auth/add-shared-user-quest/${questID}/`,
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("addSharedQuest fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };


  // Get the information of a particular survey given it's surveyID
  getSurveyInfo = async (surveyId) => {
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/survey/" + surveyId + "/",
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("getSurveyInfo fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  setQuestionData = async (surveyId, questionId, answer) => {
    const data = {
      method: "POST",
      headers: {
        Authorization: "Token " + this.state.token,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        survey: surveyId,
        survey_answer: answer,
      }),
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/surveydata/set-question-data/" + questionId,
        data
      );
      const respJson = await fetchResponse.json();
      return respJson;
    } catch (e) {
      console.log("setQuestionData fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  // Obtain the current interests of this user from their metadata
  getUserInterests = async () => {
    // Define our get response
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      // Fetch the user's interests from the user's meta data
      let response = await fetch(url + "/api/auth/get_user_meta/", data);
      let respJson = await response.json();

      // Set the user's current interests to this and return
      this.setState({ interests: respJson.interests });
      return respJson.interests;
    } catch (e) {
      console.log("getUserInterests fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return [];
    }
  };

  /*
    METHODS RELATED TO USER STATISTICS
  */

  getMostCompletedQuests = async (count, days) => {
    // request
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };

    // Modify url depending on arguments
    let apiNav = "/api/questdata/get-most-frequent-quests/" + count;
    if (days) {
      apiNav += "/" + days;
    }

    // Try to fetch
    try {
      let fetchResponse = await fetch(url + apiNav, data);
      let respJson = await fetchResponse.json();
      if (!fetchResponse.ok) {
        console.log("not a 200 response");
        return;
      }
      return respJson;
    } catch (e) {
      console.log("getMostCompletedQuests fails");
      console.log(e);
      return [];
    }
  };

  getAvgRating = async () => {
    // request
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };

    // Try to fetch
    try {
      let fetchResponse = await fetch(
        url + "/api/questdata/get-avg-rating/",
        data
      );
      let respJson = await fetchResponse.json();
      if (!fetchResponse.ok) {
        console.log("not a 200 response");
        return null;
      }
      return respJson;
    } catch (e) {
      console.log("getAvgRating fails");
      console.log(e);
      return null;
    }
  };

  getAllAchievements = async () => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };

    // Try to fetch
    try {
      let fetchResponse = await fetch(
        url + "/api/achievements/get-achievements/",
        data
      );
      let respJson = await fetchResponse.json();
      if (!fetchResponse.ok) {
        console.log("Failed to get achievements; non-200 response");
        return null;
      }
      // console.log(respJson.data);
      // console.log(respJson);
      return respJson;
    } catch (e) {
      console.log("getAllAchivements failed unexpectedly!");
      console.log(e);
      return null;
    }
  };

  getRealName = async (user) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        username: user
      }),
    };
    console.log(user);
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/get-name-with-username/",
        data
      );
      if (!fetchResponse.ok){
        console.log("error finding the user's real name");
        let respJson = await fetchResponse.json();
        console.log('Raw response text:', respJson.response);
        return;
      } else {
        let respJson = await fetchResponse.json();
        realName = respJson.response;
        console.log(realName);
        return realName;
      }
    } catch (e){
      console.log("finding matching users failed");
      console.log(e);
    }

  }

  updateSuggestedUsers = async (keyWord) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        from: this.state.username,
        to: keyWord,
      }),
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/get-users-with-search/",
        data
      );
      if (!fetchResponse.ok){
        let rawResponseText = await fetchResponse.text();
        console.log('Raw response text:', rawResponseText);
        console.log("error finding all users with the keyword");
        return;
      } else {
        let respJson = await fetchResponse.json();
        userList = respJson.response;
        //Debugging purposes
        //console.log(userList); 
        return userList;
      }
    } catch (e){
      console.log("finding matching users failed");
      console.log(e);
    }
  }

  sendBuddyRequest = async (buddy) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        from: this.state.username,
        to: buddy,
      }),
    };
    if (buddy == this.state.username) {
      this.SameNameAlert();
    } else {
      try {
        let fetchResponse = await fetch(
          url + "/api/auth/send_buddy_request/",
          data
        );
        if (!fetchResponse.ok) {
          console.log(
            "the response to /api/auth/send_buddy_request/ was not a 200 response"
          );
          return;
        }
        let respJson = await fetchResponse.json();
        if (respJson.response == "Buddy request sent!") {
          this.buddyRequestSuccessAlert(buddy);
        } else if (respJson.response == "Buddy request already sent!") {
          this.buddyRequestSuccessAlert(buddy);
        } else if (respJson.response == "Same User") {
          this.SameNameAlert();
        } else if (respJson.response == "Already buddy!") {
          this.alreadyBuddyRequestSuccessAlert();
        } else if (respJson.response == "No such user") {
          this.noUserAlert();
        } else if (respJson.response == "Buddies") {
          this.nowBuddiesAlert();
        }
      } catch (e) {
        console.log("sendBuddyRequest fails");
        console.log(e);
      }
    }
  };

  // new quest
  newQuest = async (
    name,
    description, // This should be deleted when the description field is deleted.
    user_name,
    email,
    survey_question,
    estimated_time,
    difficulty,
    media,
    for_main,
    numericDescription,
    numericUnit,
    instructions,
    explanation
  ) => {
    console.log(media);
    const form = new FormData();
    form.append("name", name);
    form.append("description", description) // This should be deleted when the description field is deleted.
    form.append("user_name", user_name);
    form.append("email", email);
    form.append("survey_question", survey_question);
    form.append("estimated_time", estimated_time);
    form.append("difficulty", difficulty);
    form.append("for_main", for_main);
    form.append("instructions", instructions)
    form.append("explanation", explanation)
    if (media)
      form.append("media", {
        uri: media.uri,
        name: "image.jpg",
        type: "image/jpeg",
      });
    if (numericDescription) {
      console.log(numericDescription);
      form.append("numeric_description", numericDescription);
      form.append("numeric_field", 0);
    }
    if (numericUnit) {
      console.log(numericUnit);
      form.append("numeric_unit", numericUnit);
    }
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "multipart/form-data",
        // "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      // body: JSON.stringify({
      //   name: name,
      //   description: description,
      //   user_name: user_name,
      //   email: email,
      //   survey_question: survey_question,
      //   estimated_time: estimated_time,
      //   difficulty: difficulty,
      //   media: media,
      //   for_main: for_main
      // }),
      body: form,
    };
    // console.log(form);
    try {
      console.log("i am here");
      let fetchResponse = await fetch(url + "/api/journeys/new-quest", data);
      console.log("i am here too");
      const respJson = await fetchResponse.json();
      console.log("i am here as well");
      if (!fetchResponse.ok) {
        console.log(respJson);
        throw new Error();
      } else {
        this.newQuestSuccessAlert();
      }
      return respJson;
    } catch (e) {
      console.log("newQuest fails");
      console.log(e);
      this.displayInvalidInfoAlert();
      return [];
    }
  };

  acceptBuddyRequest = async (buddy) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        from: buddy,
        to: this.state.username,
      }),
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/accept_buddy_request/",
        data
      );
    } catch (e) {
      console.log("acceptBuddyRequest fails");
      console.log(e);
    }
  };

  rejectBuddyRequest = async (buddy) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        from: buddy,
        to: this.state.username,
      }),
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/reject_buddy_request/",
        data
      );
    } catch (e) {
      console.log("rejectBuddyRequest fails");
      console.log(e);
    }
  };

  sendNotification = async () => {
    console.log("Sending notification for new buddy request");
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "New Buddy Request",
        body: "You have a new buddy request!",
        data: { data: "additional data goes here" },
      },
      trigger: null, // Immediate trigger
    });
  };

  fetchBuddyRequest = async () => {
    console.log("fetchBuddyRequest called");
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: null,
      },
      body: JSON.stringify({
        user: this.state.username,
      }),
    };
    try {
      const response = await fetch(
        url + "/api/auth/fetch_buddy_request/",
        data
      );
      const responseData = await response.json();
      const newBuddyRequests = responseData.requests;

      // Set the state with the new buddy requests and also update the previous buddy requests
      this.setState((prevState) => {
        // Determine new buddy requests by comparing with the previous state
        const isNewRequest = newBuddyRequests.some(
          (newRequest) => !prevState.buddy_requests.includes(newRequest)
        );

        console.log(prevState.buddy_requests);
        console.log(newBuddyRequests);
        // If there are new requests, send a notification
        if (isNewRequest) {
          this.sendNotification();
        }

        return {
          buddy_requests: newBuddyRequests,
          prev_buddy_requests: prevState.buddy_requests, // Update previous buddy requests
        };
      });

      return newBuddyRequests;
    } catch (e) {
      console.log("fetchBuddyRequest fails");
      console.log(e);
      return e;
    }
  };

  fetchBuddy = async () => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        user: this.state.username,
      }),
    };
    try {
      return fetch(url + "/api/auth/fetch_buddy/", data)
        .then((response) => response.json())
        .then((data) => {
          this.setState({
            buddies: data.requests,
          });
          return data.requests;
        });
    } catch (e) {
      console.log("fetchBuddy fails");
      console.log(e);
      return e;
    }
  };


  getChats = async () => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",

        Authorization: "Token " + this.state.token,
      },
    };
    try {
      return fetch(url + "/api/messages/chats", data)
        .then((response) => response.json())
        .then((data) => {
          this.setState({
            chats: data,
          });
          return data;
        });
    } catch (e) {
      console.log("getChats fails");
      console.log(e);
      return e;
    }
  };

  getAllChatMessages = async (chat_id) => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      return fetch(url + "/api/messages/all/" + chat_id, data)
        .then((response) => response.json())
        .then((data) => {
          this.setState({
            messageThread: data.messages,
          });
          return data.messages;
        });
    } catch (e) {
      console.log("getAllChatMessages fails");
      console.log(e);
      return e;
    }
  };

  getNumUnreadMessages = async (chat_id) => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      return fetch(url + "/api/messages/get-num-unread-messages/" + chat_id, data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("getNumUnreadMessages failed");
      console.log(e);
      return null;
    }
  }

  getMostRecentMessageTime = async (chat_id) => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      const response = await fetch(url + "/api/messages/" + chat_id, data);
      const responseData = await response.json();
      if (responseData.latest_message_time === -1) {
        return null;
      }

      return new Date(responseData.latest_message_time);
    } catch (e) {
      console.log("getMostRecentMessage fails");
      console.log(e);
      return e;
    }
  };

  getAllChatLastAccessTimes = async () => {
    const data = {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      return fetch(url + "/api/messages/get-all-chat-last-access-times", data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("getAllChatLastAccessTimes failed");
      console.log(e);
      return null;
    }
  }

  updateChatLastAccessTime = async (chat_id) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        chat_id: chat_id,
      }),
    };

    try {
      return fetch(url + "/api/messages/update-chat-last-access-time", data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("updateChatLastAccessTime failed");
      console.log(e);
      return null;
    }
  };

  sendMessage = async (chat_id, msg_content) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        chat_id: chat_id,
        content: msg_content,
      }),
    };

    try {
      return fetch(url + "/api/messages/send", data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("sendMessage fails");
      console.log(e);
      return e;
    }
  };

  sendSystemMessage = async (chat_id, msg_content) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        chat_id: chat_id,
        content: msg_content,
        message_type: "system",
      }),
    };

    try {
      return fetch(url + "/api/messages/send", data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("sendSystemMessage fails");
      console.log(e);
      return e;
    }
  };

  sendSharedQuestMessage = async (chat_id, quest_id) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        chat_id: chat_id,
        content: "Check out this quest!",
        quest_id: quest_id,
        message_type: "share quest",
      }),
    };

    try {
      return fetch(url + "/api/messages/send", data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("sendSharedQuestMessage fails");
      console.log(e);
      return e;
    }
  };

  sendSharedSubmittedQuestMessage = async (chat_id, quest_id) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        chat_id: chat_id,
        content: "Check out this quest!",
        quest_id: quest_id,
        message_type: "share submitted quest",
      }),
    };

    try {
      return fetch(url + "/api/messages/send", data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("sendSharedSubmittedQuestMessage fails");
      console.log(e);
      return e;
    }
  };

  sendQuestSuccessMessage = async (chatId, questId) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
      body: JSON.stringify({
        quest_id: questId,
        chat_id: chatId,
      }),
    };

    try {
      fetch(url + "/api/messages/send-quest-message", data)
        .then((response) => response.json())
        .then((data) => console.log(data))
        .catch((error) => console.error(error));
    } catch (error) {
      console.error(error);
    }
  };

  sendSubmittedQuestSuccessMessage = async (chatId, questId) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
      body: JSON.stringify({
        quest_id: questId,
        chat_id: chatId,
      }),
    };

    try {
      fetch(url + "/api/messages/send-submitted-quest-message", data)
        .then((response) => response.json())
        .then((data) => console.log(data))
        .catch((error) => console.error(error));
    } catch (error) {
      console.error(error);
    }
  };

  sendQuestResponseMessage = async (chatId, questId, questResponse) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
      body: JSON.stringify({
        quest_id: questId,
        chat_id: chatId,
        response: questResponse,
      }),
    };

    try {
      fetch(url + "/api/messages/send-quest-message", data)
        .then((response) => response.json())
        .then((data) => console.log(data))
        .catch((error) => console.error(error));
    } catch (error) {
      console.error(error);
    }
  };

  sendSubmittedQuestResponseMessage = async (
    chatId,
    questId,
    questResponse
  ) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token, // thriveapp user token
      },
      body: JSON.stringify({
        quest_id: questId,
        chat_id: chatId,
        response: questResponse,
      }),
    };

    try {
      fetch(url + "/api/messages/send-submitted-quest-message", data)
        .then((response) => response.json())
        .then((data) => console.log(data))
        .catch((error) => console.error(error));
    } catch (error) {
      console.error(error);
    }
  };


  // PATCH: rename a chat
  renameChat = async (chat_id, newName) => {
    const data = {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({ name: newName }),
    };

    try {
      const response = await fetch(`${url}/api/messages/rename/${chat_id}`, data);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.details || `Failed to rename chat (status ${response.status})`
        );
      }
      return response.json(); // returns updated chat {chat_id, name, members: [...]}
    } catch (exception) {
      console.log("renameChat fails");
      console.log(exception);
      return null;
    }
  };

  // POST: add a member to an existing chat
  addMemberToChat = async (chat_id, new_member_username) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        username: new_member_username,
      }),
    };

    try {
      const response = await fetch(
        `${url}/api/messages/add-member/${chat_id}`,
        data
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.details || `Failed to add member (status ${response.status})`
        );
      }
      // Typically returns { details: "<user> has been added successfully to <chatname>." }
      return response.json();
    } catch (exception) {
      console.log("addMemberToChat fails");
      console.log(exception);
      return null;
    }
  };




  createChat = async (chatName, members) => {
    const data = {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Token " + this.state.token,
      },
      body: JSON.stringify({
        name: chatName,
        members: members,
      }),
    };

    try {
      return fetch(url + "/api/messages/create-chat/", data)
        .then((response) => response.json())
        .then((data) => {
          return data;
        });
    } catch (e) {
      console.log("createChat fails");
      console.log(e);
      return e;
    }
  };

  deleteChat = async (chat_id) => {
    const data = {
      method: "DELETE",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let response = await fetch(url + "/api/messages/leave/" + chat_id, data);
      if (response.ok) {
        let respJson = await response.json();
        return respJson;
      } else {
        throw new Error(
          "Delete chat gave unexpected response: " + response.status
        );
      }
    } catch (exception) {
      console.log("deleteChat fails");
      console.log(exception);
      return null;
    }
  };

  sendRandomNonBuddyRequest = async () => {
    // sample-non-buddy/
    const data = {
      method: "GET",
      headers: {
        Authorization: "Token " + this.state.token,
      },
    };
    try {
      let fetchResponse = await fetch(
        url + "/api/auth/sample-non-buddy/",
        data
      );
      const respJson = await fetchResponse.json();
      if (Object.keys(respJson).includes("username")) {
        console.log("sending a random buddy request to", respJson["username"]);
        this.sendBuddyRequest(respJson["username"]);
      } else {
        this.noAvailableNonBuddyAlert(respJson["details"]);
      }
      return respJson;
    } catch (e) {
      console.log("sendRandomNonBuddyRequest fails");
      console.log(e);
      this.displayNoConnectionAlert(e);
      return null;
    }
  };
  // Alerts
  displayNoConnectionAlert = (e) => {
    Alert.alert("Error", String(e), [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  displayInvalidInfoAlert = () => {
    Alert.alert("Error", "Provided information incorrect, please try again", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  phoneFailAlert = (response) => {
    Alert.alert("Error", response, [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  displaySuccessAlert = () => {
    Alert.alert("Success!", "Your journey/quest is submitted successfully", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  newQuestSuccessAlert = () => {
    Alert.alert("Success!", "Your new quest can be found under 'Your Quests'", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  displayGetJourneyAlert = () => {
    Alert.alert("Connection Error", "Failed to get journeys", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  WrongPasswordAlert = () => {
    Alert.alert("Login Unsuccessful", "Wrong Username and/or Password", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  // hideNotification = () => {
  //   this.setState({
  //     showNotification: false,
  //   })
  // }

  onShare = async () => {
    try {
      const result = await Share.share({
        title: "Thrive Happiness App",
        message: "I just completed this journey! Check it out",
      });
    } catch (error) {
      alert(error.message);
    }
  };

  displayNoDailyQuestAlert = () => {
    Alert.alert("No Daily Quests", "Please start a new journey", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  displayThirdJourneyAlert = () => {
    Alert.alert(
      "Third Journey",
      "You've already had two journeys in progress. Please finish them before you start a new one",
      [
        {
          text: "Close",
          style: "cancel",
        },
        { text: "Drop a journey" },
      ]
    );
  };

  displayActivateJourneyAlert = () => {
    Alert.alert(
      "Journey Started",
      "You've successfully started this journey. Now you can start a quest on the Home page.",
      [{ text: "Close", style: "cancel" }]
    );
  };

  displayDropJourneyAlert = () => {
    Alert.alert("Drop Journey", "Successfully", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  registerSuccessAlert = () => {
    Alert.alert(
      "Registration Successful",
      "Please check your email inbox to complete registration",
      [
        {
          text: "Okay",
          style: "cancel",
        },
      ]
    );
  };

  registerFailAlert = (respJson) => {
    Alert.alert(
      "Registration Unsuccessful",
      respJson["response"],
      [
        {
          text: "Close",
          style: "cancel",
        },
      ]
    );
  };

  notActivatedAlert = () => {
    Alert.alert(
      "Account not activated",
      "Please check your email inbox and spam folders for the activation email",
      [
        {
          text: "Okay",
          style: "cancel",
        },
      ]
    );
  };

  forgotFailAlert = () => {
    Alert.alert(
      "Unsuccessful",
      "There is no account associated with this email address",
      [
        {
          text: "Close",
          style: "cancel",
        },
      ]
    );
  };

  forgotSuccessAlert = () => {
    Alert.alert("Successful", 
      "Please check your email to reset your password", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  buddyRequestSuccessAlert = (buddyName = null) => {
    if (buddyName == null) {
      Alert.alert(
        "Buddy Request Successful",
        "An accountability buddy request has been sent!",
        [
          {
            text: "Close",
            style: "cancel",
          },
        ]
      );
    } else {
      Alert.alert(
        "Buddy Request Successful",
        `A buddy request to the user "${buddyName}" has been sent!`,
        [
          {
            text: "Close",
            style: "cancel",
          },
        ]
      );
    }
  };

  noAvailableNonBuddyAlert = (errorMessage) => {
    Alert.alert(`${errorMessage}`, [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  alreadyBuddyRequestSuccessAlert = () => {
    Alert.alert("Already Buddies", "You two are already buddies!", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  noUserAlert = () => {
    Alert.alert("Buddy Request Unsuccessful", "The user does not exist", [
      {
        text: "Close",
        style: "cancel",
      },
    ]);
  };

  nowBuddiesAlert = () => {
    Alert.alert(
      "Buddy Request Successful",
      "Your buddy also sent you a buddy request so you two are officially buddy!",
      [
        {
          text: "Close",
          style: "cancel",
        },
      ]
    );
  };

  SameNameAlert = () => {
    Alert.alert(
      "Buddy Request Unsuccessful",
      "You can't send a buddy request to yourself",
      [
        {
          text: "Close",
          style: "cancel",
        },
      ]
    );
  };

  render() {
    return (
      <NetworkContext.Provider
        value={{
          // User auth and info
          token: this.state.token,
          isAuthenticated: this.state.isAuthenticated,
          isLoading: this.state.isLoading,
          isAdmin: this.state.isAdmin,
          username: this.state.username,
          signUp: this.signUp,
          signIn: this.signIn,
          signOut: this.signOut,
          getUserMeta: this.getUserMeta,
          getUserEmail: this.getUserEmail,
          getRealName: this.getRealName,
          updateSuggestedUsers: this.updateSuggestedUsers,
          sendBuddyRequest: this.sendBuddyRequest,
          acceptBuddyRequest: this.acceptBuddyRequest,
          rejectBuddyRequest: this.rejectBuddyRequest,
          loadToken: this.loadToken,
          forgotPassword: this.ForgotPassword,
          setUserNumber: this.setUserNumber,
          numberIsConnected: this.numberIsConnected,
          // Cached data and methods to retrieve them
          journeys: this.state.journeys,
          userInfo: this.state.userInfo,
          streak: this.state.streak,
          interests: this.state.interests,

          getJourneys: this.getJourneys,
          getIncompleteJourney: this.getIncompleteJourney,

          registerSuccess: this.state.registerSuccess,

          buddies: this.state.buddies,
          buddy_requests: this.state.buddy_requests,

          messageThread: this.state.messageThread,
          chats: this.state.chats,
          curr_chat_id: this.state.curr_chat_id,

          // Methods to retrieve non-cached data
          getJourneyInfo: this.getJourneyInfo,
          getJourneyProgress: this.getJourneyProgress,
          getStreak: this.getStreak,

          // Methods for setting and retriving user interest data
          getUserInterests: this.getUserInterests,

          // Methods for surveys
          getSurveyInfo: this.getSurveyInfo,
          setQuestionData: this.setQuestionData,

          deleteUser: this.deleteUser,

          // Method to complete quest
          getActiveJourneys: this.getActiveJourneys,
          activateJourney: this.activateJourney,
          completeQuest: this.completeQuest,
          completeSubmittedQuest: this.completeSubmittedQuest,
          checkThirdJourney: this.checkThirdJourney,
          getAllQuests: this.getAllQuests,
          getUserQuests: this.getUserQuests,
          getPlaylistQuests: this.getPlaylistQuests,
          getSharedQuests: this.getSharedQuests,
          addToPlaylist: this.addToPlaylist,
          removeFromPlaylist: this.removeFromPlaylist,
          dropJourney: this.dropJourney,
          checkCompleteJourney: this.checkCompleteJourney,
          finishJourney: this.finishJourney,
          addUserSubmittedQuest: this.addUserSubmittedQuest,
          deleteUserSubmittedQuest: this.deleteUserSubmittedQuest,
          addSharedQuest: this.addSharedQuest,

          // methods to submit user-defined quest / journey
          uploadJourney: this.uploadJourney,
          newQuest: this.newQuest,

          // Alerts
          displayNoConnectionAlert: this.displayNoConnectionAlert,
          displayInvalidInfoAlert: this.displayInvalidInfoAlert,
          displayCompleteJourneyAlert: this.displayCompleteJourneyAlert,
          displayActivateJourneyAlert: this.displayActivateJourneyAlert,
          displayDropJourneyAlert: this.displayDropJourneyAlert,
          WrongPasswordAlert: this.WrongPasswordAlert,
          registerFailAlert: this.registerFailAlert,
          registerSuccessAlert: this.registerSuccessAlert,
          buddyRequestSuccessAlert: this.buddyRequestSuccessAlert,
          SameNameAlert: this.SameNameAlert,
          nowBuddiesAlert: this.nowBuddiesAlert,
          noUserAlert: this.noUserAlert,
          alreadyBuddyRequestSuccessAlert: this.alreadyBuddyRequestSuccessAlert,

          fetchBuddyRequest: this.fetchBuddyRequest,
          fetchBuddy: this.fetchBuddy,

          //Messages
          getChats: this.getChats,
          getAllChatMessages: this.getAllChatMessages,
          getAllChatLastAccessTimes: this.getAllChatLastAccessTimes,
          updateChatLastAccessTime: this.updateChatLastAccessTime,
          getNumUnreadMessages: this.getNumUnreadMessages,
          getMostRecentMessageTime: this.getMostRecentMessageTime,
          sendMessage: this.sendMessage,
          sendSystemMessage: this.sendSystemMessage,
          sendSharedQuestMessage: this.sendSharedQuestMessage,
          sendQuestSuccessMessage: this.sendQuestSuccessMessage,
          sendQuestResponseMessage: this.sendQuestResponseMessage,
          sendSharedSubmittedQuestMessage: this.sendSharedSubmittedQuestMessage,
          sendSubmittedQuestSuccessMessage:
            this.sendSubmittedQuestSuccessMessage,
          sendSubmittedQuestResponseMessage:
            this.sendSubmittedQuestResponseMessage,
          createChat: this.createChat,
          deleteChat: this.deleteChat,
          
          renameChat: this.renameChat,
          addMemberToChat: this.addMemberToChat,

          //Quest history
          fetchQuestHistory: this.fetchQuestHistory,

          //Send random buddy requests
          sendRandomNonBuddyRequest: this.sendRandomNonBuddyRequest,

          // Methods for User Statistics
          getMostCompletedQuests: this.getMostCompletedQuests,
          getAvgRating: this.getAvgRating,

          // Methods for Achievements
          getAllAchievements: this.getAllAchievements,
        }}
      >
        {this.props.children}
      </NetworkContext.Provider>
    );
  }
}
