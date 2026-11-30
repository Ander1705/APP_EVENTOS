import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button } from '../ui/components/Button';
import { FaroText } from '../ui/components/FaroText';
import { Screen } from '../ui/components/Screen';
import { space } from '../ui/theme/tokens';

export default function HomeScreen() {
  return (
    <Screen>
      <View style={styles.content}>
        <FaroText variant="largeTitle" accessibilityRole="header">
          Faro
        </FaroText>
        <FaroText variant="body" tone="secondary">
          Fase 1: sistema de diseño.
        </FaroText>
        <Button
          variant="secondary"
          label="Ver componentes"
          onPress={() => router.push('/catalogo')}
        />
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    padding: space.xl,
    gap: space.md,
  },
});
