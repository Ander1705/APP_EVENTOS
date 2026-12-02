import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import type { TabTriggerSlotProps } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dimensions, radius, space, touch } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { FaroText } from './FaroText';
import { GlassBlur } from './GlassBlur';
import { Icon, type IconName } from './Icon';
import { useOpenModals } from '../modalState';

// Carcasa de vidrio de la barra; va dentro de <TabList asChild> en el layout de (tabs).
export function TabBarShell({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  // Se oculta sin desmontarse: las pestañas deben seguir registradas en el TabList.
  const hidden = useOpenModals((state) => state.count > 0);
  return (
    <GlassBlur
      borderRadius={radius.lg}
      style={StyleSheet.flatten([
        styles.bar,
        { marginBottom: insets.bottom + space.sm },
        hidden ? styles.hidden : null,
      ])}>
      {children}
    </GlassBlur>
  );
}

// Botón de una pestaña; TabTrigger asChild le pasa isFocused y onPress.
export function TabButton({
  icon,
  label,
  isFocused,
  href: _href,
  ...props
}: Omit<TabTriggerSlotProps, 'ref'> & { icon: IconName; label: string }) {
  const { colors } = useTheme();
  const color = isFocused ? colors.accentText : colors.textTertiary;
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      style={styles.item}>
      <Icon name={icon} color={color} />
      <FaroText variant="footnote" style={{ color }}>
        {label}
      </FaroText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
  bar: {
    position: 'absolute',
    bottom: 0,
    left: space.sm,
    right: space.sm,
    height: dimensions.tabBarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xxs,
  },
  item: {
    minHeight: touch.minTarget,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xxs,
  },
});
