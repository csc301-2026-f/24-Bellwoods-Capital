import {fireEvent, render, waitFor} from "@testing-library/react-native";
import QuestDetailScreen from "../screens/quest/QuestDetailScreen";
import QuestVideo from "../components/QuestVideo";
import {embedHtml, parseQuestVideo} from "../utils/questVideo";
import {renderScreen} from "./helpers/renderScreen";

jest.mock("@react-navigation/native", () => require("./helpers/renderScreen").mockNavigation());
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../components/ChatSelectModal", () => ({ChatSelectModal: () => null}));
jest.mock("expo-notifications", () => ({
    getPermissionsAsync: jest.fn().mockResolvedValue({granted: true}),
    requestPermissionsAsync: jest.fn(),
    scheduleNotificationAsync: jest.fn().mockResolvedValue("n1"),
    cancelScheduledNotificationAsync: jest.fn(),
    SchedulableTriggerInputTypes: {DATE: "date"},
}));
jest.useRealTimers();

describe("parseQuestVideo", () => {
    // The four video links in the quest data.
    it("reads youtube.com/watch links", () => {
        const v = parseQuestVideo("https://www.youtube.com/watch?v=KgzLzbd-zT4");
        expect(v).toMatchObject({provider: "youtube", id: "KgzLzbd-zT4"});
        expect(v.embedUrl).toContain("https://www.youtube.com/embed/KgzLzbd-zT4?");
        expect(v.embedUrl).toContain("playsinline=1");
        expect(v.thumbnail).toBe("https://i.ytimg.com/vi/KgzLzbd-zT4/hqdefault.jpg");
    });

    it("reads youtu.be short links", () => {
        expect(parseQuestVideo("https://youtu.be/1Evwgu369Jw")).toMatchObject({provider: "youtube", id: "1Evwgu369Jw"});
    });

    it("reads Vimeo links and ignores tracking parameters", () => {
        const v = parseQuestVideo("https://vimeo.com/134892175?ref=em-share");
        expect(v).toMatchObject({provider: "vimeo", id: "134892175", thumbnail: null});
        expect(v.embedUrl).toBe("https://player.vimeo.com/video/134892175?autoplay=1&playsinline=1");
    });

    it("keeps the privacy hash of unlisted Vimeo videos", () => {
        const v = parseQuestVideo("https://vimeo.com/123456/abcdef12");
        expect(v.embedUrl).toContain("&h=abcdef12");
        expect(v.watchUrl).toBe("https://vimeo.com/123456/abcdef12");
    });

    it("reads embed and shorts links", () => {
        expect(parseQuestVideo("https://www.youtube.com/embed/KgzLzbd-zT4")?.id).toBe("KgzLzbd-zT4");
        expect(parseQuestVideo("https://youtube.com/shorts/KgzLzbd-zT4")?.id).toBe("KgzLzbd-zT4");
    });

    it("returns null for links it can't play", () => {
        expect(parseQuestVideo("")).toBeNull();
        expect(parseQuestVideo(undefined)).toBeNull();
        expect(parseQuestVideo("not a url")).toBeNull();
        expect(parseQuestVideo("https://example.com/video.mp4")).toBeNull();
        expect(parseQuestVideo("https://www.youtube.com/watch?v=short")).toBeNull();
    });

    it("puts the embed URL in the player page", () => {
        expect(embedHtml("https://player.vimeo.com/video/1")).toContain('src="https://player.vimeo.com/video/1"');
    });
});

describe("<QuestVideo />", () => {
    it("shows the thumbnail first and plays in the same frame when tapped", () => {
        const video = parseQuestVideo("https://www.youtube.com/watch?v=KgzLzbd-zT4");
        const view = render(<QuestVideo video={video} title="Make Your Bed"/>);
        expect(view.queryByTestId("quest-video-player")).toBeNull();
        fireEvent.press(view.getByLabelText("Play video: Make Your Bed"));
        const player = view.getByTestId("quest-video-player");
        expect(player.props.source.html).toContain("youtube.com/embed/KgzLzbd-zT4");
        expect(player.props.allowsInlineMediaPlayback).toBe(true);
        expect(view.queryByLabelText("Play video: Make Your Bed")).toBeNull();
    });

    it("loads a Vimeo thumbnail from oEmbed", async () => {
        global.fetch = jest.fn().mockResolvedValue({ok: true, json: async () => ({thumbnail_url: "https://i.vimeocdn.com/t.jpg"})});
        const video = parseQuestVideo("https://vimeo.com/134892175");
        const view = render(<QuestVideo video={video} title="Be kind"/>);
        await waitFor(() => expect(view.getByTestId("quest-video-thumbnail").props.source).toEqual({uri: "https://i.vimeocdn.com/t.jpg"}));
        expect(global.fetch.mock.calls[0][0]).toContain(encodeURIComponent("https://vimeo.com/134892175"));
    });
});

