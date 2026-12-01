import { useCallback, useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useSettingsStore } from '../features/settings/store';
import { useTasksStore } from '../features/tasks/store';
import { TaskAlarms } from '../../modules/task-alarms';
import { openFullScreenIntentSettings } from '../services/notifications';
import {
  openExactAlarmSettings,
  scheduleTestAlarm,
  scheduleTestReminder,
} from '../services/alarmHealth';
import { formatTime12 } from '../domain/day';
import { Screen } from '../ui/components/Screen';
import { FaroText } from '../ui/components/FaroText';
import { IconButton } from '../ui/components/IconButton';
import { LedDisplay } from '../ui/components/LedDisplay';
import { GlassPanel } from '../ui/components/GlassPanel';
import { Button } from '../ui/components/Button';
import { Icon } from '../ui/components/Icon';
import { useTheme } from '../ui/theme/ThemeProvider';
import { space } from '../ui/theme/tokens';

export default function EnsureAlarmsScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const {
    health,
    healthInput,
    refreshHealth,
    updatePreferences,
    preferences,
    askNotificationPermission,
  } = useSettingsStore();
  const showNotice = useTasksStore((state) => state.showNotice);
  useFocusEffect(
    useCallback(() => {
      void refreshHealth();
    }, [refreshHealth]),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refreshHealth();
    });
    return () => sub.remove();
  }, [refreshHealth]);
  const test = async (schedule: () => Promise<number>) => {
    const at = await schedule();
    showNotice(
      `Listo. Llega a las ${formatTime12(`${String(new Date(at).getHours()).padStart(2, '0')}:${String(new Date(at).getMinutes()).padStart(2, '0')}`)}. Puedes bloquear el celular.`,
    );
  };
  const values: Record<
    string,
    { title: string; ok: string; issue: string; action?: string; run?: () => void }
  > = {
    notificaciones: {
      title: 'Notificaciones',
      ok: 'Activadas',
      issue: 'Sin esto, Faro no puede avisarte.',
      action: 'Activar',
      run: () => void askNotificationPermission(),
    },
    exactas: {
      title: 'Alarmas exactas',
      ok: 'Permitidas',
      issue: 'Sin esto, los avisos pueden llegar con minutos de retraso.',
      action: 'Permitir',
      run: () => void openExactAlarmSettings(),
    },
    pantalla: {
      title: 'Pantalla completa',
      ok: 'Permitida',
      issue: 'Sin esto, la alarma no aparece encima del bloqueo.',
      action: 'Permitir',
      run: openFullScreenIntentSettings,
    },
    bateria: {
      title: 'Batería sin restricciones',
      ok: 'Sin restricciones',
      issue: 'Android puede pausar a Faro para ahorrar batería y retrasar los avisos.',
      action: 'Quitar restricción',
      run: TaskAlarms.requestIgnoreBatteryOptimizations,
    },
    volumen: {
      title: 'Volumen de alarma',
      ok: `${healthInput?.alarmVolume.current} de ${healthInput?.alarmVolume.max}`,
      issue: `Está en ${healthInput?.alarmVolume.current} de ${healthInput?.alarmVolume.max}. La alarma puede no oírse.`,
      action: 'Subir volumen',
      run: () => {
        TaskAlarms.raiseAlarmVolume();
        void refreshHealth();
      },
    },
    autostart: {
      title: 'Inicio automático',
      ok: 'Marcado como activado',
      issue:
        'Necesario para que las alarmas vuelvan después de reiniciar. Xiaomi no deja que Faro lo compruebe.',
      action: 'Abrir ajuste',
      run: TaskAlarms.openAutostartSettings,
    },
    recientes: {
      title: 'Bloquear Faro en recientes',
      ok: 'Marcado como hecho',
      issue: 'Abre las apps recientes, mantén presionada Faro y toca el candado.',
      action: 'Ya lo hice',
      run: () =>
        void updatePreferences(db, {
          manualChecks: { ...preferences.manualChecks, lockRecents: true },
        }),
    },
  };
  return (
    <Screen scroll>
      <View style={styles.header}>
        <IconButton icon="arrow_back" accessibilityLabel="Volver" onPress={() => router.back()} />
        <FaroText variant="title" accessibilityRole="header">
          Asegura tus alarmas
        </FaroText>
      </View>
      <LedDisplay
        accessibilityLabel={`${health?.label ?? 'Revisando'}. Revisado ahora mismo en tu celular.`}
        time={health?.pending === 0 ? 'LISTO' : String(health?.pending ?? 0).padStart(2, '0')}
        title={health?.label ?? 'Revisando'}
        meta="Revisado ahora mismo en tu celular"
      />
      {(['android', 'xiaomi'] as const).map((group) => {
        const items = health?.items.filter((item) => item.group === group) ?? [];
        if (!items.length) return null;
        return (
          <View key={group} style={styles.section}>
            <FaroText variant="callout" tone="secondary">
              {group === 'android' ? 'Android' : 'En tu Xiaomi'}
            </FaroText>
            {items.map((item) => {
              const info = values[item.id]!;
              const okText = item.id === 'volumen' ? info.ok : info.ok;
              const pendingXiaomi = item.group === 'xiaomi';
              return (
                <GlassPanel key={item.id} style={styles.item}>
                  <View
                    style={[
                      styles.status,
                      {
                        backgroundColor: item.ok
                          ? colors.successFill
                          : pendingXiaomi
                            ? colors.warningFill
                            : colors.dangerFill,
                      },
                    ]}>
                    <Icon
                      name={item.ok ? 'check' : pendingXiaomi ? 'help' : 'error'}
                      color={
                        item.ok ? colors.success : pendingXiaomi ? colors.warning : colors.danger
                      }
                    />
                  </View>
                  <View style={styles.itemContent}>
                    <FaroText variant="headline">{info.title}</FaroText>
                    <FaroText variant="footnote" tone="secondary">
                      {item.ok ? okText : info.issue}
                    </FaroText>
                    <View style={styles.actions}>
                      {!item.ok && info.action ? (
                        <Button variant="ghost" label={info.action} onPress={info.run} />
                      ) : null}
                      {item.id === 'autostart' && !item.ok ? (
                        <Button
                          variant="ghost"
                          label="Ya lo activé"
                          onPress={() =>
                            void updatePreferences(db, {
                              manualChecks: { ...preferences.manualChecks, autostart: true },
                            })
                          }
                        />
                      ) : null}
                    </View>
                  </View>
                </GlassPanel>
              );
            })}
          </View>
        );
      })}
      <View style={styles.section}>
        <FaroText variant="callout" tone="secondary">
          Prueba
        </FaroText>
        <GlassPanel style={styles.item}>
          <View style={{ flex: 1, gap: space.sm }}>
            <Button
              variant="secondary"
              label="Probar un aviso en 1 minuto"
              onPress={() => void test(scheduleTestReminder)}
            />
            <Button
              variant="secondary"
              label="Probar la alarma en 1 minuto"
              onPress={() => void test(scheduleTestAlarm)}
            />
          </View>
        </GlassPanel>
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.lg },
  section: { gap: space.sm, marginTop: space.lg },
  item: { padding: space.md, flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  itemContent: { flex: 1, minWidth: 0, gap: space.xxs },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.xs,
  },
  status: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
