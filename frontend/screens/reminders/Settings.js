/*
    Noficiations only work on physical devices
*/

import "react-native-gesture-handler";
import React from "react";
import {
    View,
    Text,
    SafeAreaView,
    StyleSheet,
    TouchableOpacity,
    Alert,
    Modal,
} from "react-native";
import {ListItem, Switch} from "react-native-elements";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import {
    scheduleNotificationAsync,
    cancelScheduledNotificationAsync,
    getPermissionsAsync,
    requestPermissionsAsync
} from 'expo-notifications';
import moment from 'moment';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {FontAwesome} from '@expo/vector-icons';
import {NetworkContext} from "../../contexts/Networking";
import {ThemeContext} from "../../contexts/ThemeContext";
import {ScrollView} from "react-native-gesture-handler";
import * as Device from 'expo-device';


export function SettingsItem({
                                 icon, label, onPress, rightElement, theme,
                                 destructive = false,
                                 disabled = false,
                             }) {
    const Wrapper = onPress ? TouchableOpacity : View;
    return (
        <Wrapper activeOpacity={0.7} onPress={onPress} disabled={disabled}
                 style={{
                     flexDirection: "row",
                     alignItems: "center",
                     justifyContent: "space-between",
                     paddingVertical: 14,
                     paddingHorizontal: 18,
                     height: 55,
                     backgroundColor: theme.background,
                     opacity: disabled ? 0.5 : 1,
                 }}
        >
            <View style={{flexDirection: "row", alignItems: "center"}}>
                {icon && (
                    <FontAwesome name={icon} size={22}
                                 style={{
                                     color: destructive ? "crimson" : theme.text,
                                     opacity: 0.7,
                                     marginRight: 14,
                                 }}
                    />
                )}
                <Text
                    style={{
                        color: destructive ? "crimson" : theme.text,
                        fontSize: 16,
                        fontWeight: "500",
                    }}
                >
                    {label}
                </Text>
            </View>

            {rightElement && <View>{rightElement}</View>}
        </Wrapper>
    );
}

const CONTRAST_MODES = ['Light', 'Dark', 'AMOLED'];
const THEME_COLORS = [
    {name: 'neutral', label: 'Neutral', icon: 'circle'},
    {name: 'purple', label: 'Purple', icon: 'circle'},
    {name: 'blue', label: 'Blue', icon: 'circle'},
    {name: 'green', label: 'Green', icon: 'circle'},
];

export default class Settings extends React.Component {
    static contextType = NetworkContext;
    showWarning = () => {
        Alert.alert(
            "Warning",
            "This is irreversible, are you sure you want to delete your account?",
            [
                {text: "Yes", onPress: () => this.context.deleteUser()},
                {
                    text: "No",
                    onPress: () => console.log("Cancel Pressed"),
                    style: "cancel"
                }
            ],
            {cancelable: true}
        );
    }


    state = {
        enableNotification: true,
        dailyNotification: true,
        weeklyNotification: true,
        isDateTimePickerVisible: false,
        notificationTime: moment({hour: 17}),
        weekday: 1,
        selectedStartDate: '',
        identifier: null,
        email: "",
        notificationsAllowed: true,
        showContrastModal: false,
        showColorModal: false,
        privacyChangeInProgress: null,
    }

    toggleProfilePrivacy = async (isPrivate) => {
        if (this.state.privacyChangeInProgress !== null) {
            return;
        }
        this.setState({privacyChangeInProgress: isPrivate});
        const result = await this.context.setProfilePrivacy(isPrivate);
        this.setState({privacyChangeInProgress: null});

        if (!result) {
            Alert.alert("Error", "Couldn't update your privacy setting. Check your connection and try again.");
        } else if (result.error) {
            Alert.alert("Error", result.error);
        }
    }

