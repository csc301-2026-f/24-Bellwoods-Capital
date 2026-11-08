import React from "react";
import Svg, {Circle, Path, Rect} from "react-native-svg";
import {colors} from "../theme/tokens";

export default function ThumbsUpIcon({size = 96}) {
    return (
        <Svg
            testID="thumbs-up-icon"
            width={size}
            height={size}
            viewBox="0 0 100 100"
            accessible={false}
        >
            <Path
                d="M36 44 L48 25 C50 21 50 16 50 11 C50 7 54 5 58 8 C66 14 66 24 62 36 H80 C87 36 91 42 89 49 L80 80 C79 85 75 88 70 88 H48 C43 88 40 85 36 83 Z"
                fill={colors.goldTint}
                stroke={colors.gold}
                strokeWidth={3}
                strokeLinejoin="round"
            />
            <Path
                d="M72 50 H87 M70 63 H83 M67 76 H80"
                fill="none"
                stroke={colors.gold}
                strokeWidth={3}
                strokeLinecap="round"
            />
            <Rect
                x={15}
                y={43}
                width={22}
                height={46}
                rx={5}
                fill={colors.accent}
                stroke={colors.ink}
                strokeWidth={3}
            />
            <Circle cx={26} cy={78} r={3} fill={colors.canvas} />
        </Svg>
    );
}
