import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { dimensions, radius } from '../theme/tokens';
import { FaroText } from './FaroText';

export function PriorityChip({
  priority,
  showLabel = true,
}: {
  priority: 'alta' | 'media' | 'baja';
  showLabel?: boolean;
}) {
  const theme = useTheme();
  const color = theme.priority[priority];
  const count = priority === 'alta' ? 3 : priority === 'media' ? 2 : 1;
  return (
    <View
      accessible
      accessibilityLabel={`Prioridad ${priority}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: dimensions.priorityGap,
        borderRadius: radius.pill,
        paddingVertical: showLabel ? dimensions.priorityChipVertical : 0,
        paddingHorizontal: showLabel ? dimensions.priorityChipHorizontal : 0,
        position: 'relative',
      }}>
      {showLabel ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: radius.pill,
              borderWidth: dimensions.border,
              borderColor: color,
              opacity: dimensions.priorityBorderOpacity,
            },
          ]}
        />
      ) : null}
      <View style={{ flexDirection: 'row', gap: dimensions.priorityDotGap }}>
        {[0, 1, 2].map((dot) => (
          <View
            key={dot}
            style={{
              width: dimensions.priorityDotSize,
              height: dimensions.priorityDotSize,
              borderRadius: radius.pill,
              backgroundColor: color,
              opacity: dot < count ? 1 : dimensions.priorityDimOpacity,
            }}
          />
        ))}
      </View>
      {showLabel ? (
        <FaroText variant="label" style={{ color }}>
          {priority.charAt(0).toUpperCase() + priority.slice(1)}
        </FaroText>
      ) : null}
    </View>
  );
}
