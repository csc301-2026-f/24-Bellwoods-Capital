import React from 'react';
import { SafeAreaView, KeyboardAvoidingView, Platform } from 'react-native';

/*
This wrapper contains:
    SafeAreaView: renders a view that is not covered by navigation bars, tab bars, toolbars, and other ancestor views
    KeyboardAvoidingView: shifts all child views up when a virtual keyboard appears (only necessary for iOS)
*/
const ScreenWrapper = ({ children }) => {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "transparent" }}>
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : ''}
            style={{ flex: 1, backgroundColor: "transparent" }}
            keyboardVerticalOffset={64}
        >
            {children}
        </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ScreenWrapper;
