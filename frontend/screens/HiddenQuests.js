import React, {useContext} from "react";
import {StyleSheet, Text, View} from "react-native";
import {ThemeContext} from "../contexts/ThemeContext";

const HiddenQuests = () => {
    const {currentTheme} = useContext(ThemeContext);

    return (
        <View style={[styles.container, {backgroundColor: currentTheme.background}]}>
            <Text style={[styles.message, {color: currentTheme.text}]}>
                This is where hidden quests will show
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },
    message: {
        textAlign: "center",
    },
});

export default HiddenQuests;
