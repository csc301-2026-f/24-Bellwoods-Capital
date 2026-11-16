/**
Used by the quest and journey forms so Explore → Created can tell what was just made.
 */
export const goBackWith = (navigation, params) => {
    const {routes = [], index} = navigation.getState() || {};
    const opener = routes[index - 1];
    if (opener) navigation.navigate({key: opener.key, params, merge: true});
    else navigation.goBack();
};