import React, {useState} from "react";
import {View} from "react-native";
import {LibraryList} from "../../components/LibraryList";
import {Chip, NavBar, Screen, Segmented, Toast} from "../../ui";

// Your library: quests and journeys you saved, made, or were sent by buddies.
// Replaces the old Library (Created / Shared / Favourites / History). History lives on its own screen.
// The list itself is LibraryList, which Explore → Created shows too.

const TABS = ["Favourites", "Created", "Shared"];
const KIND = ["Quests", "Journeys"];

const LibraryScreen = ({navigation, route}) => {
    const [tab, setTab] = useState(route.params?.tab === "Created" ? 1 : route.params?.tab === "Shared" ? 2 : 0);
    const [kind, setKind] = useState(0);
    const [toast, setToast] = useState(null);

    const tabName = TABS[tab];
    const showKind = tabName !== "Shared";
    const key = `${tabName}-${showKind ? KIND[kind] : "Quests"}`;

    return (
        <Screen
            padded={false}
            header={<NavBar title="Your library" onBack={() => navigation.goBack()}/>}
            overlay={<Toast visible={!!toast} text={toast || ""} onHide={() => setToast(null)}/>}
            contentStyle={{paddingTop: 4}}
        >
            <View style={{paddingHorizontal: 24, gap: 12, paddingBottom: 4}}>
                <Segmented options={TABS} value={tab} onChange={(i) => {
                    setTab(i);
                    setKind(0);
                }}/>
                {showKind ? (
                    <View style={{flexDirection: "row", gap: 8, alignItems: "center"}}>
                        {KIND.map((k, i) => (
                            <Chip key={k} small label={k} selected={kind === i} accessibilityRole="tab"
                                  onPress={() => setKind(i)}/>
                        ))}
                    </View>
                ) : null}
            </View>
            <LibraryList section={key} navigation={navigation} onToast={setToast}/>
        </Screen>
    );
};

export default LibraryScreen;