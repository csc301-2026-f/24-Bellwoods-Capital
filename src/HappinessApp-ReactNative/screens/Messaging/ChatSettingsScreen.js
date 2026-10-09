import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TextInput, 
  Button,
  StyleSheet,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { NetworkContext } from '../../contexts/Networking';

const ChatSettingsScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { chat_id } = route.params;

  const netContext = useContext(NetworkContext);


  /*
  const [chatName, setChatName] = useState('');
  */

  const [members, setMembers] = useState([]);
  const [buddies, setBuddies] = useState([]);
  const [selectedBuddies, setSelectedBuddies] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const allChats = await netContext.getChats();
        const thisChat = allChats.find((c) => c.chat_id === chat_id);

        if (thisChat) {

          /*
          setChatName(thisChat.name);
          */

          const membersWithRealNames = await Promise.all(
            thisChat.members.map(async (m) => {
              try {
                const realName = await netContext.getRealName(m.username);
                return { ...m, realName };
              } catch {
                return { ...m, realName: "Unknown" };
              }
            })
          );
          setMembers(membersWithRealNames);
        } else {
          Alert.alert('Not found', 'Could not find chat.');
        }

        // Load buddies
        const buddiesList = await netContext.fetchBuddy();
        const buddiesWithRealNames = await Promise.all(
          buddiesList.map(async (name, index) => {
            try {
              const realName = await netContext.getRealName(name);
              return { id: String(index), name, realName };
            } catch {
              return { id: String(index), name, realName: "Unknown" };
            }
          })
        );
        setBuddies(buddiesWithRealNames);
      } catch (error) {
        console.error(error);
        Alert.alert('Error', 'Failed to load chat details');
      }
    })();
  }, [chat_id]);


  /*
  const handleRenameChat = async () => {
    try {
      const updatedChat = await netContext.renameChat(chat_id, chatName);
      setChatName(updatedChat.name);
      Alert.alert('Success', 'Group name updated!');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Could not rename chat');
    }
  };
  */

  const handleAddMember = async (username) => {
    if (!username) return;
    try {
      await netContext.addMemberToChat(chat_id, username);
      Alert.alert('Success', `${username} added!`);

      const allChats = await netContext.getChats();
      const thisChat = allChats.find((c) => c.chat_id === chat_id);
      if (thisChat) {
        const updatedMembersWithRealNames = await Promise.all(
          thisChat.members.map(async (m) => {
            try {
              const realName = await netContext.getRealName(m.username);
              return { ...m, realName };
            } catch {
              return { ...m, realName: "Unknown" };
            }
          })
        );
        setMembers(updatedMembersWithRealNames);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', `Could not add ${username}`);
    }
  };

  const handleSelectBuddy = (username) => {
    setSelectedBuddies((prev) =>
      prev.includes(username)
        ? prev.filter((u) => u !== username)
        : [...prev, username]
    );
  };

  // Filter out buddies that are already members
  const currentMemberUsernames = new Set(members.map((m) => m.username));
  const filteredBuddies = buddies.filter(
    (b) => !currentMemberUsernames.has(b.name)
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContentContainer}>
        <View style={styles.container}>
          <Text style={styles.title}>Chat Settings</Text>

          {/*
          <Text style={styles.label}>Group Name</Text>
          <TextInput
            style={styles.input}
            value={chatName}
            onChangeText={setChatName}
          />
          <Button title="Save New Name" onPress={handleRenameChat} />
          */}

          <Text style={styles.label}>Current Members</Text>
          <View style={styles.membersListContainer}>
            <FlatList
              data={members}
              keyExtractor={(item) => item.username}
              renderItem={({ item }) => (
                <View style={styles.contactItemContainer}>
                  <Text>{`${item.username} (${item.realName || "Unknown"})`}</Text>
                </View>
              )}
              scrollEnabled={true}
              showsVerticalScrollIndicator={true}
            />
          </View>

          <Text style={styles.label}>Add a Member</Text>
          <View style={styles.buddiesListContainer}>
            <FlatList
              data={filteredBuddies}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = selectedBuddies.includes(item.name);
                return (
                  <View
                    style={[
                      styles.contactItemContainer,
                      { borderColor: isSelected ? '#6200ee' : 'gray' },
                    ]}
                  >
                    <Text
                      onPress={() => handleSelectBuddy(item.name)}
                      style={{ color: isSelected ? '#6200ee' : 'black' }}
                    >
                      {`${item.name} (${item.realName})`}
                    </Text>
                    {isSelected && (
                      <Text style={{ color: '#6200ee', fontWeight: 'bold' }}>
                        SELECTED
                      </Text>
                    )}
                  </View>
                );
              }}
              scrollEnabled={true}
              showsVerticalScrollIndicator={true}
            />
          </View>

          <Button
            title="Add Selected Members"
            onPress={async () => {
              for (const username of selectedBuddies) {
                await handleAddMember(username);
              }
              setSelectedBuddies([]);
            }}
            disabled={selectedBuddies.length === 0}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ChatSettingsScreen;

const styles = StyleSheet.create({
  scrollContentContainer: {
    paddingBottom: 20,
  },
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  label: {
    marginTop: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 8,
    marginVertical: 8,
  },
  contactItemContainer: {
    backgroundColor: 'white',
    padding: 10,
    borderWidth: 2,
    borderColor: 'gray',
    width: '80%',
    elevation: 1,
    alignSelf: 'center',
    borderRadius: 5,
    marginBottom: '2%',
  },

  membersListContainer: {
    height: 220,
    marginBottom: 20,
  },
  buddiesListContainer: {
    height: 220,
    marginBottom: 20,
  },
});
