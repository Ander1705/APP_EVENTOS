import { Text, type TextProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { type, type TextVariant } from '../theme/tokens';

type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'onAccent';
const toneColor: Record<Tone, keyof ReturnType<typeof useTheme>['colors']> = {
  primary: 'textPrimary',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  accent: 'accentText',
  danger: 'danger',
  onAccent: 'onAccent',
};
export type FaroTextProps = TextProps & { variant: TextVariant; tone?: Tone };
export function FaroText({
  variant,
  tone = 'primary',
  style,
  maxFontSizeMultiplier,
  ...props
}: FaroTextProps) {
  const theme = useTheme();
  const mono = variant === 'mono' || variant === 'monoSmall';
  return (
    <Text
      {...props}
      maxFontSizeMultiplier={
        maxFontSizeMultiplier ??
        (variant === 'ledDisplay' || variant === 'ledTitle' ? 1.2 : undefined)
      }
      style={[
        type[variant],
        {
          color: theme.colors[toneColor[tone]],
          ...(mono ? { fontVariant: ['tabular-nums'] } : {}),
        },
        style,
      ]}
    />
  );
}
