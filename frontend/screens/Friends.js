import "react-native-gesture-handler";
import React from "react";
import {Ionicons, AntDesign} from "@expo/vector-icons";
import {
    StyleSheet,
    Text,
    SafeAreaView,
    View,
    TouchableOpacity,
    FlatList,
    ActivityIndicator
} from "react-native";
import {NetworkContext} from "../contexts/Networking";
import {ThemeContext} from "../contexts/ThemeContext";
import {Avatar} from "react-native-paper";
import {TextInput} from 'react-native';

export default class Friends extends React.Component {
    static contextType = NetworkContext;

    state = {
        buddies: [],
        filteredBuddies: [],
        searchQuery: "",
        loading: true,
    };

    getBuddies = async () => {
        this.setState({loading: true});
        await this.context.fetchBuddy();

        // Sort alphabetically
        const sortedBuddies = [...this.context.buddies].sort((a, b) =>
            a.username.toLowerCase().localeCompare(b.username.toLowerCase())
        );
        console.log("sorted:", sortedBuddies);
        this.setState({
            buddies: sortedBuddies,
            filteredBuddies: sortedBuddies,
            loading: false,
        });
    };

    filterFriends = (query) => {
        this.setState({searchQuery: query});

        if (query.trim() === "") {
            this.setState({filteredBuddies: this.state.buddies});
        } else {
            const filtered = this.state.buddies.filter((buddy) =>
                buddy.username.toLowerCase().includes(query.toLowerCase())
            );
            this.setState({filteredBuddies: filtered});
        }
    };

    componentDidMount() {
        this._unsubscribe = this.props.navigation.addListener("focus", () => {
            this.getBuddies();
        });
    }

    componentWillUnmount() {
        this._unsubscribe();
    }

    navigateToAddBuddy = () => {
        this.props.navigation.navigate("Add Buddy");
    };

    renderItem = (currentTheme) => ({item}) => {
        let displayName = item.firstname + " " + item.lastname;
        let name = displayName.split(' ').filter(word => word.trim() !== '');
        const initials = name.length >= 2 ? (name[0][0] + name[1][0]).toUpperCase() : name[0][0].toUpperCase();
        return (
            <TouchableOpacity
                style={styles.friendItem}
                onPress={() => this.props.navigation.navigate("Profile", {username: item.username})}
            >
                {item.profile_picture ? (
                    <Avatar.Image size={50} source={{uri: item.profile_picture}}
                                  style={{marginRight: 9}}/>
                ) : (
                    <Avatar.Text
                        size={50}
                        label={initials}
                        labelStyle={{
                            color: currentTheme.headerTitle,
                            lineHeight: 36,
                            fontWeight: '400'
                        }}
                        style={{
                            backgroundColor: currentTheme.cardBackground,
                            borderWidth: 2,
                            borderColor: currentTheme.text + "99",
                            marginRight: 9
                        }}
                    />
                )}
                <View style={styles.friendInfo}>
                    <Text
                        style={[styles.friendName, {color: currentTheme.text}]}>{item.firstname} {item.lastname}</Text>
                    <Text style={{
                        color: currentTheme.text + "99",
                        fontSize: 12
                    }}>Level {item.level}</Text>
                </View>
                <Ionicons name="chevron-forward" size={24}
                          color={currentTheme.text}/>
            </TouchableOpacity>
        );
    };


    render() {
        return (
            <ThemeContext.Consumer>
                {({currentTheme}) => {
                    const dynamicStyles = createDynamicStyles(currentTheme);

                    return (
                        <View
                            style={[styles.container, {backgroundColor: currentTheme.background}]}>
                            <SafeAreaView style={styles.safeArea}>
                                {/* Search Bar */}
                                <View style={styles.searchContainer}>
                                    <View
                                        style={[styles.searchBar, {backgroundColor: currentTheme.cardBackground}]}>
                                        <Ionicons name="search" size={20}
                                                  color={currentTheme.text}
                                                  style={styles.searchIcon}/>
                                        <TextInput
                                            style={[styles.searchInput, {color: currentTheme.text}]}
                                            placeholder="Search friends"
                                            placeholderTextColor={currentTheme.text + "99"}
                                            value={this.state.searchQuery}
                                            onChangeText={this.filterFriends}
                                            underlineColor="transparent"
                                            underlineColorAndroid="transparent"
                                            selectionColor='rgb(0, 122, 255)'
                                            activeUnderlineColor='transparent'
                                            mode="flat"
                                        />
                                    </View>
                                    <TouchableOpacity
                                        style={[styles.addButton, {backgroundColor: currentTheme.headerTitle}]}
                                        onPress={this.navigateToAddBuddy}
                                    >
                                        <AntDesign name="adduser" size={24}
                                                   color={currentTheme.background}/>
                                    </TouchableOpacity>
                                </View>

                                {this.state.loading ? (
                                    <ActivityIndicator size="large"
                                                       color={currentTheme.headerTitle}
                                                       style={styles.loader}/>
                                ) : (
                                    <FlatList
                                        data={this.state.filteredBuddies}
                                        renderItem={this.renderItem(currentTheme)}
                                        keyExtractor={(item) => item.username}
                                        contentContainerStyle={styles.list}
                                        ListEmptyComponent={
                                            <View style={styles.emptyContainer}>
                                                {this.state.searchQuery === "" ? (
                                                    <>
                                                        <Text
                                                            style={[dynamicStyles.emptyText, {color: currentTheme.headerTitle}]}>No
                                                            friends yet</Text>
                                                        <Text
                                                            style={[dynamicStyles.emptySubText, {color: currentTheme.text}]}>
                                                            Add friends to start
                                                            chatting and sharing
                                                            quests!
                                                        </Text>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Text
                                                            style={[dynamicStyles.emptyText, {color: currentTheme.headerTitle}]}>No
                                                            friends found</Text>
                                                        <Text
                                                            style={[dynamicStyles.emptySubText, {color: currentTheme.text}]}>
                                                            Try a different
                                                            search term
                                                        </Text>
                                                    </>
                                                )}
                                            </View>
                                        }
                                    />
                                )}
                            </SafeAreaView>
                        </View>
                    );
                }}
            </ThemeContext.Consumer>
        );
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    linearGradient: {
        flex: 1,
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    addButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
    },
    searchContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 10,
        marginHorizontal: 10,
        marginTop: 10
    },
    searchBar: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 10,
        paddingHorizontal: 10,
        marginRight: 5
    },
    searchInput: {
        fontSize: 16,
        flex: 1,
        padding: 10,
        backgroundColor: "transparent",
    },
    searchIcon: {
        marginRight: 10,
    },
    list: {
        paddingVertical: 8,
    },
    loader: {
        marginTop: 50,
    },
    friendItem: {
        padding: 10,
        marginBottom: 5,
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        borderRadius: 100,
        width: 50,
        height: 50,
        marginRight: 9,
        alignItems: "center",
        justifyContent: "center",
    },
    friendInfo: {
        flex: 1,
    },
    friendName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        marginTop: 50,
    },
    addFriendButton: {
        marginTop: 10,
    },
});

const createDynamicStyles = (theme) => StyleSheet.create({
    emptyText: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    emptySubText: {
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 20,
    },
});