import { useColorScheme, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#000000' : '#FFFFFF' }]}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: isDark ? '#F5F5F5' : '#111111' }]}>
        Faro
      </Text>
      <Text style={[styles.subtitle, { color: isDark ? '#F5F5F5' : '#111111' }]}>
        Proyecto base listo.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 40,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 16,
  },
});
