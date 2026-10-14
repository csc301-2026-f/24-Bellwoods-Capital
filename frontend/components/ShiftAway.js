// Source: https://goshacmd.com/react-native-animated-appearance-disappearance/

import {Animated, Easing} from "react-native";
import React from 'react'

class ShiftAway extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      visible: props.visible,
      duration: props.duration,
      shift: props.shift,
    };
  }

  UNSAFE_componentWillMount() {
    this._visibility = new Animated.Value(this.props.visible ? 1 : 0);
  }

  UNSAFE_componentWillReceiveProps(nextProps) {
    if (nextProps.visible) {
      this.setState({ visible: true });
    }
    Animated.timing(this._visibility, {
      toValue: nextProps.visible ? 1 : 0,
      duration: nextProps.duration,
      useNativeDriver: true,
      easing: Easing.out(Easing.linear)
    }).start(() => {
      this.setState({ visible: nextProps.visible });
    });
  }

  render() {
    const { visible, shift, style, children, ...rest } = this.props;

    const containerStyle = {
      // opacity: this._visibility.interpolate({
      //   inputRange: [0, 1],
      //   outputRange: [0, 1],
      // }),

      transform: [
        {
          translateY: this._visibility.interpolate({
            inputRange: [0, 1],
            outputRange: [shift, 0],
          }),
        },
      ],
    };

    const combinedStyle = [containerStyle, style];
    return (
      <Animated.View style={this.state.visible ? combinedStyle : containerStyle} {...rest}>
        {children}
      </Animated.View>
    );
  }
}

export default ShiftAway;