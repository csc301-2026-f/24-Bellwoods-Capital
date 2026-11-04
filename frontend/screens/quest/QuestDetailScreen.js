import React, {useContext, useState} from "react";
import {Linking, ScrollView, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {NetworkContext} from "../../contexts/Networking";
import {ChatSelectModal} from "../../components/ChatSelectModal";
import {Button, Divider, IconButton, Illustration, Tag, Toast, Txt, colors} from "../../ui";
import {
    categoryForQuest, difficultyLabel, journeyByQuestId, journeyLabel, minutesLabel, paragraph, realText, splitSteps,
} from "../../utils/questHelpers";

/**
 * Quest detail (Figma: 03 Quest detail). Shows why the quest works and how to do it.
 * Route params: quest, journey (optional), viewOnly (optional, hides Begin).
 */
const QuestDetailScreen = ({route, navigation}) => {
    const context = useContext(NetworkContext);
    const insets = useSafeAreaInsets();
    const {quest, journey = null, viewOnly = false} = route.params;
    const [favourite, setFavourite] = useState(quest.is_playlist === true || quest.is_playlist === "True");
    const [shareOpen, setShareOpen] = useState(false);
    const [toast, setToast] = useState(null);

    const journeyMap = journeyByQuestId(context.journeys);
    const category = categoryForQuest(quest, journeyMap, journey);
    const why = paragraph(quest.explanation) || paragraph(quest.description);
    const steps = splitSteps(quest.instructions);
    const stepsFallback = !steps.length && paragraph(quest.description) !== why ? splitSteps(quest.description) : [];
    const allSteps = steps.length ? steps : stepsFallback;
    const isUserQuest = quest.is_user_quest === true || quest.is_user_quest === "True";

    const toggleFavourite = async () => {
        const next = !favourite;
        setFavourite(next);
        try {
            if (next) {
                if (isUserQuest) await context.addUserSubmittedQuest(quest.id);
                else await context.addToPlaylist(quest.id);
                setToast("Saved to favourites");
            } else {
                await context.removeFromPlaylist(quest.id, isUserQuest);
                setToast("Removed from favourites");
            }
        } catch (e) {
            setFavourite(!next);
        }
    };

    const shareToChat = async (chat) => {
        setShareOpen(false);
        const ok = isUserQuest
            ? await context.sendSharedSubmittedQuestMessage(chat.chat_id, quest.id)
            : await context.sendSharedQuestMessage(chat.chat_id, quest.id);
        if (ok) setToast("Shared with your buddy");
    };

    return (
        <View style={{flex: 1, backgroundColor: colors.canvas}}>
            <ChatSelectModal
                onPressChatRoom={shareToChat}
                title="Who would you like to share this quest with?"
                visible={shareOpen}
                setVisible={setShareOpen}
            />
            <ScrollView contentContainerStyle={{paddingBottom: 24}} showsVerticalScrollIndicator={false}>
                <Illustration name={category} height={300}/>
                <View style={{position: "absolute", top: insets.top + 8, left: 20, right: 20, flexDirection: "row",
                    gap: 10}}>
                    <IconButton icon="arrow-left" filled onPress={() => navigation.goBack()} accessibilityLabel="Back"/>
                    <View style={{flex: 1}}/>
                    {quest.video ? (
                        <IconButton icon="play" filled onPress={() => Linking.openURL(quest.video)}
                                    accessibilityLabel="Watch the video"/>
                    ) : null}
                    <IconButton icon="share-network" filled onPress={() => setShareOpen(true)}
                                accessibilityLabel="Share with a buddy"/>
                    <IconButton icon="heart" filled onPress={toggleFavourite}
                                color={favourite ? colors.danger : colors.ink} weight={favourite ? "fill" : "regular"}
                                accessibilityLabel={favourite ? "Remove from favourites" : "Save to favourites"}/>
                </View>
                <View style={{paddingHorizontal: 24, paddingTop: 22, gap: 10}}>
                    <View style={{flexDirection: "row", gap: 6, flexWrap: "wrap"}}>
                        <Tag label={journeyLabel(quest, journeyMap, journey)} category={category}/>
                        {minutesLabel(quest.estimated_time) ? <Tag label={minutesLabel(quest.estimated_time)} icon="clock"/> : null}
                        {difficultyLabel(quest.difficulty) ? <Tag label={difficultyLabel(quest.difficulty)}/> : null}
                    </View>
                    <Txt variant="title">{quest.name}</Txt>
                    {why ? <Txt color={colors.ink2}>{why}</Txt> : null}
                    {allSteps.length ? (
                        <View style={{marginTop: 8}}>
                            <Txt variant="bodyStrong" style={{marginBottom: 4}}>How to do it</Txt>
                            {allSteps.map((step, i) => (
                                <View key={i}>
                                    {i > 0 ? <Divider/> : null}
                                    <View style={{flexDirection: "row", gap: 14, paddingVertical: 12}}>
                                        <Txt variant="cardTitle" color={colors.accent} style={{width: 18}}>{i + 1}</Txt>
                                        <Txt style={{flex: 1}}>{step}</Txt>
                                    </View>
                                </View>
                            ))}
                        </View>
                    ) : null}
                </View>
            </ScrollView>
            {!viewOnly ? (
                <View style={{paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 16) + 4}}>
                    <Button title="Begin quest" testID="begin-quest"
                            onPress={() => navigation.navigate("Quest Response", {quest, journey})}/>
                </View>
            ) : (
                <View style={{height: insets.bottom}}/>
            )}
            <Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}
                   bottom={(viewOnly ? 24 : 96) + insets.bottom}/>
        </View>
    );
};

export default QuestDetailScreen;
