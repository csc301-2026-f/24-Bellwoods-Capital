import React, { useState, useContext, useEffect } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { IconButton, Modal, Portal } from "react-native-paper";
import { NetworkContext } from "../contexts/Networking";
import { Ionicons } from "@expo/vector-icons";

export const ChatSelectModal = ({onPressChatRoom, title, visible, setVisible}) => {
    const netContext = useContext(NetworkContext);

    const [chats, setChats] = useState([]);

    useEffect(() => {
        const getChats = async () => {
            const fetchedChats = await netContext.getChats();
            
            for (const chat of fetchedChats) {
                if (chat.name === netContext.username) {
                    continue;
                }
                let name = "";
                for (const member of chat.members) {
                    if (member.username !== netContext.username) {
                        name += member.username + ", ";
                    }
                }
                chat.name = name.substring(0, name.length - 2);
            }

            setChats(fetchedChats);
        };
        getChats();
    }, [visible]);

    return (
        <Portal>
            <Modal visible={visible} onDismiss={() => setVisible(false)} contentContainerStyle={styles.containerStyle}>
                <View>
                    <View style={{alignItems: "flex-end"}}>
                        <IconButton style={{margin: 0}} icon={"close-circle"} color={"red"} onPress={() => {setVisible(false)}} size={20}/>
                    </View>
                    <Text style={styles.title}>{title}</Text>
                </View>
                <ScrollView>
                    {
                        chats.map((chat, i) => {
                            return <ChatRoom testID={"chat" + i} key={i} name={chat.name} onPress={() => onPressChatRoom(chat)}></ChatRoom>
                        })
                    }
                </ScrollView>
            </Modal>
        </Portal>
    );
};

const ChatRoom = ({testID, name, onPress}) => {
    return (
        <TouchableOpacity testID={testID} style={styles.chat} onPress={onPress}>
            <View style={styles.friend} >
                <View style={styles.avatar}>
                    <Ionicons name="people" color="#561d70" size={25}/>          
                </View>
                <View style={styles.textBox}>
                    <Text style={styles.name}> {name.length > 40 ? name.substring(0, 40) + "..." : name} </Text>
                </View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    containerStyle: {
      backgroundColor: "white",
      padding: 20,
      margin: 20,
      borderRadius: 10,
    },
    chat: {
      backgroundColor: "white",
      display: "flex",
      alignContent: "center",
      marginVertical: 10,
      borderRadius: 25,
      borderColor: "grey",
      borderWidth: 1,
    },
    friend:{
      padding: 15,
      flexDirection:"row",
    },
    name: {
      fontSize: 16,
      color: "#561d70",
      fontWeight: "bold",
    },
    avatar:{
      color:"black",
      borderRadius: 50,
      borderWidth: 1,
      width: 40,
      height: 40,
      alignItems:"center",
      justifyContent: "center",
    },
    title: {
      marginBottom: 10,
      fontSize: 23,
      alignItems: "center",
      textAlign: "center",
      color: "#561d70",
      fontWeight: "bold",
    },
    textBox: {
      paddingLeft:10,
      flex:1,
      justifyContent: "center",
    },
  });