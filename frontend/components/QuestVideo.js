import React, {useEffect, useState} from "react";
import {Image, Linking, Pressable, View} from "react-native";
import {WebView} from "react-native-webview";
import {Icon, Txt, colors} from "../ui";
import {EMBED_ORIGIN, embedHtml, isPlayerUrl, vimeoThumbnail} from "../utils/questVideo";

/**
 * A quest's video, played inside the app. Shows the thumbnail with a play button first;
 * tapping it swaps in the player in the same 16:9 frame and starts the video.
 * `video` is the result of parseQuestVideo.
 */
const QuestVideo = ({video, title, testID = "quest-video"}) => {
    const [playing, setPlaying] = useState(false);
    const [thumbnail, setThumbnail] = useState(video.thumbnail);

    useEffect(() => {
        setPlaying(false);
        setThumbnail(video.thumbnail);
        if (!video.thumbnail && video.provider === "vimeo") {
            let live = true;
            vimeoThumbnail(video.watchUrl).then((t) => live && t && setThumbnail(t));
            return () => { live = false; };
        }
    }, [video.embedUrl, video.thumbnail, video.provider, video.watchUrl]);

    // Keep the player inside the frame: links inside it (the YouTube logo, "Watch on Vimeo")
    // open in the real app or browser instead of replacing the player.
    const allowLoad = (req) => {
        if (req.isTopFrame === false) return true;
        if (req.url === "about:blank" || req.url.startsWith(EMBED_ORIGIN)) return true;
        // Android doesn't report which frame a load is for, so also let the player's own pages load by host.
        if (isPlayerUrl(req.url)) return true;
        Linking.openURL(req.url).catch(() => {});
        return false;
    };

    return (
        <View style={{marginTop: 6, gap: 6}}>
            <View style={{width: "100%", aspectRatio: 16 / 9, borderRadius: 16, overflow: "hidden",
                backgroundColor: colors.ink}} testID={testID}>
                {playing ? (
                    <WebView
                        testID={`${testID}-player`}
                        source={{html: embedHtml(video.embedUrl), baseUrl: EMBED_ORIGIN}}
                        originWhitelist={["*"]}
                        javaScriptEnabled
                        allowsInlineMediaPlayback
                        allowsFullscreenVideo
                        mediaPlaybackRequiresUserAction={false}
                        onShouldStartLoadWithRequest={allowLoad}
                        setSupportMultipleWindows={false}
                        scrollEnabled={false}
                        style={{flex: 1, backgroundColor: "#000"}}
                    />
                ) : (
                    <Pressable onPress={() => setPlaying(true)} accessibilityRole="button"
                               accessibilityLabel={`Play video: ${title}`} testID={`${testID}-play`}
                               style={({pressed}) => ({flex: 1, opacity: pressed ? 0.85 : 1})}>
                        {thumbnail ? (
                            <Image source={{uri: thumbnail}} resizeMode="cover" testID={`${testID}-thumbnail`} style={{width: "100%", height: "100%"}}
                                   accessibilityIgnoresInvertColors/>
                        ) : null}
                        <View style={{position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
                            alignItems: "center", justifyContent: "center"}}>
                            <View style={{width: 60, height: 60, borderRadius: 30, alignItems: "center",
                                justifyContent: "center", backgroundColor: "rgba(30,36,32,0.72)"}}>
                                <Icon name="play" size={26} color={colors.onInk} weight="fill"
                                      style={{marginLeft: 3}}/>
                            </View>
                        </View>
                    </Pressable>
                )}
            </View>
            <Pressable onPress={() => Linking.openURL(video.watchUrl)} hitSlop={8} accessibilityRole="link"
                       accessibilityLabel={`Open video in ${video.label}`}
                       style={{alignSelf: "flex-start"}} testID={`${testID}-open`}>
                <Txt variant="small" color={colors.muted} style={{fontStyle: "italic"}}>
                    {"Video not playing? "}
                    <Txt variant="small" color={colors.ink2}
                         style={{fontStyle: "italic", textDecorationLine: "underline"}}>{`Open in ${video.label}`}</Txt>
                </Txt>
            </Pressable>
        </View>
    );
};

export default QuestVideo;