describe("Quest page video", () => {
    const base = {id: 8, name: "Make Your Bed", explanation: "Small wins.", instructions: "Make it."};

    it("plays supported videos inline instead of in the header", () => {
        const quest = {...base, video: "https://www.youtube.com/watch?v=KgzLzbd-zT4"};
        const view = renderScreen(QuestDetailScreen, {params: {quest}});
        expect(view.getByTestId("quest-video")).toBeTruthy();
        expect(view.queryByLabelText("Play video for Make Your Bed")).toBeNull();
    });

    it("keeps the header link for videos it can't embed", () => {
        const quest = {...base, video: "https://example.com/bed.mp4"};
        const view = renderScreen(QuestDetailScreen, {params: {quest}});
        expect(view.queryByTestId("quest-video")).toBeNull();
        expect(view.getByLabelText("Play video for Make Your Bed")).toBeTruthy();
    });

    it("shows no video when the quest has none", () => {
        const view = renderScreen(QuestDetailScreen, {params: {quest: base}});
        expect(view.queryByTestId("quest-video")).toBeNull();
        expect(view.queryByLabelText("Play video for Make Your Bed")).toBeNull();
    });
});

describe("parseQuestVideo without the URL API", () => {
    // React Native's URL throws on hostname/pathname, so the parser must not rely on it.
    it("still parses every link when URL getters throw", () => {
        const RealURL = global.URL;
        global.URL = class { constructor() { throw new Error("URL is not implemented"); } };
        try {
            expect(parseQuestVideo("https://www.youtube.com/watch?v=KgzLzbd-zT4")?.id).toBe("KgzLzbd-zT4");
            expect(parseQuestVideo("https://youtu.be/1Evwgu369Jw")?.id).toBe("1Evwgu369Jw");
            expect(parseQuestVideo("https://vimeo.com/134892175?ref=em-share")?.id).toBe("134892175");
        } finally {
            global.URL = RealURL;
        }
    });
});

describe("review fixes", () => {
    it("doesn't throw on a malformed % escape in the link", () => {
        expect(() => parseQuestVideo("https://www.youtube.com/watch?v=%E0%A4%A")).not.toThrow();
        expect(parseQuestVideo("https://www.youtube.com/watch?v=%E0%A4%A")).toBeNull();
        expect(parseQuestVideo("https://vimeo.com/134892175?h=%ZZ")).toMatchObject({provider: "vimeo", id: "134892175"});
    });

    it("lets the player load on Android, where every load is reported as the top frame", () => {
        const {Linking} = require("react-native");
        const open = jest.spyOn(Linking, "openURL").mockResolvedValue();
        const video = parseQuestVideo("https://www.youtube.com/watch?v=KgzLzbd-zT4");
        const view = render(<QuestVideo video={video} title="Make Your Bed"/>);
        fireEvent.press(view.getByLabelText("Play video: Make Your Bed"));
        const allow = view.getByTestId("quest-video-player").props.onShouldStartLoadWithRequest;

        expect(allow({url: video.embedUrl, isTopFrame: true})).toBe(true);
        expect(allow({url: "https://player.vimeo.com/video/134892175?autoplay=1", isTopFrame: true})).toBe(true);
        expect(open).not.toHaveBeenCalled();
        // Links that leave the player (e.g. the YouTube logo) still open outside the app.
        expect(allow({url: "https://www.youtube.com/watch?v=KgzLzbd-zT4", isTopFrame: true})).toBe(false);
        expect(open).toHaveBeenCalledWith("https://www.youtube.com/watch?v=KgzLzbd-zT4");
        open.mockRestore();
    });
});
