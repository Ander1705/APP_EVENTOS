import { Tabs, TabSlot } from 'expo-router/ui';
import { TabBar } from '../../ui/components/TabBar';

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot />
      <TabBar />
    </Tabs>
  );
}
