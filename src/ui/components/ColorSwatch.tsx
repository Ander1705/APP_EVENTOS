import { Pressable, StyleSheet, View } from 'react-native';
import type { CategoryColorKey } from '../../domain/types';
import { useTheme } from '../theme/ThemeProvider';
import { touch } from '../theme/tokens';
import { Icon } from './Icon';

const labels: Record<CategoryColorKey, string> = {
  trabajo: 'Azul',
  estudio: 'Amarillo',
  personal: 'Rosado',
  tramites: 'Verde',
  cian: 'Cian',
  lima: 'Lima',
  naranja: 'Naranja',
  gris: 'Gris',
};
export function ColorSwatch({
  colorKey,
  selected,
  onPress,
}: {
  colorKey: CategoryColorKey;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, category } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={labels[colorKey]}
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      style={styles.hit}>
      <View
        style={[
          styles.circle,
          {
            backgroundColor: category[colorKey],
            borderColor: selected ? colors.textPrimary : 'transparent',
            borderWidth: selected ? 2 : 0,
          },
        ]}>
        {selected ? <Icon name="check" size={16} color={colors.bg} /> : null}
      </View>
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
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
