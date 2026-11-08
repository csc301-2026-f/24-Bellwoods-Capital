import React from "react";
import {render} from "@testing-library/react-native";
import {NetworkContext} from "../../contexts/Networking";

// Renders a redesigned screen with a fake NetworkContext and navigation. Each test file mocks
// "@react-navigation/native" and "react-native-safe-area-context" itself (see mockNavigation below).

export const makeNavigation = (extra = {}) => ({
    navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true, replace: jest.fn(), popToTop: jest.fn(), setOptions: jest.fn(),
    dispatch: jest.fn(), getState: () => ({routes: []}), ...extra,
});

export const renderScreen = (Component, {network = {}, params = {}, navigation = makeNavigation()} = {}) => {
    const utils = render(
        <NetworkContext.Provider value={{username: "me", journeys: [], token: "t", ...network}}>
            <Component navigation={navigation} route={{params}}/>
        </NetworkContext.Provider>
    );
    return {...utils, navigation};
};

/** Use inside jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation()). */
export const mockNavigation = () => {
    const ReactLib = require("react");
    return {
        useFocusEffect: (cb) => ReactLib.useEffect(() => cb(), []),
        useIsFocused: () => true,
        useNavigation: () => ({navigate: jest.fn(), goBack: jest.fn()}),
        CommonActions: {setParams: (p) => ({type: "SET_PARAMS", payload: {params: p}})},
    };
};
