import React from "react";
import {
  StyleSheet,
  View,
  Text
} from "react-native";
import { Title, Paragraph } from "react-native-paper";

export default ChatQuestCard = ({item,}) => {

    return (
        <View style={[cardStyles.cardContainer]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={styles.title}>{item.name}</Text>
                <Title style={{ fontSize: 15, flex: 1, color:'black'}}>{item.difficulty} ★ </Title>
            </View>
            <View style={{ flexDirection: "row" }}>
                <Paragraph style={{ fontWeight: "bold", color:'black' }}>Estimated Time: </Paragraph>
                <Paragraph style={{color:'black'}}>{item.estimated_time} Minutes </Paragraph>
            </View>

            <Paragraph style={{ fontWeight: "bold", color:'black' }}>Instructions</Paragraph>
            <Paragraph style={styles.paragraph} numberOfLines={2}>{item.description}</Paragraph>
        </View>
    )
}

const styles = StyleSheet.create({
    title:{
        marginRight: 20,
        marginTop: 5,
        fontSize: 18,
        color: "#561d70",
        fontWeight: 'bold',
        maxWidth: "70%",
    },
    paragraph:{
        color: "black",
        fontSize: 12
    },
    icon: {
        marginTop: 5,
    }
  });
  
  const cardStyles = StyleSheet.create({
    cardContainer: {
        margin: 10,
        marginHorizontal: 10,
        padding: 10,
        shadowRadius: 15,
        backgroundColor: "#edf7f5",
        borderRadius: 3,
    },
  });
