import React, {useEffect, useState} from "react";
import {Image, StyleSheet, View} from "react-native";
import {SvgXml} from "react-native-svg";

// Flat category illustrations, the same artwork as the art/* components in Figma.
const ART = {
    gratitude: '<rect width="400" height="240" fill="#E8C792"/><circle cx="268" cy="104" r="56" fill="#F5E2B8"/><path d="M0 172 C70 140 130 150 200 166 S330 150 400 158 V240 H0Z" fill="#CF9A62"/><path d="M0 204 C90 182 170 196 250 206 S350 196 400 200 V240 H0Z" fill="#A9733F"/>',
    mindfulness: '<rect width="400" height="240" fill="#CBD6DF"/><circle cx="200" cy="92" r="44" fill="#EDF1F3"/><path d="M0 140 C80 118 150 126 210 136 S330 122 400 132 V152 H0Z" fill="#9FB2C2"/><rect y="150" width="400" height="90" fill="#B4C4D1"/><path d="M168 174 H232 M146 194 H254 M178 214 H222" stroke="#EDF1F3" stroke-width="4" stroke-linecap="round"/>',
    sleep: '<rect width="400" height="240" fill="#5D5487"/><circle cx="262" cy="96" r="42" fill="#E7E3F0"/><circle cx="284" cy="80" r="38" fill="#5D5487"/><g fill="#E7E3F0"><circle cx="96" cy="58" r="2.5"/><circle cx="150" cy="104" r="2"/><circle cx="330" cy="140" r="2"/><circle cx="60" cy="130" r="2"/><circle cx="196" cy="44" r="2"/><circle cx="356" cy="52" r="2.5"/></g><path d="M0 184 C80 160 160 172 240 186 S350 174 400 180 V240 H0Z" fill="#4A4271"/><path d="M0 212 C100 196 200 206 300 214 S380 208 400 210 V240 H0Z" fill="#3B3460"/>',
    movement: '<rect width="400" height="240" fill="#CDDABF"/><circle cx="96" cy="78" r="30" fill="#EEF2E6"/><path d="M0 150 C90 120 170 136 260 146 S360 130 400 136 V240 H0Z" fill="#AEC297"/><path d="M190 250 C210 214 150 200 214 180 S300 160 284 144" fill="none" stroke="#F1F4EA" stroke-width="18" stroke-linecap="round"/><path d="M0 204 C80 190 140 198 176 208 V240 H0Z" fill="#8FA77A"/>',
    kindness: '<rect width="400" height="240" fill="#ECC9BB"/><circle cx="172" cy="112" r="56" fill="#F7E4DB"/><circle cx="234" cy="112" r="56" fill="#DDA48E" fill-opacity=".85"/><path d="M0 196 C100 178 300 178 400 196 V240 H0Z" fill="#C7826A"/>',
    relationships: '<rect width="400" height="240" fill="#EECDD3"/><path d="M118 200 V132 a40 40 0 0 1 80 0 V200Z" fill="#F8E7EA"/><path d="M202 200 V112 a46 46 0 0 1 92 0 V200Z" fill="#D9A3AF"/><rect y="196" width="400" height="44" fill="#BF8090"/>',
    optimism: '<rect width="400" height="240" fill="#F2DFA6"/><g stroke="#FAEFCF" stroke-width="5" stroke-linecap="round"><path d="M200 76 V44 M138 98 L116 76 M262 98 L284 76 M106 146 H76 M294 146 H324"/></g><circle cx="200" cy="164" r="58" fill="#FAF0D0"/><rect y="164" width="400" height="76" fill="#DDB862"/>',
    productivity: '<rect width="400" height="240" fill="#D6E0CA"/><circle cx="140" cy="76" r="24" fill="#EEF2E6"/><path d="M60 240 V196 H132 V170 H204 V144 H276 V240Z" fill="#AEC297"/><path d="M60 196 H132 M132 170 H204 M204 144 H276" stroke="#C3D2B1" stroke-width="3"/><rect y="214" width="400" height="26" fill="#8FA77A"/><path d="M240 144 V112" stroke="#5E7D47" stroke-width="5" stroke-linecap="round"/><path d="M240 124 C222 123 212 111 213 98 C229 99 240 109 240 124Z" fill="#7E9A63"/><path d="M240 116 C257 113 267 100 265 87 C249 89 239 101 240 116Z" fill="#9AB381"/>',
    focus: '<rect width="400" height="240" fill="#DED9CE"/><circle cx="200" cy="112" r="22" fill="#F3F0EA"/><rect y="150" width="400" height="90" fill="#CFC8BA"/><path d="M0 150 H400" stroke="#BDB5A5" stroke-width="2"/><path d="M188 150 L120 240 H280 L212 150Z" fill="#DED9CE" fill-opacity=".7"/>',
};

const HERO = '<svg viewBox="0 0 390 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="390" height="500" fill="#E8C792"/><circle cx="214" cy="236" r="92" fill="#F5E2B8"/><path d="M0 330 C80 290 150 300 220 318 S340 296 390 304 V500 H0Z" fill="#D6A56C"/><path d="M0 380 C90 350 180 368 260 380 S350 366 390 370 V500 H0Z" fill="#BD8550"/><path d="M0 430 C110 410 220 424 300 434 S370 428 390 430 V500 H0Z" fill="#9C663A"/><path d="M234 500 C250 466 196 452 244 428 S310 404 296 384" fill="none" stroke="#E8C792" stroke-width="10" stroke-linecap="round" stroke-opacity=".7"/></svg>';

const xmlFor = (name) =>
    name === "hero"
        ? HERO
        : `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${ART[name] || ART.focus}</svg>`;

/**
 * Category artwork that fills its box, cropping like CSS `cover`.
 * With `uri` (a photo someone attached to their own quest) the photo covers the art;
 * the art shows while it loads and stays if the photo can't be loaded.
 */
const Illustration = ({name = "focus", uri, width = "100%", height = 120, radius = 0, style}) => {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [uri]);
    return (
        <View style={[{width, height, borderRadius: radius, overflow: "hidden"}, style]}>
            <SvgXml xml={xmlFor(name)} width="100%" height="100%"/>
            {uri && !failed ? (
                <Image testID="quest-photo" source={{uri}} resizeMode="cover" style={StyleSheet.absoluteFill}
                       onError={() => setFailed(true)} accessibilityIgnoresInvertColors/>
            ) : null}
        </View>
    );
};

export default Illustration;
