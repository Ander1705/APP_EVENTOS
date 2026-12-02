import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import { dimensions } from '../theme/tokens';
export type IconName =
  | 'check'
  | 'close'
  | 'alarm'
  | 'error'
  | 'add'
  | 'schedule'
  | 'settings'
  | 'expand_more'
  | 'expand_less'
  | 'arrow_back'
  | 'more_vert'
  | 'notifications_off'
  | 'remove'
  | 'help'
  | 'chevron_right'
  | 'chevron_left'
  | 'today'
  | 'view_week'
  | 'calendar_month'
  | 'history'
  | 'search'
  | 'link'
  | 'location_on';
export function Icon({
  name,
  size = dimensions.iconDefault,
  color,
}: {
  name: IconName;
  size?: number;
  color: ColorValue;
}) {
  return <SymbolView name={{ android: name, web: name }} size={size} tintColor={color} />;
}
