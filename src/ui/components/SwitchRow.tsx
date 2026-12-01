import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, space } from '../theme/tokens';
import { FaroText } from './FaroText';
import { GlassPanel } from './GlassPanel';

export function SwitchRow({
  title,
  description,
  value,
  onValueChange,
}: {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <GlassPanel style={styles.panel}>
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
        <Switch
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: colors.glassFillStrong, true: colors.accent }}
          thumbColor={colors.onAccent}
        />
      </Pressable>
    </GlassPanel>
  );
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
