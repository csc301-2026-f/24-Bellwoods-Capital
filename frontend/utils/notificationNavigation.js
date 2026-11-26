import {notificationRoute} from "./notificationRoute";

// Keep a tap pending until the signed-in navigator has mounted (including cold starts).
export const createNotificationNavigation = (getNavigation, onHandled = () => {}) => {
    // Retain the latest recognized tap while navigation or sign-in/setup is still loading.
    let pending = null;
    const handled = new Set();
    const flush = () => {
        const navigation = getNavigation();
        if (!pending || !navigation?.isReady()) return;
        const root = navigation.getRootState();
        // Tabs can be declared while login/setup is active; never skip those screens.
        if (root?.routes?.[root.index]?.name !== "Tabs") return;
        const destination = pending;
        // Clear before navigating: navigation itself can trigger another flush via onStateChange.
        pending = null;
        // Preserve the route name and params returned by the shared routing function.
        navigation.navigate(...destination);
        // Only clear Expo's saved response after the navigation call completes.
        onHandled();
    };
    const receive = (response) => {
        const request = response?.notification?.request;
        const data = request?.content?.data;
        const route = notificationRoute(data, request?.identifier);
        if (!route) return;
        // Expo normally supplies an identifier. Without one, we cannot reliably
        // distinguish a duplicate delivery from a separate notification tap.
        // Startup and the live listener can deliver the same tap during this app session.
        if (request.identifier && handled.has(request.identifier)) return;
        if (request.identifier) handled.add(request.identifier);
        pending = route;
        flush();
    };
    return {receive, flush};
};

// Optional across runtimes/native builds. Async wrappers also turn synchronous
// native errors into rejections that callers can handle without breaking navigation.
export const readSavedNotificationResponse = async (notifications) =>
    notifications.getLastNotificationResponseAsync?.();

export const clearSavedNotificationResponse = async (notifications) =>
    notifications.clearLastNotificationResponseAsync?.();
