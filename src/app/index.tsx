import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../ui/components/Button';
import { FaroText } from '../ui/components/FaroText';
import { Screen } from '../ui/components/Screen';
import { space } from '../ui/theme/tokens';
import { listCategories } from '../data/categories';

export default function HomeScreen() {
  const db = useSQLiteContext();
  const [categoryCount, setCategoryCount] = useState<number | null>(null);
  useEffect(() => {
    void listCategories(db).then((categories) => setCategoryCount(categories.length));
  }, [db]);
  return (
    <Screen>
      <View style={styles.content}>
        <FaroText variant="largeTitle" accessibilityRole="header">
          Faro
        </FaroText>
        <FaroText variant="body" tone="secondary">
          Fase 1: sistema de diseño.
        </FaroText>
        <FaroText variant="footnote" tone="secondary">
          {categoryCount === null
            ? 'Base de datos lista · …'
            : `Base de datos lista · ${categoryCount} categorías`}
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
