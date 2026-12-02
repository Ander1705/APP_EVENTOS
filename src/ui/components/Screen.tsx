import {
  createContext,
  useEffect,
  useRef,
  type PropsWithChildren,
  type ReactNode,
  type RefObject,
  type ComponentRef,
} from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, rhythm, space } from '../theme/tokens';
import { useOpenModals } from '../modalState';

export const BlurTargetContext = createContext<RefObject<ComponentRef<typeof View> | null> | null>(
  null,
);
export function Screen({
  children,
  scroll = false,
  overlay,
  modalOpen = false,
}: PropsWithChildren<{ scroll?: boolean; overlay?: ReactNode; modalOpen?: boolean }>) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const target = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!modalOpen) return;
    useOpenModals.setState((state) => ({ count: state.count + 1 }));
    return () => useOpenModals.setState((state) => ({ count: state.count - 1 }));
  }, [modalOpen]);
  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <BlurTargetContext.Provider value={target}>
        <BlurTargetView
          ref={target}
          importantForAccessibility={modalOpen ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={modalOpen}
          style={styles.root}>
          <View
            pointerEvents="none"
            style={[styles.glow, { backgroundImage: colors.bgGlow } as object]}
          />
          <SafeAreaView edges={['top']} style={styles.root}>
            {scroll ? (
              <ScrollView
                // Con el teclado abierto, el primer toque debe llegar al botón y no solo cerrar el teclado.
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentContainerStyle={[
                  styles.scrollContent,
                  {
                    padding: space.md,
                    paddingBottom:
                      dimensions.tabBarHeight + insets.bottom + dimensions.fab + rhythm.fabGap,
                  },
                ]}>
                {children}
              </ScrollView>
            ) : (
              <View style={styles.content}>{children}</View>
            )}
          </SafeAreaView>
        </BlurTargetView>
        {overlay}
      </BlurTargetContext.Provider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </View>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1 },
  glow: { ...StyleSheet.absoluteFill },
  content: { flex: 1 },
  scrollContent: { flexGrow: 1 },
});
