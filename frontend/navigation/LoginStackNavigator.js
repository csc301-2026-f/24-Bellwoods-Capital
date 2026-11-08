import "react-native-gesture-handler";
import React from "react";
import {createStackNavigator} from "@react-navigation/stack";
import {
    ConfirmEmail, CreateAccount, ForgotPassword, HowItWorks, LogIn, Username, Welcome,
} from "../screens/onboarding/AuthScreens";
import {colors} from "../ui";

const Stack = createStackNavigator();

/** Signed-out flow: welcome, sign up (account, username, confirm email), log in and password reset. */
const LoginStackNavigator = () => (
    <Stack.Navigator screenOptions={{headerShown: false, cardStyle: {backgroundColor: colors.canvas}}}>
        <Stack.Screen name="Welcome" component={Welcome}/>
        <Stack.Screen name="HowItWorks" component={HowItWorks}/>
        <Stack.Screen name="CreateAccount" component={CreateAccount}/>
        <Stack.Screen name="Username" component={Username}/>
        <Stack.Screen name="ConfirmEmail" component={ConfirmEmail}/>
        <Stack.Screen name="LogIn" component={LogIn}/>
        <Stack.Screen name="ForgotPassword" component={ForgotPassword}/>
    </Stack.Navigator>
);

export default LoginStackNavigator;
