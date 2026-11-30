import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FaroText } from './FaroText';
import { GlassBlur } from './GlassBlur';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space, touch } from '../theme/tokens';

export function OverflowMenu({
  visible,
  items,
  onClose,
}: {
  visible: boolean;
  items: { label: string; onPress: () => void; destructive?: boolean }[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);
  if (!visible) return null;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar menú"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <GlassBlur
        borderRadius={radius.lg}
        style={[styles.panel, { top: insets.top + touch.minTarget + space.xs, right: space.md }]}>
        {items.map((item) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              item.onPress();
            }}
            style={styles.item}>
            <FaroText
              variant="body"
              style={{ color: item.destructive ? colors.danger : colors.textPrimary }}>
              {item.label}
            </FaroText>
          </Pressable>
        ))}
      </GlassBlur>
    </View>
  );
}
const styles = StyleSheet.create({
  panel: { position: 'absolute', width: 220, paddingVertical: space.xs },
  item: { height: touch.minTarget, justifyContent: 'center', paddingHorizontal: space.md },
});
