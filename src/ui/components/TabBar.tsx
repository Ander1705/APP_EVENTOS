import { Pressable, StyleSheet } from 'react-native';
import { usePathname, type Href } from 'expo-router';
import { TabList, TabTrigger } from 'expo-router/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dimensions, radius, space, touch } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { FaroText } from './FaroText';
import { GlassBlur } from './GlassBlur';
import { Icon } from './Icon';

const tabs = [
  { name: 'hoy', href: '/', label: 'Hoy', icon: 'today' },
  { name: 'semana', href: '/semana', label: 'Semana', icon: 'view_week' },
  { name: 'mes', href: '/mes', label: 'Mes', icon: 'calendar_month' },
  { name: 'historial', href: '/historial', label: 'Historial', icon: 'history' },
] as const;

export function TabBar() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <TabList asChild>
      <GlassBlur
        borderRadius={radius.lg}
        // TabList asChild solo acepta un objeto de estilos, no un arreglo.
        style={StyleSheet.flatten([styles.bar, { marginBottom: insets.bottom + space.sm }])}>
        {tabs.map((tab) => {
          const selected = tab.href === '/' ? pathname === '/' : pathname === tab.href;
          return (
            // Los tipos generados llaman "/index" a la ruta raíz dentro de (tabs); en ejecución es "/".
            <TabTrigger key={tab.name} name={tab.name} href={tab.href as Href} asChild>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={styles.item}>
                <Icon name={tab.icon} color={selected ? colors.accentText : colors.textTertiary} />
                <FaroText
                  variant="footnote"
                  style={{ color: selected ? colors.accentText : colors.textTertiary }}>
                  {tab.label}
                </FaroText>
              </Pressable>
            </TabTrigger>
          );
        })}
      </GlassBlur>
    </TabList>
  );
}

const styles = StyleSheet.create({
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
