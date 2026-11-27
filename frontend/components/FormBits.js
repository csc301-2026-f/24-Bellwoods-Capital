import React, {useState} from "react";
import {Image, Pressable, View} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {Button, Divider, Icon, IconWell, Radio, Sheet, Txt, colors} from "../ui";

// Shared pieces for the create/edit quest and journey forms (Figma: 06 You → Create quest).

export const ACCESS = [
    {value: 1, label: "Everyone", caption: "Anyone on Thrive can find it", icon: "globe-simple"},
    {value: 2, label: "Buddies only", caption: "Only your buddies can see it", icon: "users"},
    {value: 3, label: "Only you", caption: "Visible in your library", icon: "lock-simple"},
];

/**
 * Dashed cover box. Tapping picks an image; once set it shows the image with Change / Remove.
 * Note: images are stored on Cloudinary, which rejects files over 10 MB (10485760 bytes).
 * A larger image makes the quest/journey save fail with a 500 from the backend.
 */
export const CoverPicker = ({image, onChange}) => {
    const pick = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.All, allowsEditing: true, aspect: [4, 3], quality: 1,
        });
        if (!result.canceled) onChange(result.assets[0]);
    };
    if (image?.uri) {
        return (
            <View style={{gap: 10}}>
                <Image source={{uri: image.uri}} style={{height: 168, borderRadius: 18, backgroundColor: colors.sunken}}/>
                <View style={{flexDirection: "row", gap: 10}}>
                    <Button small variant="secondary" icon="image" title="Change image" onPress={pick} style={{flex: 1}}/>
                    <Button small variant="ghost" icon="trash" title="Remove" onPress={() => onChange(null)} style={{flex: 1}}/>
                </View>
            </View>
        );
    }
    return (
        <Pressable onPress={pick} accessibilityRole="button" accessibilityLabel="Add a cover image"
                   style={({pressed}) => ({height: 112, borderRadius: 18, backgroundColor: colors.sunken,
                       borderWidth: 1, borderColor: colors.lineStrong, borderStyle: "dashed", flexDirection: "row",
                       alignItems: "center", justifyContent: "center", gap: 8, opacity: pressed ? 0.7 : 1})}>
            <Icon name="image" size={22} color={colors.ink2}/>
            <Txt variant="small" color={colors.ink2}>Add a cover image</Txt>
        </Pressable>
    );
};


/** "Who can see this" row that opens a sheet with the options 
 * (the quest/journey ones unless others are given). */
export const AccessPicker = ({value, onChange, options = ACCESS, title = "Who can see this?"}) => {
    const [open, setOpen] = useState(false);
    const current = options.find((a) => a.value === value) || options[options.length - 1];
    return (
        <>
            <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${title.replace("?", "")}: ${current.label}`}
                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12,
                           paddingHorizontal: 16, borderRadius: 18, borderWidth: 1, borderColor: colors.line,
                           backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1})}>
                <IconWell icon={current.icon} size={36}/>
                <View style={{flex: 1, gap: 1}}>
                    <Txt variant="bodyStrong">{current.label}</Txt>
                    <Txt variant="caption" color={colors.ink2}>{current.caption}</Txt>
                </View>
                <Icon name="caret-down" size={18} color={colors.muted}/>
            </Pressable>
            <Sheet visible={open} onClose={() => setOpen(false)}>
                <Txt variant="cardTitle">{title}</Txt>
                <View>
                    {options.map((a, i) => (
                        <View key={a.value}>
                            {i ? <Divider/> : null}
                            <Pressable onPress={() => {
                                onChange(a.value);
                                setOpen(false);
                            }} accessibilityRole="radio" accessibilityState={{selected: a.value === value}}
                                       style={({pressed}) => ({flexDirection: "row", alignItems: "center", gap: 12,
                                           paddingVertical: 12, opacity: pressed ? 0.7 : 1})}>
                                <IconWell icon={a.icon} size={36}/>
                                <View style={{flex: 1}}>
                                    <Txt>{a.label}</Txt>
                                    <Txt variant="caption" color={colors.ink2}>{a.caption}</Txt>
                                </View>
                                <Radio selected={a.value === value}/>
                            </Pressable>
                        </View>
                    ))}
                </View>
            </Sheet>
        </>
    );
};

/** Small grey label above a group of fields. */
export const FormLabel = ({children}) => <Txt variant="small" color={colors.ink2}>{children}</Txt>;
