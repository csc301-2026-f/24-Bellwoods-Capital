import * as React from 'react';
import {List} from 'react-native-paper';
import {StyleSheet} from 'react-native';
import {ThemeContext} from "../contexts/ThemeContext";

const QuestExplanation = ({quest}) => {
    const {currentTheme} = React.useContext(ThemeContext);
    const [expanded, setExpanded] = React.useState(false);

    const styles = createStyles(currentTheme);

    const handlePress = () => setExpanded(!expanded);

    return (
        <List.Section>
            <List.Accordion
                style={styles.background}
                titleStyle={styles.headingBold}
                title="Why do this quest?"
                expanded={expanded}
                onPress={handlePress}>
                <List.Item
                    style={styles.background}
                    descriptionStyle={styles.body}
                    description={quest.explanation}
                    descriptionNumberOfLines={null}
                ></List.Item>
            </List.Accordion>
        </List.Section>
    );
};

const createStyles = (theme) => StyleSheet.create({
    headingBold: {
        fontSize: 15,
        color: theme.text,
        marginHorizontal: 10,
        fontWeight: "bold",
    },
    body: {
        fontSize: 14,
        color: theme.text,
        marginHorizontal: 10,
        marginTop: -20,
        flexWrap: 'wrap'
    },
    background: {
        flex: 5,
        backgroundColor: theme.cardBackground,
        display: "flex",
        flexDirection: "column",
    },
});

export default QuestExplanation;