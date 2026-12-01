/**
 * Turns a quest's video link into something the in-app player can show.
 * Supports YouTube (watch, youtu.be, embed, shorts) and Vimeo links. Anything else returns null,
 * and the quest page falls back to opening the link outside the app.
 */

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Splits a link into host, path parts and a query lookup. Done by hand because React Native's
 * built-in URL can't read hostname, pathname or searchParams (they throw "not implemented").
 */
const parseUrl = (url) => {
    const m = String(url).trim().match(/^https?:\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i);
    if (!m) return null;
    const query = m[3] || "";
    return {
        host: m[1].toLowerCase().replace(/:\d+$/, ""),
        parts: m[2].split("/").filter(Boolean),
        param: (name) => {
            const q = query.match(new RegExp(`[?&]${name}=([^&]*)`));
            if (!q) return null;
            try {
                return decodeURIComponent(q[1]);
            } catch {
                // A malformed % escape (e.g. "%E0%A4%A") would otherwise crash Quest Details while rendering.
                return null;
            }
        },
    };
};

const youtubeId = (u) => {
    const host = u.host.replace(/^(www\.|m\.)/, "");
    let id = null;
    if (host === "youtu.be") {
        id = u.parts[0];
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
        if (u.parts[0] === "watch") id = u.param("v");
        else if (["embed", "shorts", "live", "v"].includes(u.parts[0])) id = u.parts[1];
    }
    return id && YOUTUBE_ID.test(id) ? id : null;
};

const vimeoInfo = (u) => {
    const host = u.host.replace(/^www\./, "");
    const [a, b, c] = u.parts;
    if (host === "vimeo.com" && /^\d+$/.test(a || "")) {
        // Unlisted videos have a privacy hash after the id: vimeo.com/123/abc123
        return {id: a, hash: /^[a-f0-9]+$/i.test(b || "") ? b : u.param("h")};
    }
    if (host === "player.vimeo.com" && a === "video" && /^\d+$/.test(b || "")) {
        return {id: b, hash: c && /^[a-f0-9]+$/i.test(c) ? c : u.param("h")};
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

/** True for the embedded player's own pages (YouTube/Vimeo embeds), which should load inside the frame. */
export const isPlayerUrl = (url) => /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\//i.test(String(url))
    || /^https:\/\/player\.vimeo\.com\/video\//i.test(String(url));

export const embedHtml = (embedUrl) => `<!DOCTYPE html>
<html><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>html,body{margin:0;padding:0;height:100%;background:#000;overflow:hidden}
iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}</style></head>
<body><iframe src="${embedUrl}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></body></html>`;
