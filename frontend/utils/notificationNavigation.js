import {notificationRoute} from "./notificationRoute";

// Keep a tap pending until the signed-in navigator has mounted (including cold starts).
export const createNotificationNavigation = (getNavigation, onHandled = () => {}) => {
    let pending = null;
    const handled = new Set();
    const flush = () => {
        const navigation = getNavigation();
        if (!pending || !navigation?.isReady()) return;
        if (!navigation.getRootState()?.routeNames?.includes("Tabs")) return;
        const destination = pending;
        pending = null;
        navigation.navigate("Tabs", destination);
        onHandled();
    };
    const receive = (response) => {
        const request = response?.notification?.request;
        const data = request?.content?.data;
        const route = data?.type === "buddy_request"
            ? ["Tabs", {screen: "BuddiesTab", params: {screen: "SeeBuddyRequest", initial: false}}]
            : notificationRoute(data);
        if (!route) return;
        if (request.identifier && handled.has(request.identifier)) return;
        if (request.identifier) handled.add(request.identifier);
        pending = route[1];
        flush();
    };
    return {receive, flush};
};
