import React, {useEffect, useState} from "react";
import {Platform} from "react-native";
import DateTimePicker, {DateTimePickerAndroid} from "@react-native-community/datetimepicker";
import {Button} from "./components";
import {Sheet} from "./layout";
import {colors} from "../theme/tokens";

/** Time picker: the native dialog on Android, a bottom sheet with a spinner on iOS. */
const TimePicker = ({visible, value, onConfirm, onCancel}) => {
    const [draft, setDraft] = useState(value);

    useEffect(() => {
        if (!visible) return;
        setDraft(value);
        if (Platform.OS === "android") {
            DateTimePickerAndroid.open({
                value,
                mode: "time",
                onChange: (event, date) => (event.type === "set" && date ? onConfirm(date) : onCancel()),
            });
        }
    }, [visible]);

    if (Platform.OS === "android") return null;
    return (
        <Sheet visible={visible} onClose={onCancel}>
            <DateTimePicker value={draft} mode="time" display="spinner" textColor={colors.ink}
                            onChange={(_, date) => date && setDraft(date)}/>
            <Button title="Done" onPress={() => onConfirm(draft)}/>
        </Sheet>
    );
};

export default TimePicker;
