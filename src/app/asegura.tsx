import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useSettingsStore } from '../features/settings/store';
import { useTasksStore } from '../features/tasks/store';
import { TaskAlarms } from '../../modules/task-alarms';
import { openFullScreenIntentSettings } from '../services/notifications';
import {
  currentBrand,
  openExactAlarmSettings,
  scheduleTestAlarm,
  scheduleTestReminder,
} from '../services/alarmHealth';
import type { BrandFamily } from '../domain/health';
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

const BACKGROUND_STEP: Partial<
  Record<BrandFamily, { title: string; issue: string; action: string }>
> = {
  samsung: {
    title: 'Faro nunca en suspensión',
    issue:
      'En Batería > Límites de uso en segundo plano > Apps que nunca se suspenden, agrega Faro.',
    action: 'Abrir batería',
  },
  huawei: {
    title: 'Inicio de apps manual',
    issue:
      'En Inicio de apps, busca Faro, apaga "Gestionar automáticamente" y deja activadas las tres opciones.',
    action: 'Abrir ajuste',
  },
  oppo: {
    title: 'Actividad en segundo plano',
    issue: 'En la información de Faro > Batería, activa "Permitir actividad en segundo plano".',
    action: 'Abrir ajuste',
  },
  vivo: {
    title: 'Consumo alto en segundo plano',
    issue: 'En Batería > Consumo de energía en segundo plano alto, activa Faro.',
    action: 'Abrir ajuste',
  },
};

const RECENTS_HOW: Partial<Record<BrandFamily, string>> = {
  xiaomi: 'Abre las apps recientes, mantén presionada Faro y toca el candado.',
  huawei: 'Abre las apps recientes y desliza Faro hacia abajo para ponerle el candado.',
  oppo: 'Abre las apps recientes, toca el menú de Faro (los tres puntos) y elige Bloquear.',
  vivo: 'Abre las apps recientes, mantén presionada Faro y toca el candado.',
};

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
  const [brand] = useState(currentBrand);
  const background = BACKGROUND_STEP[brand.family];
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
      issue: `Actívalo para Faro: así las alarmas vuelven después de reiniciar. ${brand.label} no deja que Faro lo compruebe.`,
      action: 'Abrir ajuste',
      run: () => TaskAlarms.openBrandSettings('autostart'),
    },
    segundoPlano: {
      title: background?.title ?? 'Segundo plano',
      ok: 'Marcado como hecho',
      issue: background?.issue ?? '',
      action: background?.action,
      run: () => TaskAlarms.openBrandSettings('background'),
    },
    recientes: {
      title: 'Bloquear Faro en recientes',
      ok: 'Marcado como hecho',
      issue: RECENTS_HOW[brand.family] ?? '',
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
      {(['android', 'marca'] as const).map((group) => {
        const items = health?.items.filter((item) => item.group === group) ?? [];
        if (!items.length) return null;
        return (
          <View key={group} style={styles.section}>
            <FaroText variant="callout" tone="secondary">
              {group === 'android' ? 'Android' : `En tu ${brand.label}`}
            </FaroText>
            {items.map((item) => {
              const info = values[item.id]!;
              const okText = item.id === 'volumen' ? info.ok : info.ok;
              const pendingBrand = item.group === 'marca';
              return (
                <GlassPanel key={item.id} style={styles.item}>
                  <View
                    style={[
                      styles.status,
                      {
                        backgroundColor: item.ok
                          ? colors.successFill
                          : pendingBrand
                            ? colors.warningFill
                            : colors.dangerFill,
                      },
                    ]}>
                    <Icon
                      name={item.ok ? 'check' : pendingBrand ? 'help' : 'error'}
                      color={
                        item.ok ? colors.success : pendingBrand ? colors.warning : colors.danger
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
                      {(item.id === 'autostart' || item.id === 'segundoPlano') && !item.ok ? (
                        <Button
                          variant="ghost"
                          label={item.id === 'autostart' ? 'Ya lo activé' : 'Ya lo hice'}
                          onPress={() =>
                            void updatePreferences(db, {
                              manualChecks: {
                                ...preferences.manualChecks,
                                ...(item.id === 'autostart'
                                  ? { autostart: true }
                                  : { background: true }),
                              },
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
          ¿Igual se detienen?
        </FaroText>
        <GlassPanel style={styles.item}>
          <View style={styles.itemContent}>
            <FaroText variant="footnote" tone="secondary">
              Cada marca ahorra batería a su manera. Esta guía explica paso a paso cómo evitarlo en
              {brand.guide ? ` ${brand.label}` : ' cada marca'} (en inglés).
            </FaroText>
            <View style={styles.actions}>
              <Button
                variant="ghost"
                label="Abrir guía"
                accessibilityLabel={`Abrir guía para ${brand.label} en dontkillmyapp.com`}
                onPress={() =>
                  void Linking.openURL(`https://dontkillmyapp.com/${brand.guide}`).catch(() => {})
                }
              />
            </View>
          </View>
        </GlassPanel>
      </View>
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
