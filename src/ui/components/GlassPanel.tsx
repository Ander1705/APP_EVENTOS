import { View, type ViewProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, radius } from '../theme/tokens';

export function GlassPanel({
  tone = 'default',
  style,
  ...props
}: ViewProps & { tone?: 'default' | 'now' | 'danger' }) {
  const { colors } = useTheme();
  const palette =
    tone === 'now'
      ? [colors.nowFill, colors.nowBorder]
      : tone === 'danger'
        ? [colors.dangerFill, colors.dangerBorder]
        : [colors.glassFill, colors.glassBorder];
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: palette[0],
          borderWidth: dimensions.border,
          borderColor: palette[1],
          borderTopColor: colors.glassHighlight,
          borderRadius: radius.lg,
          overflow: 'hidden',
        },
        style,
      ]}
    />
  );
}
