import React, {useContext} from "react";
import {View} from "react-native";
import {useNavigation} from "@react-navigation/native";
import {NetworkContext} from "../contexts/Networking";
import {Button, Illustration, Txt, colors, radius} from "../ui";
import {categoryForQuest, journeyByQuestId, questMeta, questPhoto} from "../utils/questHelpers";

/** A quest shared in a chat (Figma: 05 Buddies → Chat, shared quest card). */
const ChatQuestCard = ({item}) => {
    const navigation = useNavigation();
    const context = useContext(NetworkContext);
    const journeyMap = journeyByQuestId(context.journeys);
    const journey = journeyMap.get(item.id) || item.journey || null;
    return (
        <View style={{width: 250, borderRadius: radius.card, overflow: "hidden", backgroundColor: colors.surface,
            borderWidth: 1, borderColor: colors.line}}>
            <Illustration name={categoryForQuest(item, journeyMap)} uri={questPhoto(item)} height={104}/>
            <View style={{padding: 14, gap: 4}}>
                <Txt variant="bodyStrong" numberOfLines={2} accessibilityRole="header">{item.name}</Txt>
                <Txt variant="caption" color={colors.ink2}>{questMeta(item, journeyMap)}</Txt>
                <Button small title="View Quest" style={{marginTop: 8}} accessibilityLabel={`View quest: ${item.name}`}
                        onPress={() => navigation.navigate("Quest Details", {quest: item, journey})}/>
            </View>
        </View>
    );
};

export default ChatQuestCard;
