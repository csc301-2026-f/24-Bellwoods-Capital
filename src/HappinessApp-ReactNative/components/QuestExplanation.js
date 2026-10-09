import * as React from 'react';
import { List } from 'react-native-paper';
import { StyleSheet } from 'react-native';
 
const QuestExplanation = ({ quest }) => {
    const [expanded, setExpanded] = React.useState(false);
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
              descriptionStyle={styles.body}
              description={quest.explanation}
              descriptionNumberOfLines={null}
              ></List.Item>
          </List.Accordion>
        </List.Section>
    );
};

const styles = StyleSheet.create({
  headingBold: {
    fontSize: 14,
    color: "#27214D",
    marginHorizontal: 10,
    fontWeight: "bold",
  },
  body: {
    fontSize: 14,
    color: "#27214D",
    marginHorizontal: 10,
    marginTop: -20,
    flexWrap: 'wrap'
  },
  background: {
    flex: 5,
    backgroundColor: "#edf7f5",
    display: "flex",
    flexDirection: "column",
  },
})

export default QuestExplanation;