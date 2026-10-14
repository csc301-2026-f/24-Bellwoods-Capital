import React, { useContext } from 'react';
import { View, Image, TouchableOpacity, Alert } from 'react-native';
import { Avatar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ThemeContext } from "../contexts/ThemeContext";

const ProfilePicture = ({ firstName, lastName, imageUri, onImagePicked, size = 125, showUpload = false }) => {
    const { currentTheme } = useContext(ThemeContext);

    const styles = createStyles(currentTheme);

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission Required", "Please allow access to your photos.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            const uri = result.assets[0].uri;
            onImagePicked(uri); // call parent handler
        }

        console.log("Image URI being rendered:", imageUri);
        console.log("Props received by ProfilePicture:", { imageUri, firstName, lastName });
    };

    return (
        <View style={{ alignItems: 'center', marginTop: 20 }}>
            {imageUri ? (
                <Image
                    source={{ uri: imageUri }}
                    style={{
                        width: 125,
                        height: 125,
                        borderRadius: 60,
                        borderWidth: 2,
                        borderColor: currentTheme.text + "99",
                    }}
                />
            ) : (
                <Avatar.Text
                    size={size}
                    labelStyle={{fontSize: 50}}
                    label={`${firstName.charAt(0)}${lastName.charAt(0)}`}
                    style={styles.avatar}
                />
            )}
            {showUpload && (
                <TouchableOpacity
                    onPress={pickImage}
                    style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: currentTheme.background,
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    <Ionicons
                        name="camera"
                        size={28}
                        color={currentTheme.headerTitle}
                    />
                </TouchableOpacity>
            )}
        </View>
    );
};

const createStyles = (theme) => ({
    avatar: {
        flex: 1,
        width: 125,
        height: 125,
        backgroundColor: "#e0fff0",
        borderRadius: 60,
        borderWidth: 4,
        borderColor: theme.headerTitle,
        alignSelf: "center",
        resizeMode: "cover",
        marginBottom: "10%",
    },
});

export default ProfilePicture;