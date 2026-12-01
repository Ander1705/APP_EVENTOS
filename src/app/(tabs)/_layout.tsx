import type { Href } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { TabBarShell, TabButton } from '../../ui/components/TabBar';

// Tabs solo encuentra las pestañas si son hijos directos de TabList (o del hijo de TabList asChild).
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot />
      <TabList asChild>
        <TabBarShell>
          {/* Los tipos generados llaman "/index" a la raíz dentro de (tabs); en ejecución es "/". */}
          <TabTrigger name="hoy" href={'/' as Href} asChild>
            <TabButton icon="today" label="Hoy" />
          </TabTrigger>
          <TabTrigger name="semana" href="/semana" asChild>
            <TabButton icon="view_week" label="Semana" />
          </TabTrigger>
          <TabTrigger name="mes" href="/mes" asChild>
            <TabButton icon="calendar_month" label="Mes" />
          </TabTrigger>
          <TabTrigger name="historial" href="/historial" asChild>
            <TabButton icon="history" label="Historial" />
          </TabTrigger>
        </TabBarShell>
      </TabList>
    </Tabs>
  );
}
