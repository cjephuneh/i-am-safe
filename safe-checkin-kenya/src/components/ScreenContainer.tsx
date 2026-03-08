import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  /** If true, only top inset (e.g. for tab screens that handle bottom). Default false = all edges. */
  topOnly?: boolean;
}

/**
 * Standard wrapper for all screens. Applies safe area insets so content
 * doesn't overlap status bar, notch, or home indicator on iOS and Android.
 */
export default function ScreenContainer({ children, style, topOnly = false }: ScreenContainerProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          paddingBottom: topOnly ? 0 : insets.bottom,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