    scheduleNotification = async (notifType) => {
        if (Device.isDevice) {
            const {status: existingStatus} = await getPermissionsAsync();
            let finalStatus = existingStatus;
            if (existingStatus !== 'granted') {
                alert("Please enable notifications in your device settings");
                const {status} = await requestPermissionsAsync();
                finalStatus = status;
            }
            if (finalStatus !== 'granted') {
                alert('Failed to get push token for push notification!');
                return;
            }
        }
        // Every trigger needs a type. expo-notifications shows a trigger without one immediately
        let NotificationID = null;
        if (notifType === "daily") {
            NotificationID = await scheduleNotificationAsync({
                identifier: 'daily',
                content: {
                    title: "Reminder",
                    body: 'Complete your daily quest!',
                },
                trigger: {
                    type: 'daily',
                    hour: this.state.notificationTime.hour(),
                    minute: this.state.notificationTime.minute(),
                    repeats: true
                },
            });
        }
        if (notifType === "weekly") {
            NotificationID = await scheduleNotificationAsync({
                identifier: 'weekly',
                content: {
                    title: "Reminder",
                    body: 'Complete your daily quest!',
                },
                trigger: {
                    type: 'weekly',
                    weekday: this.state.weekday,
                    hour: this.state.notificationTime.hour(),
                    minute: this.state.notificationTime.minute(),
                    repeats: true
                },
            });

        }
        this.state.identifier = NotificationID
        console.log(this.state.identifier);
    }

    cancelNotification = async () => {
        await cancelScheduledNotificationAsync(this.state.identifier)
            .then(() => {
                console.log('Notification cancelled')
            })
            .catch(() => {
                console.log('Error cancelling notification')
            })

        this.setState({
            identifier: null
        })
    }

    enableNotification = value => {
        if (value) {
            if (this.state.identifier == null) {
                this.cancelNotification()
            }
            this.scheduleNotification("daily")
        }
        if (!value) {
            this.cancelNotification()
        }
        this.setState({
            enableNotification: value,
        });
    };

    enableNotificationType = (value, notifToChange) => {
        if (!this.state.notificationsAllowed) {
            alert('Please enable notifications in your device settings to use this feature.');
            return;
        }

        if (notifToChange === "daily") {
            this.setState({dailyNotification: value,});
        } else if (notifToChange === "weekly") {
            this.setState({weeklyNotification: value,});
        } else {
            const error = new Error("INVALID NOTIF TYPE: USE ONE OF \"daily\" or \"weekly\"");
            error.code = "INVALID_ENTRY";
            return error;
        }

        if (!value || this.state.identifier == null) {
            this.cancelNotification();
        }

        if (value && this.state.notificationTime) {
            this.scheduleNotification(notifToChange);
        }
    };

    showDateTimePicker = () => {
        this.setState({isDateTimePickerVisible: true});
    };

    hideDateTimePicker = () => {
        this.setState({isDateTimePickerVisible: false});
    };

    handleDatePicked = date => {
        this.hideDateTimePicker();

        // Reschedule once the new time is in state. Scheduling with the same identifier
        // replaces the existing daily reminder
        this.setState({
            notificationTime: moment(date),
        }, () => {
            if (this.state.dailyNotification) {
                this.scheduleNotification("daily")
            }
        });
    };

