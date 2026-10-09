import React from "react";
import { NetworkContext } from "../contexts/Networking";
import { StyleSheet, SafeAreaView, View, Alert, ScrollView } from "react-native";
import { TextInput, Button, Text, ActivityIndicator } from "react-native-paper";
import { LinearGradient } from "expo-linear-gradient";

export default class EditProfile extends React.Component {
  static contextType = NetworkContext;

  state = {
    firstName: "",
    lastName: "",
    phoneNumber: "",
    isLoading: true,
    isSaving: false,
  };

  componentDidMount() {
    this.loadUserData();
  }

  loadUserData = async () => {
    try {
      await this.context.getUserMeta();
      const user = this.context.userInfo;
      const user_name = this.context.username;
      this.setState({
        firstName: user.firstname || "",
        lastName: user.lastname || "",
        phoneNumber: user.phoneNumber === -1 ? "" : user.phoneNumber || "",
        isLoading: false,
      });
    } catch (error) {
      console.error("Error loading user data:", error);
      Alert.alert("Error", "Failed to load profile data");
      this.setState({ isLoading: false });
    }
  };

  saveProfile = async () => {
    this.setState({ isSaving: true });
    try {
      const { phoneNumber } = this.state;

      if (phoneNumber && !/^\d{10}$/.test(phoneNumber)) {
        throw new Error("Phone number must be 10 digits");
      } else if (phoneNumber !== this.context.userInfo.phoneNumber) {
        // Update phone number if changed and valid
        await this.context.setUserNumber(phoneNumber);
        await this.context.getUserMeta();
      }

      Alert.alert("Success", "Profile updated successfully");
      this.props.navigation.goBack(); // Navigate back to Profile screen
    } catch (error) {
      console.error("Error saving profile:", error);
      Alert.alert("Error", error.message || "Failed to save phone number");
    } finally {
      this.setState({ isSaving: false });
    }
  };

  render() {
    const { firstName, lastName, phoneNumber, isLoading, isSaving } = this.state;

    if (isLoading) {
      return (
        <LinearGradient
          colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
          style={styles.container}
        >
          <SafeAreaView style={styles.container}>
            <View style={{ marginTop: 50 }}>
              <ActivityIndicator />
            </View>
          </SafeAreaView>
        </LinearGradient>
      );
    }

    return (
      <LinearGradient
        colors={["#c1cdf5", "#f7e4ed", "#c1cdf5", "#F9E5E8"]}
        style={styles.container}
      >
        <SafeAreaView style={styles.container}>
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formContainer}>
              <Text style={styles.title}>Add Phone Number</Text>

              <TextInput
                label="Phone Number"
                value={phoneNumber}
                onChangeText={(text) => this.setState({ phoneNumber: text })}
                style={styles.input}
                mode="outlined"
                keyboardType="numeric"
                maxLength={10}
                placeholder="e.g., 1234567890 (0 to remove)"
                returnKeyType="done"
                ref={(input) => (this.phoneInput = input)}
              />

              <Button
                mode="contained"
                onPress={this.saveProfile}
                style={styles.saveButton}
                loading={isSaving}
                disabled={isSaving}
              >
                <Text style={styles.buttonText}>Save Changes</Text>
              </Button>

              <Button
                mode="outlined"
                onPress={() => this.props.navigation.goBack()}
                style={styles.cancelButton}
                disabled={isSaving}
              >
                <Text style={styles.buttonTextCancel}>Cancel</Text>
              </Button>
            </View>
          </ScrollView>
        </SafeAreaView>
      </LinearGradient>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  formContainer: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#3c1e63",
    textAlign: "center",
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    color: "#333",
    marginBottom: 10,
  },
  input: {
    marginBottom: 15,
    backgroundColor: "#fff",
  },
  saveButton: {
    marginTop: 20,
    paddingVertical: 5,
    backgroundColor: "#674fa3",
  },
  cancelButton: {
    marginTop: 10,
    paddingVertical: 5,
    borderColor: "#674fa3",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
  },
  buttonTextCancel: {
    color: "#674fa3",
    fontSize: 16,
  },
  description1: {
    fontSize: 16,
    color: "#696969",
    textAlign: "center",
  },
  description2: {
    fontSize: 16,
    color: "#696969",
    textAlign: "center",
  },
});