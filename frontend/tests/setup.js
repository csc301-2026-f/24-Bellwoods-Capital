import { cleanup } from '@testing-library/react-native';

// Leave requestAnimationFrame/cancelAnimationFrame as React Native's Jest
// setup defines them (a setTimeout/clearTimeout pair). If they are faked
// too, Animated can schedule a frame with setTimeout and cancel it with the
// fake cancelAnimationFrame, which throws and crashes the Jest worker.
jest.useFakeTimers({ doNotFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

afterEach(cleanup);

// react-native-webview is a native view; in tests it renders as a plain View that keeps its props.
jest.mock('react-native-webview', () => {
  const { View } = require('react-native');
  const WebView = (props) => require('react').createElement(View, props);
  return { __esModule: true, WebView, default: WebView };
});
