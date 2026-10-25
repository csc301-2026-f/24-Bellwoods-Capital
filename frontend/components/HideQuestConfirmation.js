import React, {useContext} from "react";
import {Modal, Pressable, StyleSheet, Text, TouchableOpacity, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {ThemeContext} from "../contexts/ThemeContext";

const HideQuestConfirmation = ({visible, onConfirm, onDismiss}) => {
    const {currentTheme} = useContext(ThemeContext);
    const insets = useSafeAreaInsets();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onDismiss}
            testID="hide-quest-confirmation-modal"
        >
            <View style={styles.overlay}>
                <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={onDismiss}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel hiding quest"
                />
                <View
                    accessibilityViewIsModal
                    style={[
                        styles.sheet,
                        {
                            backgroundColor: currentTheme.background,
                            paddingBottom: Math.max(24, insets.bottom + 12),
                        },
                    ]}
                >
                    <View style={[styles.handle, {backgroundColor: currentTheme.inactiveTint}]}/>
                    <Text accessibilityRole="header" style={[styles.title, {color: currentTheme.headerTitle}]}>
                        Move to Hidden?
                    </Text>
                    <Text style={[styles.description, {color: currentTheme.text}]}>
                        It won't appear in your quests. You can restore it anytime from the Hidden tab.
                    </Text>
                    <TouchableOpacity
                        accessibilityRole="button"
                        style={[styles.confirmButton, {backgroundColor: currentTheme.headerTitle}]}
                        onPress={onConfirm}
                    >
                        <Text style={[styles.buttonText, {color: currentTheme.background}]}>
                            Hide quest
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.cancelButton}
                        onPress={onDismiss}
                    >
                        <Text style={[styles.buttonText, {color: currentTheme.headerTitle}]}>
                            Cancel
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: "rgba(0, 0, 0, 0.4)",
    },
    sheet: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 24,
        paddingTop: 8,
    },
    handle: {
        width: 36,
        height: 4,
        borderRadius: 2,
        alignSelf: "center",
        opacity: 0.35,
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: "700",
        marginBottom: 10,
    },
    description: {
        fontSize: 14,
        lineHeight: 21,
        marginBottom: 20,
    },
    confirmButton: {
        borderRadius: 28,
        paddingVertical: 14,
        alignItems: "center",
    },
    cancelButton: {
        paddingVertical: 12,
        marginTop: 8,
        alignItems: "center",
    },
    buttonText: {
        fontSize: 16,
        fontWeight: "600",
    },
});

export default HideQuestConfirmation;
