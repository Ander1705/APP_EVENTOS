import { Pressable, StyleSheet, View } from 'react-native';
import { FaroText } from './FaroText';
import { Icon } from './Icon';
import { haptic } from '../haptics';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, space, touch } from '../theme/tokens';

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      hitSlop={space.xs}
      onPress={() => {
        haptic(checked ? 'toggleOff' : 'toggleOn');
        onChange(!checked);
      }}
      style={styles.hit}>
      <View
        style={[
          styles.box,
          {
            borderColor: checked ? colors.success : colors.textTertiary,
            backgroundColor: checked ? colors.success : 'transparent',
          },
        ]}>
        {checked ? <Icon name="check" size={dimensions.statusIcon} color={colors.bg} /> : null}
      </View>
      <FaroText variant="footnote" style={styles.hidden}>
        {label}
      </FaroText>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  hit: {
    width: touch.minTarget,
    height: touch.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
