import React, {useContext, useRef, useState} from "react";
import {Pressable, View} from "react-native";
import {NetworkContext} from "../../contexts/Networking";
import {Button, Card, Divider, Field, Icon, NavBar, Screen, Txt, colors, type} from "../../ui";
import {AccessPicker, CoverPicker, FormLabel} from "../../components/FormBits";
import {goBackWith} from "../../utils/navigationHelpers";

// Create or edit a journey, in the same style as the quest form. Same fields and checks as before.
// "Edit Journey" passes {journey}; "Create Journey" passes nothing. Quests are picked on the Quest Selection screen.

const JourneyFormScreen = ({navigation, route}) => {
    const context = useContext(NetworkContext);
    const existing = route.params?.journey;
    const [name, setName] = useState(existing?.name || "");
    const [description, setDescription] = useState(existing?.description || "");
    const [image, setImage] = useState(existing?.media ? {uri: existing.media} : null);
    const [access, setAccess] = useState(existing?.access || 3);
    const [quests, setQuests] = useState((existing?.quests || []).map((q) => q.name));
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState(false);
    const scrollRef = useRef(null);

    const submit = async () => {
        if (busy) return;
        const e = {};
        if (!name.trim()) e.name = "Give your journey a title.";
        if (!description.trim()) e.description = "Say what this journey is about.";
        if (!quests.length) e.quests = "Add at least one quest.";
        setErrors(e);
        if (Object.keys(e).length) {
            scrollRef.current?.scrollTo?.({y: 0, animated: true});
            return;
        }

        setBusy(true);
        try {
            let result;
            if (existing) {
                result = await context.updateJourney(existing.id, name, description, image, quests, access);
            } else {
                const email = await context.getUserEmail();
                result = await context.uploadJourney(name, description, image, quests, email, context.username, access, true);
            }
            if (!result || result.length === 0) return;
            if (existing) navigation.goBack();
            else goBackWith(navigation, {created: "Journeys"});
        } finally {
            setBusy(false);
        }
    };

    const pick = () => navigation.navigate("Quest Selection", {
        selected: quests,
        onQuestsSelected: (picked) => setQuests(picked.map((q) => q.name)),
    });

    return (
        <Screen
            scroll
            scrollRef={scrollRef}
            keyboard
            header={<NavBar title={existing ? "Edit journey" : "New journey"} backIcon="x" onBack={() => navigation.goBack()}/>}
            footer={<Button title={existing ? "Save changes" : "Create journey"} loading={busy} onPress={submit}/>}
            contentStyle={{gap: 16}}
        >
            <CoverPicker image={image} onChange={setImage}/>
            <Field label="Title" value={name} onChangeText={setName} placeholder="What will you call this journey?" error={errors.name}/>
            <Field label="Description" value={description} onChangeText={setDescription} multiline inputStyle={type.body}
                   placeholder="What is this journey about?" error={errors.description}/>

            <View style={{gap: 8}}>
                <FormLabel>Quests</FormLabel>
                <Card style={{paddingHorizontal: 16, borderColor: errors.quests ? colors.danger : colors.line}}>
                    {quests.map((q, i) => (
                        <View key={`${q}-${i}`}>
                            {i ? <Divider/> : null}
                            <View style={{flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12}}>
                                <Txt variant="small" color={colors.muted} style={{width: 18}}>{i + 1}</Txt>
                                <Txt style={{flex: 1}} numberOfLines={1}>{q}</Txt>
                                <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${q}`}
                                           onPress={() => setQuests((list) => list.filter((_, j) => j !== i))}>
                                    <Icon name="x" size={16} color={colors.muted}/>
                                </Pressable>
                            </View>
                        </View>
                    ))}
                    {quests.length ? <Divider/> : null}
                    <Pressable onPress={pick} accessibilityRole="button"
                               accessibilityLabel={quests.length ? "Change quests" : "Add quests"}
                               style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 10,
                                   paddingVertical: 12, opacity: pressed ? 0.7 : 1})}>
                        <Icon name={quests.length ? "pencil-simple" : "plus"} size={18} color={colors.accent}/>
                        <Txt variant="bodyStrong" color={colors.accent}>{quests.length ? "Change quests" : "Add quests"}</Txt>
                    </Pressable>
                </Card>
                {errors.quests ? <Txt variant="caption" color={colors.danger}>{errors.quests}</Txt> : null}
            </View>

            <View style={{gap: 8}}>
                <FormLabel>Who can see this</FormLabel>
                <AccessPicker value={access} onChange={setAccess}/>
            </View>
        </Screen>
    );
};

export default JourneyFormScreen;
