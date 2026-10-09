/*
    Noficiations only work on physical devices
*/

import "react-native-gesture-handler";
import React from "react";
import { View, Text, SafeAreaView, StyleSheet, Pressable, TouchableOpacity, Alert } from "react-native";
import { ListItem, Switch } from "react-native-elements";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { scheduleNotificationAsync, cancelScheduledNotificationAsync, getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications';
import moment from 'moment';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';
import { NetworkContext } from "../../contexts/Networking";
import { ScrollView } from "react-native-gesture-handler";
import * as Device from 'expo-device';
import { LinearGradient } from 'expo-linear-gradient';

export default class Settings extends React.Component {
    static contextType = NetworkContext;
    showWarning = () => {
        Alert.alert(
            "Warning",
            "This is irreversible, are you sure you want to delete your account?",
            [
                { text: "Yes", onPress: () => this.context.deleteUser() },
                { text: "No", onPress: () => console.log("Cancel Pressed"), style: "cancel"}
            ],
            { cancelable: true }
        );
    }



    state = {
        enableNotification: true,
        dailyNotification: true,
        weeklyNotification: true,
        isDateTimePickerVisible: false,
        notificationTime: moment({ hour: 17 }),
        weekday: 1,
        selectedStartDate: '',
        identifier: null
    }

    // https://docs.expo.dev/push-notifications/push-notifications-setup/
    scheduleNotification = async (notifType) => {
        
        // Request device permissions for notifications
        if (Device.isDevice) {
            const { status: existingStatus } = await getPermissionsAsync();
            let finalStatus = existingStatus;
            if (existingStatus !== 'granted') {
                alert("Please enable notifications in your device settings");
                const { status } = await requestPermissionsAsync();
                finalStatus = status;
            }
            // Check if the request was successful
            if (finalStatus !== 'granted') {
                alert('Failed to get push token for push notification!');
                return;
            }
        }
        var NotificationID = await scheduleNotificationAsync({
            identifier: 'reminder',
            content: {
                title: "Reminder",
                body: 'Complete your daily quest!',
            },
            trigger: {
                hour: this.state.notificationTime.hour(),
                minute: this.state.notificationTime.minute(),
                repeats: true
            },
        })
        console.log("Notification scheduled");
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
            if(this.state.identifier == null){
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

    /* 
    Custom notifications, daily and weekly toggle logic 
    */
    enableNotificationType = (value, notifToChange) => {
        if (!value || this.state.identifier == null) {
            this.cancelNotification();
        }

        if (notifToChange === "daily") {
            this.setState({dailyNotification: value,});
            this.dailyNotification = value;
        }
        else if (notifToChange === "weekly") {
            this.setState({weeklyNotification: value,});
            this.weeklyNotification = value;
            this.setState({
                weeklyNotification: value,
            });
        }
        else {
            const error = new Error("INVALID NOTIF TYPE: USE ONE OF \"daily\" or \"weekly\"");
            error.code = "INVALID_ENTRY";
            return error;
        }
        
        this.scheduleNotification(notifToChange);
    };

    showDateTimePicker = () => {
        this.setState({ isDateTimePickerVisible: true });
    };

    hideDateTimePicker = () => {
        this.setState({ isDateTimePickerVisible: false });
    };

    handleDatePicked = date => {
        this.hideDateTimePicker();

        this.setState({
            notificationTime: moment(date),
        });

        if(this.state.enableNotification){
            if(this.state.identifier == null){
                this.cancelNotification()
            }
            this.scheduleNotification()
        }
    };

    onDateChange = date => {
        console.log("date: " + moment(date).format('DD/MM/YYYY'));

        this.setState({
            selectedStartDate: moment(date).format('DD/MM/YYYY'),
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

    componentDidMount() {
        this.getData()
    }

    componentWillUnmount() {
        this.saveData()
    }

    render() {
        return (
            <ScrollView>
                <LinearGradient
                    colors={['#c1cdf5', '#f7e4ed', '#c1cdf5', '#F9E5E8']}
                    style={styles.linearGradient}
                >
                                <SafeAreaView style={styles.container}>
                                <View style={styles.cardTitleView}>
                    <Text style={styles.cardTitle}>Reminders</Text>
                </View>
                {/* This is the line divider between the header and the toggle */}
                {/* <ListItem bottomDivider>
                    <ListItem.Title style={styles.titleStyle}>Notifications</ListItem.Title>
                    <Switch
                        value={this.state.enableNotification}
                        onValueChange={(value) => this.enableNotification(value)}
                        style={{transform: [{scaleX: .8}, {scaleY: .8}] }}
                    />
                </ListItem> */}
            {/* Reminders using switches */}
            <ListItem bottomDivider>
                <ListItem.Title style={styles.titleStyle}>Daily</ListItem.Title>
                <Switch style={styles.smallSwitch}
                    value={this.state.dailyNotification}
                    onValueChange={(value) => this.enableNotificationType(value, "daily")}
                />
                {/* <ListItem.Title style={styles.titleStyle}>Weekly</ListItem.Title>
                <Switch style={styles.smallSwitch}
                    value={this.state.weeklyNotification}
                    onValueChange={(value) => this.enableNotificationType(value, "weekly")}
                /> */}
            </ListItem>
                {/* Show the daily reminder pickers */}
                <View>
                    {
                        this.state.dailyNotification &&
                        <ListItem>
                            <Pressable onPress={this.showDateTimePicker}>
                                <ListItem.Title style={styles.titleStyle}>Time</ListItem.Title>
                                <Text style={{ opacity: 0.7 }}>{moment(this.state.notificationTime).format('LT')}</Text>
                            </Pressable>
                        </ListItem>
                    
                    }
                </View>
                {/* This modal is only visible on press of the above clicker*/}
                <DateTimePickerModal 
                    isVisible={this.state.isDateTimePickerVisible}
                    onConfirm={this.handleDatePicked}
                    onCancel={this.hideDateTimePicker}
                    mode="time"
                    is24Hour={false}
                    date={new Date(this.state.notificationTime)}
                />

                    {/* Show the weekly reminder pickers */}
                    <View style={{width: '100%'}}>
                        {
                            this.state.weeklyNotification &&
                            <ListItem>
                                <ListItem style={{alignItems: 'center', width: '100%'}}>
                                    <TouchableOpacity onPress={() => this.setState({ weekday: 2,})}>
                                        <Text style={{ fontSize: 20, color: this.state.weekday === 2 ? 'blue' : 'black', }}>Mon</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => this.setState({ weekday: 3,})}>
                                        <Text style={{ fontSize: 20, color: this.state.weekday === 3 ? 'blue' : 'black', }}>Tue</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => this.setState({ weekday: 4,})}>
                                        <Text style={{ fontSize: 20, color: this.state.weekday === 4 ? 'blue' : 'black', }}>Wed</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => this.setState({ weekday: 5,})}>
                                        <Text style={{ fontSize: 20, color: this.state.weekday === 5 ? 'blue' : 'black', }}>Thu</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => this.setState({ weekday: 6,})}>
                                        <Text style={{ fontSize: 20, color: this.state.weekday === 6 ? 'blue' : 'black', }}>Fri</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => this.setState({ weekday: 7,})}>
                                        <Text style={{ fontSize: 20, color: this.state.weekday === 7 ? 'blue' : 'black', }}>Sat</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => this.setState({ weekday: 1,})}>
                                        <Text style={{ fontSize: 20, color: this.state.weekday === 1 ? 'blue' : 'black', }}>Sun</Text>
                                    </TouchableOpacity>
                                </ListItem>
                            </ListItem>
                        } 
                    </View>

                    <View style={styles.cardTitleView}>
                        <Text style={styles.cardTitle}>Account Management</Text>
                    </View>
                    {/* Save Pressable code: https://reactnative.dev/docs/pressable*/}
                    <ListItem bottomDivider>
                        <FontAwesome name="download" size={22} style={{opacity: 0.7}} />
                        <Pressable
                            onPress={() => {

                            }}
                            style={({ pressed }) => [
                            {
                                backgroundColor: pressed
                                ? 'rgb(210, 230, 255)'
                                : 'white'
                            },
                            styles.wrapperCustom
                            ]}>
                            {({ pressed }) => (
                            <Text style={styles.titleStyle}>
                                {pressed ? 'Saved!' : 'Save'}
                            </Text>
                            )}
                        </Pressable>
                    </ListItem>
                    
                    {/* Sign out */}
                    <ListItem bottomDivider >
                        <FontAwesome name="sign-out" size={22} color="black" style={{opacity: 0.7}}/>
                        <Pressable onPress={this.context.signOut}>
                            <ListItem.Title style={styles.titleStyle}>Sign out</ListItem.Title>
                        </Pressable>
                    </ListItem>
                    <ListItem bottomDivider >
                        <FontAwesome name="trash" size={22} color="black" style={{opacity: 0.7}} />
                        <Pressable style={({ pressed }) => [
                            {
                                backgroundColor: pressed
                                    ? 'rgb(210, 230, 255)'
                                    : 'white'
                            },
                            styles.wrapperCustom
                        ]} onPress={this.showWarning}
                        >
                            <ListItem.Title style={styles.titleStyle}>Delete Account</ListItem.Title>
                        </Pressable>
                    </ListItem>
                </SafeAreaView>
                </LinearGradient>
            </ScrollView>
        );
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#EEEFF0',
        scaleX: 0.95,
        scaleY: 0.95,
    },
    cardTitleView: {
        paddingHorizontal: 15,
        paddingTop: 15,
        paddingBottom: 8,
    },
    cardTitle: {
        fontSize: 19,
        color: '#585858',
        fontWeight: '600',
    },
    titleStyle: {
        fontSize: 18,
        color: '#585858',
        paddingTop: 8,
        paddingBottom: 8,
    },
    switch: {
        marginLeft: '55%',
    },
    time: {
        marginBottom: 5,
    },
    bodyStyle: {
        fontSize: 12,
        color: '#585858',
        paddingTop: 8,
        paddingBottom: 8,
    },
    switch: {
        marginLeft: '55%',
    },
    time: {
        marginBottom: 5,
    },
    bodyStyle: {
        fontSize: 12,
        color: '#585858',
    },
    smallSwitch: {
        transform: [{ scaleX: .8 }, { scaleY: .8 }],
    },
    picker: {
        padding: 30,
    },
    day: {
        margin: 5,
    },
    switch: {
        marginLeft: '55%',
    },
    time: {
        marginBottom: 5,
    },
});