    saveData = async () => {
        await AsyncStorage.setItem('enableNotification', JSON.stringify(this.state.enableNotification))
            .then(() => {
                console.log('Saved state of notification')
            })
            .catch(() => {
                console.log('There was an error saving the state of the notification')
            })

        await AsyncStorage.setItem('dailyNotification', JSON.stringify(this.state.dailyNotification))
            .then(() => {
                console.log('Saved daily notification')
            })
            .catch(() => {
                console.log('There was an error saving daily notifications')
            })

        await AsyncStorage.setItem('weeklyNotification', JSON.stringify(this.state.weeklyNotification))
            .then(() => {
                console.log('Saved weekly notification')
            })
            .catch(() => {
                console.log('There was an error saving weekly notifications')
            })

        await AsyncStorage.setItem('notificationTime', JSON.stringify(this.state.notificationTime))
            .then(() => {
                console.log('Saved notification time')
            })
            .catch(() => {
                console.log('There was an error saving notification time')
            })
        await AsyncStorage.setItem('identifier', JSON.stringify(this.state.identifier))
            .then(() => {
                console.log('Saved notification idenitifer: ', this.state.identifier)
            })
            .catch(() => {
                console.log('There was an error saving notification identifer')
            })
        await AsyncStorage.setItem('weekday', JSON.stringify(this.state.weekday))
            .then(() => {
                console.log('Saved weekday: ' + this.state.weekday);
            })
            .catch(() => {
                console.log('There was an error saving weekday')
            })
        await AsyncStorage.setItem('selectedStartDate', JSON.stringify(this.state.selectedStartDate))
            .then(() => {
                console.log('Saved date: ' + this.state.selectedStartDate);
            })
            .catch(() => {
                console.log('There was an error saving date')
            })
    }

    getData = async () => {
        let values
        try {
            values = await AsyncStorage.multiGet(['enableNotification',
                'notificationTime', 'identifier', 'dailyNotification',
                'weeklyNotification', 'weekday', 'selectedStartDate'])
        } catch (e) {
        }
        console.log(values)
        if (JSON.parse(values[0][1]) != null && JSON.parse(values[1][1]) != null) {
            this.setState({
                enableNotification: true,
                notificationTime: moment(JSON.parse(values[1][1])),
                identifier: JSON.parse(values[2][1]),
                dailyNotification: JSON.parse(values[3][1]),
                weeklyNotification: false,
                weekday: JSON.parse(values[5][1]),
                selectedStartDate: JSON.parse(values[6][1])
            })
        }
    }

    getUserEmail = async () => {
        const resp = await this.context.getUserEmail();
        if (resp) {
            this.setState({
                email: resp,
            });
        } else {
            this.setState({
                email: "Email not connected",
            });
        }
    };

    getCurrentThemeInfo = (themeName) => {
        const match = themeName.match(/^(\w+)(Light|Dark|Amoled)Theme$/);
        if (match) {
            return {
                color: match[1].charAt(0).toUpperCase() + match[1].slice(1),
                mode: match[2] === 'Amoled' ? 'AMOLED' : match[2]
            };
        }
        return {color: 'Neutral', mode: 'Light'};
    };

    changeThemeMode = (mode, themeContext) => {
        const currentInfo = this.getCurrentThemeInfo(themeContext.currentThemeName);
        const color = currentInfo.color.toLowerCase();
        const modeStr = mode === 'AMOLED' ? 'Amoled' : mode;
        const newThemeName = `${color}${modeStr}Theme`;
        themeContext.changeTheme(newThemeName);
        this.setState({showContrastModal: false});
    };

    changeThemeColor = (color, themeContext) => {
        const currentInfo = this.getCurrentThemeInfo(themeContext.currentThemeName);
        const modeStr = currentInfo.mode === 'AMOLED' ? 'Amoled' : currentInfo.mode;
        const newThemeName = `${color}${modeStr}Theme`;
        themeContext.changeTheme(newThemeName);
        this.setState({showColorModal: false});
    };

    componentDidMount() {
        this.getData();
        this.getUserEmail();
        this.context.getUserMeta();
        (async () => {
            if (Device.isDevice) {
                const {status} = await getPermissionsAsync();
                if (status !== 'granted') {
                    this.setState({
                        notificationsAllowed: false,
                        dailyNotification: false
                    });
                }
            }
        })();
    }

    componentWillUnmount() {
        this.saveData()
    }

