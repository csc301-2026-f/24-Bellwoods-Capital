/**
 * Turns a quest's video link into something the in-app player can show.
 * Supports YouTube (watch, youtu.be, embed, shorts) and Vimeo links. Anything else returns null,
 * and the quest page falls back to opening the link outside the app.
 */

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

const parseUrl = (url) => {
    try {
        return new URL(String(url).trim());
    } catch {
        return null;
    }
};

const youtubeId = (u) => {
    const host = u.hostname.replace(/^(www\.|m\.)/, "");
    let id = null;
    if (host === "youtu.be") {
        id = u.pathname.split("/")[1];
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
        const parts = u.pathname.split("/").filter(Boolean);
        if (parts[0] === "watch") id = u.searchParams.get("v");
        else if (["embed", "shorts", "live", "v"].includes(parts[0])) id = parts[1];
    }
    return id && YOUTUBE_ID.test(id) ? id : null;
};

const vimeoInfo = (u) => {
    const host = u.hostname.replace(/^www\./, "");
    const parts = u.pathname.split("/").filter(Boolean);
    if (host === "vimeo.com" && /^\d+$/.test(parts[0] || "")) {
        // Unlisted videos have a privacy hash after the id: vimeo.com/123/abc123
        return {id: parts[0], hash: /^[a-f0-9]+$/i.test(parts[1] || "") ? parts[1] : u.searchParams.get("h")};
    }
    if (host === "player.vimeo.com" && parts[0] === "video" && /^\d+$/.test(parts[1] || "")) {
        return {id: parts[1], hash: u.searchParams.get("h")};
    }
    return null;
};

/**
 * @returns {{provider: "youtube"|"vimeo", id: string, embedUrl: string, thumbnail: string|null,
 *            watchUrl: string, label: string} | null}
 */
export const parseQuestVideo = (url) => {
    if (!url) return null;
    const u = parseUrl(url);
    if (!u) return null;

    const yt = youtubeId(u);
    if (yt) {
        return {
            provider: "youtube",
            id: yt,
            embedUrl: `https://www.youtube.com/embed/${yt}?autoplay=1&playsinline=1&rel=0&modestbranding=1`,
            thumbnail: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`,
            watchUrl: `https://www.youtube.com/watch?v=${yt}`,
            label: "YouTube",
        };
    }

    const vimeo = vimeoInfo(u);
    if (vimeo) {
        const hash = vimeo.hash ? `&h=${vimeo.hash}` : "";
        return {
            provider: "vimeo",
            id: vimeo.id,
            embedUrl: `https://player.vimeo.com/video/${vimeo.id}?autoplay=1&playsinline=1${hash}`,
            thumbnail: null, // fetched from Vimeo's oEmbed endpoint, see vimeoThumbnail
            watchUrl: `https://vimeo.com/${vimeo.id}${vimeo.hash ? `/${vimeo.hash}` : ""}`,
            label: "Vimeo",
        };
    }
    return null;
};

/** Vimeo has no fixed thumbnail URL, so ask its oEmbed endpoint. Resolves to null if that fails. */
export const vimeoThumbnail = async (watchUrl) => {
    try {
        const res = await fetch(`https://vimeo.com/api/oembed.json?width=640&url=${encodeURIComponent(watchUrl)}`);
        if (!res.ok) return null;
        const data = await res.json();
        return data.thumbnail_url || null;
    } catch {
        return null;
    }
};

/**
 * The page the WebView loads: just the player iframe, filling the frame.
 * Loading it as HTML with a real https baseUrl (see EMBED_ORIGIN) gives YouTube a referrer;
 * opening the embed URL directly can fail with "Error 153".
 */
export const EMBED_ORIGIN = "https://localhost";

export const embedHtml = (embedUrl) => `<!DOCTYPE html>
<html><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}
iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}</style></head>
<body><iframe src="${embedUrl}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></body></html>`;
