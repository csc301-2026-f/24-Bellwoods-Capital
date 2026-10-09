import "react-native-gesture-handler";
import React from "react";
import { createStackNavigator } from "@react-navigation/stack";
import SignUp1 from "../screens/Authentication/SignUp1";
import SignUp2 from "../screens/Authentication/SignUp2";
import LogIn from "../screens/Authentication/LogIn";
import ForgotPassword from "../screens/Authentication/ForgotPassword";
import Authentication from "../screens/Authentication/Authentication";
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from 'react-native-elements';

const Stack = createStackNavigator();

export default class LoginStackNavigator extends React.Component {
  render() {
    return (

      <Stack.Navigator screenOptions={{ headerTitle: "", headerTransparent: true }}>
        {/* <Stack.Screen name="Authentication" component={Authentication} /> */}

        {/* Initializes Screens for Login, SignUp1, SignUp2, ForgotPassword */}
        <Stack.Screen name="LogIn"
                  component={LogIn}
        />
        <Stack.Screen name="SignUp1"
                   component={SignUp1}
        />
        <Stack.Screen name="SignUp2"
                  component={SignUp2}
        />
        <Stack.Screen name="ForgotPassword" 
                    component={ForgotPassword} 
                    /> 

      </Stack.Navigator>
    );
  }
}
