import React from "react";
import {View, Text, TouchableOpacity, ScrollView} from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

/**
 * The heading row of a filter section: the title in capitals and an "N selected" counter.
 * Exported so sections not built with FilterSection (e.g. Journeys) can match the style.
 */
export const FilterSectionHeader = ({title, count, theme}) => (
    <View
        style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 10,
        }}
    >
        <Text
            accessibilityRole="header"
            style={{
                fontSize: 13,
                fontWeight: "bold",
                letterSpacing: 1,
                color: theme.headerTitle,
            }}
        >
            {title.toUpperCase()}
        </Text>
        <Text style={{fontSize: 13, color: theme.inactiveTint}}>
            {count} selected
        </Text>
    </View>
);

/**
 * One section of the "Filter Quests" popup: a title, an "N selected" counter,
 * and a wrapping row of tick-box chips.
 *
 * Props:
 *  - title:    section heading, e.g. "Time"
 *  - options:  [{id, label}] chips to show
 *  - selected: Set of selected option ids
 *  - onToggle: (id) => void, called when a chip is pressed
 *  - theme:    the app's current theme object (ThemeContext.currentTheme)
 *  - testID:   optional prefix for test ids (chips get `${testID}-${id}`)
 *  - singleSelect: optional, shows round radio-style chips (caller keeps at most one selected)
 *  - maxHeight: optional, caps the chip area; extra chips scroll inside this section
 */
const FilterSection = ({title, options, selected, onToggle, theme, testID, singleSelect, maxHeight}) => {
    return (
        <View
            style={{
                width: "100%",
                paddingVertical: 12,
                borderTopWidth: 1,
                borderTopColor: theme.tabBarBorder,
            }}
        >
            <FilterSectionHeader title={title} count={selected.size} theme={theme} />

            <ScrollView
                style={{maxHeight}}
                contentContainerStyle={{flexDirection: "row", flexWrap: "wrap"}}
                nestedScrollEnabled
                testID={testID ? `${testID}-scroll` : undefined}
            >
                {options.map((option) => {
                    const isSelected = selected.has(option.id);
                    return (
                        <TouchableOpacity
                            key={option.id}
                            onPress={() => onToggle(option.id)}
                            testID={testID ? `${testID}-${option.id}` : undefined}
                            accessibilityRole={singleSelect ? "radio" : "checkbox"}
                            accessibilityState={{checked: isSelected}}
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                backgroundColor: theme.cardBackground,
                                borderWidth: 1,
                                borderColor: isSelected ? theme.headerTitle : theme.tabBarBorder,
                                borderRadius: 12,
                                paddingVertical: 8,
                                paddingHorizontal: 12,
                                maxWidth: "100%",
                                marginRight: 8,
                                marginBottom: 8,
                            }}
                        >
                            <Icon
                                accessible={false}
                                accessibilityElementsHidden
                                importantForAccessibility="no"
                                name={
                                    singleSelect
                                        ? (isSelected ? "radiobox-marked" : "radiobox-blank")
                                        : (isSelected ? "checkbox-marked" : "checkbox-blank-outline")
                                }
                                size={20}
                                color={isSelected ? theme.headerTitle : theme.inactiveTint}
                                style={{marginRight: 8}}
                            />
                            <Text style={{fontSize: 15, color: theme.text, flexShrink: 1}}>
                                {option.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
};

export default FilterSection;
