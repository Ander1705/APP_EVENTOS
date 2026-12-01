import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, space } from '../theme/tokens';
import { FaroText } from './FaroText';
import { GlassPanel } from './GlassPanel';
import type { ReactNode } from 'react';

export function SwitchRow({
  title,
  description,
  value,
  onValueChange,
  trailing,
  bare = false,
}: {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  trailing?: ReactNode;
  bare?: boolean;
}) {
  const { colors } = useTheme();
  const row = (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={title}
      onPress={() => onValueChange(!value)}
      style={styles.row}>
      <View style={styles.copy}>
        <FaroText variant="headline">{title}</FaroText>
        <FaroText variant="footnote" tone="secondary">
          {description}
        </FaroText>
      </View>
      {trailing}
      <Switch
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.glassFillStrong, true: colors.accent }}
        thumbColor={colors.onAccent}
      />
    </Pressable>
  );
  return bare ? row : <GlassPanel style={styles.panel}>{row}</GlassPanel>;
}

const styles = StyleSheet.create({
  panel: { minHeight: dimensions.switchRowMinHeight },
  row: {
    minHeight: dimensions.switchRowMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  copy: { flex: 1, gap: space.xxs },
});
