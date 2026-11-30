import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { category, colors, led, priority, type Scheme } from './tokens';

type ThemeValue = {
  scheme: Scheme;
  colors: (typeof colors)[Scheme];
  priority: (typeof priority)[Scheme];
  category: (typeof category)[Scheme];
  led: typeof led;
};
const darkTheme: ThemeValue = {
  scheme: 'dark',
  colors: colors.dark,
  priority: priority.dark,
  category: category.dark,
  led,
};
const ThemeContext = createContext<ThemeValue>(darkTheme);

export function ThemeProvider({
  mode = 'system',
  children,
}: PropsWithChildren<{ mode?: 'system' | 'light' | 'dark' }>) {
  const systemScheme = useColorScheme();
  const scheme: Scheme = mode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : mode;
  const value = useMemo(
    () => ({
      scheme,
      colors: colors[scheme],
      priority: priority[scheme],
      category: category[scheme],
      led,
    }),
    [scheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
