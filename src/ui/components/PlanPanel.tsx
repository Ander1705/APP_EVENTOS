import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, radius, space } from '../theme/tokens';
import { FaroText } from './FaroText';

export function PlanPanel({
  items,
}: {
  items: { day: string; time: string; label: string | null; kind: string }[];
}) {
  const { led } = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: led.panel, borderColor: led.panelBorder }]}>
      <FaroText variant="footnote" style={{ color: led.textSecondary }}>
        Así te voy a avisar
      </FaroText>
      {items.length ? (
        items.map((item, index) => (
          <View key={`${item.day}-${item.time}-${index}`} style={styles.row}>
            <FaroText variant="footnote" style={[styles.day, { color: led.textSecondary }]}>
              {item.day}
              {item.label ? ` · ${item.label}` : ''}
            </FaroText>
            <FaroText variant="mono" style={{ color: item.kind === 'alarma' ? led.on : led.text }}>
              {item.time}
            </FaroText>
          </View>
        ))
      ) : (
        <FaroText variant="footnote" style={{ color: led.textSecondary }}>
          No hay avisos por delante.
        </FaroText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: dimensions.border,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  day: { flex: 1 },
});
