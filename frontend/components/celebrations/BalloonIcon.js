import React from 'react';
import Svg, {Ellipse, Path} from 'react-native-svg';

export default function BalloonIcon({size = 72, color = '#C98872'}) {
    return (
        <Svg width={size} height={size * 1.5} viewBox="0 0 100 150" accessible={false}>
            <Path d="M50 91 C27 112 73 123 45 147" fill="none" stroke="#9A958A" strokeWidth={2}/>
            <Path d="M50 80 L43 93 L57 93 Z" fill={color}/>
            <Ellipse cx={50} cy={43} rx={37} ry={41} fill={color}/>
            <Path d="M28 42 C28 27 35 17 44 14" fill="none" stroke="#FFFFFF" strokeOpacity={0.65} strokeWidth={6} strokeLinecap="round"/>
        </Svg>
    );
}
