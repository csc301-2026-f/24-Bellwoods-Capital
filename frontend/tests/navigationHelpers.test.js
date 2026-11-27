import {goBackWith} from "../utils/navigationHelpers";
import {makeNavigation} from "./helpers/renderScreen";

describe("goBackWith", () => {
    it("closes the form and hands the params to the screen that opened it", () => {
        const navigation = makeNavigation({getState: () => ({index: 1, routes: [
            {key: "explore-1", name: "Explore"}, {key: "form-1", name: "Create Quest"}]})});
        goBackWith(navigation, {created: "Quests"});
        expect(navigation.navigate).toHaveBeenCalledWith({key: "explore-1", params: {created: "Quests"}, merge: true});
        expect(navigation.goBack).not.toHaveBeenCalled();
    });

    it("just goes back when there's no screen underneath", () => {
        const navigation = makeNavigation();
        goBackWith(navigation, {created: "Journeys"});
        expect(navigation.goBack).toHaveBeenCalledTimes(1);
        expect(navigation.navigate).not.toHaveBeenCalled();
    });
});