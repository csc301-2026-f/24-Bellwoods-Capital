import React, {useCallback, useContext, useRef, useState} from "react";
import {Alert, View} from "react-native";
import Slider from "@react-native-community/slider";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Card, Field, NavBar, Screen, Txt, colors, type} from "../../ui";
import {AccessPicker, CoverPicker, FormLabel} from "../../components/FormBits";
import QuestCreationSuccess from "../../components/QuestCreationSuccess";
import {goBackWith} from "../../utils/navigationHelpers";

// Create or edit a quest (Figma: 06 You → Create quest). Same fields and checks as before; only the look changed.
// "Edit Quest" passes {quest}; "Create Quest" passes nothing.

const QuestFormScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const existing = route.params?.quest;
    const [name, setName] = useState(existing?.name || "");
    const [explanation, setExplanation] = useState(existing?.explanation || "");
    const [instructions, setInstructions] = useState(existing?.instructions || "");
    const [minutes, setMinutes] = useState(existing?.estimated_time?.toString() || "");
    const [survey, setSurvey] = useState(existing?.survey_question || "");
    const [numericDescription, setNumericDescription] = useState(existing?.numeric_description || "");
    const [numericUnit, setNumericUnit] = useState(existing?.numeric_unit || "");
    const [difficulty, setDifficulty] = useState(existing?.difficulty || 0);
    const [image, setImage] = useState(existing?.media ? {uri: existing.media} : null);
    const [access, setAccess] = useState(existing?.access || 3);
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);
    const scrollRef = useRef(null);

    const [created, setCreated] = useState(null); // {name, title}, while the "Quest created" card shows
    const submit = async () => {
        if (busy) return;
        const e = {};
        if (!name.trim()) e.name = "Give your quest a title.";
        if (!instructions.trim()) e.instructions = "Say how to do this quest.";
        if (!explanation.trim()) e.explanation = "Say why this quest is worth doing.";
        if (numericUnit && !numericDescription) e.numericDescription = "Add what you’re counting.";
        if (minutes && isNaN(parseInt(minutes, 10))) e.minutes = "Use a number of minutes.";
        setErrors(e);
        if (Object.keys(e).length) {
            scrollRef.current?.scrollTo?.({y: 0, animated: true});
            return;
        }

        setBusy(true);
        try {
            let result;
            if (existing) {
                result = await context.updateQuest(existing.id, name, survey, minutes, difficulty, image,
                    numericDescription, numericUnit, instructions, explanation, access);
            } else {
                const email = await context.getUserEmail();
                result = await context.newQuest(name, "description", context.username, email, survey, minutes, difficulty,
                    image, "", numericDescription, numericUnit, instructions, explanation, access, true);
            }
            if (!result || (Array.isArray(result) && result.length === 0)) {
                Alert.alert(existing ? "Couldn’t save the quest" : "Quest creation failed", "Please try again.");
                return;
            }
            // A new quest gets a short "Quest created" moment that says where it went, then the screen closes.
            // An edit that makes a quest public or buddies-only gets the same card, so people know where it is.
            if (!existing) setCreated({name: name.trim(), title: "Quest created"});
            else if (Number(access) !== Number(existing.access) && Number(access) !== 3) setCreated({name: name.trim(), title: "Quest updated"});
            else navigation.goBack();
        } catch (err) {
            console.warn("Saving the quest failed:", err);
            Alert.alert(existing ? "Couldn’t save the quest" : "Quest creation failed", "Please try again.");
        } finally {
            setBusy(false);
        }
    };
    const finishCreated = useCallback(() => goBackWith(navigation, {created: "Quests"}), [navigation]);

    // Fixed-height boxes that scroll inside, so the page can still scroll while typing (#3).
    const multi = {multiline: true, fixedHeight: 200, inputStyle: type.body};
    return (
        <Screen
            scroll
            scrollRef={scrollRef}
            keyboard
            header={<NavBar title={existing ? "Edit quest" : "New quest"} backIcon="x" onBack={() => navigation.goBack()}/>}
            footer={<Button title={existing ? "Save changes" : "Create quest"} loading={busy} disabled={created !== null}
                            onPress={submit}/>}
            contentStyle={{gap: 16}}
        >
            {created !== null ? (
                <QuestCreationSuccess questName={created.name} title={created.title} access={access}
                                      onFinish={finishCreated}/>
            ) : null}
            <CoverPicker image={image} onChange={setImage}/>
            <Field label="Title" value={name} onChangeText={setName} placeholder="What will you call this quest?" error={errors.name}/>
            <Field label="Instructions" value={instructions} onChangeText={setInstructions} {...multi}
                   placeholder="How to complete this quest" error={errors.instructions}/>
            <Field label="Why do this quest?" value={explanation} onChangeText={setExplanation} {...multi}
                   placeholder="How does this quest help?" error={errors.explanation}/>
            <Field label="Estimated time" value={minutes} onChangeText={setMinutes} keyboardType="number-pad"
                   placeholder="Minutes" error={errors.minutes}
                   trailing={<Txt variant="small" color={colors.ink2}>min</Txt>}/>

            <View style={{gap: 8}}>
                <FormLabel>Who can see this</FormLabel>
                <AccessPicker value={access} onChange={setAccess}/>
            </View>

            <Txt variant="captionStrong" color={colors.muted} style={{marginTop: 8}}>OPTIONAL</Txt>
            <Field label="Reflection question" value={survey} onChangeText={setSurvey}
                   placeholder="What do you want people to reflect on?"
                   helper="Shown after someone finishes the quest."/>
            <View style={{gap: 8}}>
                <FormLabel>Something to count (optional)</FormLabel>
                <View style={{flexDirection: "row", gap: 10}}>
                    <Field value={numericDescription} onChangeText={setNumericDescription} placeholder="What to count"
                           error={errors.numericDescription} style={{flex: 3}}/>
                    <Field value={numericUnit} onChangeText={setNumericUnit} placeholder="Unit" style={{flex: 2}}/>
                </View>
                <Txt variant="caption" color={colors.ink2}>
                    Each time someone finishes it they log a number, like “{numericDescription || "Push ups"}: 7
                    {" "}{numericUnit || "times"}”, and Thrive adds up their total.
                </Txt>
            </View>
            <Card padded style={{gap: 6}}>
                <View style={{flexDirection: "row", alignItems: "center"}}>
                    <Txt variant="bodyStrong" style={{flex: 1}}>Difficulty</Txt>
                    <Txt variant="small" color={colors.ink2}>{difficulty ? `${difficulty} of 10` : "Not set"}</Txt>
                </View>
                <Slider minimumValue={1} maximumValue={10} step={1} value={difficulty || 1} onValueChange={setDifficulty}
                        minimumTrackTintColor={colors.accent} maximumTrackTintColor={colors.lineStrong}
                        thumbTintColor={colors.accent} accessibilityLabel="Difficulty"/>
                <View style={{flexDirection: "row", justifyContent: "space-between"}}>
                    <Txt variant="caption" color={colors.muted}>Easy</Txt>
                    <Txt variant="caption" color={colors.muted}>Hard</Txt>
                </View>
            </Card>
        </Screen>
    );
};

export default QuestFormScreen;
