import { BlurView } from 'expo-blur';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { BlurTargetContext } from './Screen';
import { useContext } from 'react';
import { dimensions } from '../theme/tokens';

export function GlassBlur({
  children,
  style,
  borderRadius,
  material = 'thin',
}: ViewProps & { borderRadius: number; material?: 'thin' | 'thick' }) {
  const { colors, scheme } = useTheme();
  const blurTarget = useContext(BlurTargetContext);
  return (
    <View style={[{ borderRadius, overflow: 'hidden' }, style]}>
      <BlurView
        blurTarget={blurTarget ?? undefined}
        blurMethod="dimezisBlurViewSdk31Plus"
        intensity={dimensions.blurIntensity}
        tint={scheme === 'dark' ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: material === 'thick' ? colors.sheetFill : colors.glassFill,
            borderWidth: dimensions.border,
            borderColor: colors.glassBorder,
            borderRadius,
          },
        ]}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}
