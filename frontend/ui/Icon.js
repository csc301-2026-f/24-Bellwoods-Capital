import React from "react";
import {
    ArrowLeft, ArrowRight, ArrowsClockwise, At, Bell, BookmarkSimple, CalendarBlank, Camera, CaretDown,
    CaretLeft, CaretRight, CaretUp, ChatCircle, ChatTeardropText, Check, CheckCircle, Clock, Coin, Compass, Crown,
    DotsThree, EnvelopeSimple, Eye, EyeSlash, Flame, GearSix, GlobeSimple, HandHeart, Heart, Image as ImageIcon,
    Leaf, ListChecks, LockSimple, MagnifyingGlass, Minus, PaperPlaneTilt, Path, Pause, PencilSimple, Play,
    Plus, Robot, ShareNetwork, SignOut, SlidersHorizontal, Smiley, SmileyMeh, SmileySad, SmileyWink, Sparkle,
    Star, Sun, Timer, Trash, Trophy, UserCircle, UserPlus, Users, X, UserMinus, ChartBar, Shield,
    ChatsCircle, Images, GoogleLogo,
} from "phosphor-react-native";
import {colors} from "../theme/tokens";

// Icon names follow Phosphor's kebab-case names, as used in the Figma file.
const ICONS = {
    "arrow-left": ArrowLeft, "arrow-right": ArrowRight, "arrows-clockwise": ArrowsClockwise, at: At,
    bell: Bell, "bookmark-simple": BookmarkSimple, "calendar-blank": CalendarBlank, camera: Camera,
    "caret-down": CaretDown, "caret-left": CaretLeft, "caret-right": CaretRight, "caret-up": CaretUp, "chat-circle": ChatCircle,
    "chat-teardrop-text": ChatTeardropText, check: Check, "check-circle": CheckCircle, clock: Clock, coin: Coin,
    compass: Compass, crown: Crown, "dots-three": DotsThree, "envelope-simple": EnvelopeSimple, eye: Eye,
    "eye-slash": EyeSlash, flame: Flame, "gear-six": GearSix, "globe-simple": GlobeSimple,
    "hand-heart": HandHeart, heart: Heart, image: ImageIcon, leaf: Leaf, "list-checks": ListChecks,
    "lock-simple": LockSimple, "magnifying-glass": MagnifyingGlass, minus: Minus,
    "paper-plane-tilt": PaperPlaneTilt, path: Path, pause: Pause, "pencil-simple": PencilSimple, play: Play,
    plus: Plus, robot: Robot, "share-network": ShareNetwork, "sign-out": SignOut,
    "sliders-horizontal": SlidersHorizontal, smiley: Smiley, "smiley-meh": SmileyMeh, "smiley-sad": SmileySad,
    "smiley-wink": SmileyWink, sparkle: Sparkle, star: Star, sun: Sun, timer: Timer, trash: Trash,
    trophy: Trophy, "user-circle": UserCircle, "user-plus": UserPlus, users: Users, x: X,
    "user-minus": UserMinus, "chart-bar": ChartBar, shield: Shield, "chats-circle": ChatsCircle, images: Images, "google-logo": GoogleLogo,
};

const Icon = ({name, size = 24, color = colors.ink, weight = "regular", style}) => {
    const Component = ICONS[name];
    if (!Component) {
        return null;
    }
    return <Component size={size} color={color} weight={weight} style={style}/>;
};

export default Icon;