    render() {
        return (
            <ThemeContext.Consumer>
                {(themeContext) => {
                    const theme = themeContext.currentTheme;
                    const currentThemeInfo = this.getCurrentThemeInfo(themeContext.currentThemeName);

                    const styles = StyleSheet.create({
                        container: {
                            flex: 1,
                            backgroundColor: theme.background,
                            scaleX: 0.95,
                            scaleY: 0.95,
                        },
                        cardTitleView: {
                            paddingHorizontal: 15,
                            paddingTop: 8,
                            paddingBottom: 8,
                            backgroundColor: theme.background,
                        },
                        cardTitle: {
                            fontSize: 18,
                            color: theme.headerTitle,
                            fontWeight: 'bold',
                        },
                        modalOverlay: {
                            flex: 1,
                            backgroundColor: 'rgba(0, 0, 0, 0.5)',
                            justifyContent: 'center',
                            alignItems: 'center',
                        },
                        modalContent: {
                            backgroundColor: theme.cardBackground,
                            borderRadius: 12,
                            padding: 20,
                            width: '85%',
                            maxHeight: '70%',
                        },
                        modalTitle: {
                            fontSize: 20,
                            fontWeight: 'bold',
                            color: theme.text2,
                            marginBottom: 16,
                            textAlign: 'center',
                        },
                        themeOption: {
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            marginVertical: 4,
                            borderRadius: 8,
                            backgroundColor: theme.background,
                        },
                        themeOptionSelected: {
                            backgroundColor: theme.iconBackground,
                        },
                        themeLabel: {
                            fontSize: 16,
                            color: theme.text,
                        },
                        closeButton: {
                            marginTop: 16,
                            paddingVertical: 12,
                            backgroundColor: theme.headerTitle,
                            borderRadius: 8,
                            alignItems: 'center',
                        },
                        closeButtonText: {
                            color: theme.background,
                            fontSize: 16,
                            fontWeight: '600',
                        },
                    });

                    return (
                        <ScrollView>
                            <SafeAreaView style={styles.container}>
                                <View style={styles.cardTitleView}>
                                    <Text
                                        style={styles.cardTitle}>Appearance</Text>
                                </View>
                                <SettingsItem
                                    label="Contrast Mode"
                                    icon="adjust"
                                    theme={theme}
                                    onPress={() => this.setState({showContrastModal: true})}
                                    rightElement={
                                        <View style={{
                                            flexDirection: 'row',
                                            alignItems: 'center'
                                        }}>
                                            <Text style={{
                                                color: theme.text,
                                                opacity: 0.7,
                                                marginRight: 8
                                            }}>
                                                {currentThemeInfo.mode}
                                            </Text>
                                            <FontAwesome name="chevron-right"
                                                         size={16}
                                                         color={theme.text}
                                                         style={{opacity: 0.5}}/>
                                        </View>
                                    }
                                />
                                <SettingsItem
                                    label="Theme Color"
                                    icon="paint-brush"
                                    theme={theme}
                                    onPress={() => this.setState({showColorModal: true})}
                                    rightElement={
                                        <View style={{
                                            flexDirection: 'row',
                                            alignItems: 'center'
                                        }}>
                                            <Text style={{
                                                color: theme.text,
                                                opacity: 0.7,
                                                marginRight: 8
                                            }}>
                                                {currentThemeInfo.color}
                                            </Text>
                                            <FontAwesome name="chevron-right"
                                                         size={16}
                                                         color={theme.text}
                                                         style={{opacity: 0.5}}/>
                                        </View>
                                    }
                                />

                                <View style={styles.cardTitleView}>
                                    <Text
                                        style={styles.cardTitle}>Reminders</Text>
                                </View>
                                <SettingsItem
                                    label="Daily Reminder"
                                    icon="bell"
                                    theme={theme}
                                    rightElement={
                                        <Switch
                                            value={this.state.dailyNotification}
                                            onValueChange={(value) => this.enableNotificationType(value, "daily")}
                                            disabled={!this.state.notificationsAllowed}
                                            thumbColor={theme.headerTitle}
                                            trackColor={{
                                                false: theme.text + "99",
                                                true: theme.text
                                            }}
                                            style={{alignSelf: "center"}}
                                        />
                                    }
                                />
                                {this.state.dailyNotification && (
                                    <SettingsItem
                                        label="Reminder Time"
                                        icon="clock-o"
                                        theme={theme}
                                        onPress={this.showDateTimePicker}
                                        rightElement={
                                            <Text style={{
                                                color: theme.text,
                                                opacity: 0.7
                                            }}>
                                                {moment(this.state.notificationTime).format("LT")}
                                            </Text>
                                        }
                                    />
                                )}
                                <DateTimePickerModal
                                    isVisible={this.state.isDateTimePickerVisible}
                                    onConfirm={this.handleDatePicked}
                                    onCancel={this.hideDateTimePicker}
                                    mode="time"
                                    is24Hour={false}
                                    date={new Date(this.state.notificationTime)}
                                />

                                {this.state.weeklyNotification && (
                                    <View style={{width: '100%'}}>
                                        <ListItem>
                                            <ListItem style={{
                                                alignItems: 'center',
                                                width: '100%'
                                            }}>
                                                <TouchableOpacity
                                                    onPress={() => this.setState({weekday: 2,})}>
                                                    <Text style={{
                                                        fontSize: 20,
                                                        color: this.state.weekday === 2 ? theme.headerTitle : theme.text,
                                                    }}>Mon</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => this.setState({weekday: 3,})}>
                                                    <Text style={{
                                                        fontSize: 20,
                                                        color: this.state.weekday === 3 ? theme.headerTitle : theme.text,
                                                    }}>Tue</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => this.setState({weekday: 4,})}>
                                                    <Text style={{
                                                        fontSize: 20,
                                                        color: this.state.weekday === 4 ? theme.headerTitle : theme.text,
                                                    }}>Wed</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => this.setState({weekday: 5,})}>
                                                    <Text style={{
                                                        fontSize: 20,
                                                        color: this.state.weekday === 5 ? theme.headerTitle : theme.text,
                                                    }}>Thu</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => this.setState({weekday: 6,})}>
                                                    <Text style={{
                                                        fontSize: 20,
                                                        color: this.state.weekday === 6 ? theme.headerTitle : theme.text,
                                                    }}>Fri</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => this.setState({weekday: 7,})}>
                                                    <Text style={{
                                                        fontSize: 20,
                                                        color: this.state.weekday === 7 ? theme.headerTitle : theme.text,
                                                    }}>Sat</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => this.setState({weekday: 1,})}>
                                                    <Text style={{
                                                        fontSize: 20,
                                                        color: this.state.weekday === 1 ? theme.headerTitle : theme.text,
                                                    }}>Sun</Text>
                                                </TouchableOpacity>
                                            </ListItem>
                                        </ListItem>
                                    </View>
                                )}

                                <View style={styles.cardTitleView}>
                                    <Text style={styles.cardTitle}>Privacy</Text>
                                </View>
                                <SettingsItem
                                    label="Private Profile"
                                    icon="eye-slash"
                                    theme={theme}
                                    rightElement={
                                        <Switch
                                            accessibilityLabel="Private profile"
                                            value={this.state.privacyChangeInProgress ?? !!this.context.userInfo?.is_private}
                                            onValueChange={this.toggleProfilePrivacy}
                                            disabled={this.state.privacyChangeInProgress !== null}
                                            thumbColor={theme.headerTitle}
                                            trackColor={{
                                                false: theme.text + "99",
                                                true: theme.text
                                            }}
                                            style={{alignSelf: "center"}}
                                        />
                                    }
                                />
                                <Text style={{
                                    color: theme.text,
                                    opacity: 0.6,
                                    fontSize: 13,
                                    paddingHorizontal: 18,
                                    paddingBottom: 8,
                                }}>
                                    Only your friends can see your level, stats and achievements.
                                </Text>

                                <View style={styles.cardTitleView}>
                                    <Text style={styles.cardTitle}>Account
                                        Management</Text>
                                </View>
                                <SettingsItem icon="download" label="Save"
                                              theme={theme}
                                              onPress={() => console.log("Save pressed")}
                                />
                                <SettingsItem icon="lock" label="Reset Password"
                                              theme={theme}
                                              onPress={() => {
                                                  const {email} = this.state;
                                                  if (!email || email === "Email not connected") {
                                                      Alert.alert("Error", "No email found to reset password.");
                                                      return;
                                                  }
                                                  this.context.forgotPassword(email)
                                                      .then(this.context.forgotSuccessAlert)
                                                      .catch(() => Alert.alert("Error", "Failed to send password reset email."));
                                              }}
                                />
                                <SettingsItem icon="sign-out" label="Sign Out"
                                              theme={theme}
                                              onPress={this.context.signOut}
                                />
                                <SettingsItem icon="trash"
                                              label="Delete Account"
                                              theme={theme}
                                              onPress={this.showWarning}
                                              destructive
                                />

                                {/* Contrast Mode Modal */}
                                <Modal
                                    visible={this.state.showContrastModal}
                                    transparent={true}
                                    animationType="fade"
                                    onRequestClose={() => this.setState({showContrastModal: false})}
                                >
                                    <View style={styles.modalOverlay}>
                                        <View style={styles.modalContent}>
                                            <Text style={styles.modalTitle}>Select
                                                Contrast Mode</Text>
                                            <ScrollView
                                                showsVerticalScrollIndicator={false}>
                                                {CONTRAST_MODES.map((mode) => (
                                                    <TouchableOpacity
                                                        key={mode}
                                                        style={[
                                                            styles.themeOption,
                                                            currentThemeInfo.mode === mode && styles.themeOptionSelected
                                                        ]}
                                                        onPress={() => this.changeThemeMode(mode, themeContext)}
                                                    >
                                                        <Text
                                                            style={styles.themeLabel}>{mode}</Text>
                                                        {currentThemeInfo.mode === mode && (
                                                            <FontAwesome
                                                                name="check"
                                                                size={18}
                                                                color={theme.headerTitle}/>
                                                        )}
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                            <TouchableOpacity
                                                style={styles.closeButton}
                                                onPress={() => this.setState({showContrastModal: false})}
                                            >
                                                <Text
                                                    style={styles.closeButtonText}>Close</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </Modal>

                                {/* Theme Color Modal */}
                                <Modal
                                    visible={this.state.showColorModal}
                                    transparent={true}
                                    animationType="fade"
                                    onRequestClose={() => this.setState({showColorModal: false})}
                                >
                                    <View style={styles.modalOverlay}>
                                        <View style={styles.modalContent}>
                                            <Text style={styles.modalTitle}>Select
                                                Theme Color</Text>
                                            <ScrollView
                                                showsVerticalScrollIndicator={false}>
                                                {THEME_COLORS.map((color) => (
                                                    <TouchableOpacity
                                                        key={color.name}
                                                        style={[
                                                            styles.themeOption,
                                                            currentThemeInfo.color === color.label && styles.themeOptionSelected
                                                        ]}
                                                        onPress={() => this.changeThemeColor(color.name, themeContext)}
                                                    >
                                                        <Text
                                                            style={styles.themeLabel}>{color.label}</Text>
                                                        {currentThemeInfo.color === color.label && (
                                                            <FontAwesome
                                                                name="check"
                                                                size={18}
                                                                color={theme.headerTitle}/>
                                                        )}
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                            <TouchableOpacity
                                                style={styles.closeButton}
                                                onPress={() => this.setState({showColorModal: false})}
                                            >
                                                <Text
                                                    style={styles.closeButtonText}>Close</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </Modal>
                            </SafeAreaView>
                        </ScrollView>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}