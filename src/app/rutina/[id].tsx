import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import {
  addTemplateItem,
  deleteTemplate,
  listTemplates,
  removeTemplateItem,
  renameTemplate,
  type Template,
} from '../../data/templates';
import { dateToLocalTime, formatTime12, localDateToDate } from '../../domain/day';
import type { LocalTime } from '../../domain/types';
import { ValidationError } from '../../domain/validation';
import { useTasksStore } from '../../features/tasks/store';
import { Button } from '../../ui/components/Button';
import { Chip } from '../../ui/components/Chip';
import { DateTimeDialog } from '../../ui/components/DateTimeDialog';
import { FaroText } from '../../ui/components/FaroText';
import { GlassPanel } from '../../ui/components/GlassPanel';
import { IconButton } from '../../ui/components/IconButton';
import { Screen } from '../../ui/components/Screen';
import { Snackbar } from '../../ui/components/Snackbar';
import { TextField } from '../../ui/components/TextField';
import { rhythm, space } from '../../ui/theme/tokens';

export default function RoutineEditorScreen() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const reportError = useTasksStore((state) => state.reportError);
  const errorMessage = useTasksStore((state) => state.errorMessage);
  const clearError = useTasksStore((state) => state.clearError);

  // undefined = cargando; null = ya no existe.
  const [template, setTemplate] = useState<Template | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string>();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState<LocalTime | null>(null);
  const [itemError, setItemError] = useState<string>();
  const [picking, setPicking] = useState(false);
  const titleRef = useRef<ComponentRef<typeof TextInput>>(null);

  const load = useCallback(async () => {
    const found = (await listTemplates(db)).find((item) => item.id === id) ?? null;
    setTemplate(found);
    return found;
  }, [db, id]);

  useEffect(() => {
    listTemplates(db)
      .then((all) => {
        const found = all.find((item) => item.id === id) ?? null;
        setTemplate(found);
        setName(found?.name ?? '');
      })
      .catch(reportError);
  }, [db, id, reportError]);

  // Guarda el nombre también si sale con el botón Atrás del sistema sin quitar el foco.
  const pendingName = useRef<string | null>(null);
  useEffect(() => {
    pendingName.current = template && name.trim() !== template.name ? name : null;
  }, [name, template]);
  useEffect(
    () => () => {
      if (pendingName.current?.trim()) void renameTemplate(db, id, pendingName.current);
    },
    [db, id],
  );

  const saveName = async () => {
    if (!template || name.trim() === template.name) return;
    try {
      await renameTemplate(db, template.id, name);
      setNameError(undefined);
      setName(name.trim());
      await load();
    } catch (error) {
      if (error instanceof ValidationError) setNameError(error.message);
      else reportError(error);
    }
  };

  const add = async () => {
    try {
      await addTemplateItem(db, id, title, time);
      setTitle('');
      setTime(null);
      setItemError(undefined);
      await load();
      titleRef.current?.focus();
    } catch (error) {
      if (error instanceof ValidationError) setItemError(error.message);
      else reportError(error);
    }
  };

  const remove = async (itemId: string) => {
    try {
      await removeTemplateItem(db, itemId);
      await load();
    } catch (error) {
      reportError(error);
    }
  };

  const confirmDelete = () => {
    if (!template) return;
    Alert.alert(
      `¿Eliminar “${template.name}”?`,
      'Se borra la rutina. Las tareas que ya creaste con ella no se borran.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            pendingName.current = null;
            deleteTemplate(db, template.id)
              .then(() => router.back())
              .catch(reportError);
          },
        },
      ],
    );
  };

  return (
    <Screen
      scroll
      overlay={
        <>
          {errorMessage ? (
            <Snackbar message={errorMessage} onHide={clearError} visibleKey={errorMessage.length} />
          ) : null}
          {picking ? (
            <DateTimeDialog
              mode="time"
              value={localDateToDate('2000-01-01', time ?? '07:00')}
              onPick={(date) => setTime(dateToLocalTime(date))}
              onClose={() => setPicking(false)}
            />
          ) : null}
        </>
      }>
      <View style={styles.header}>
        <IconButton
          icon="arrow_back"
          accessibilityLabel="Volver"
          onPress={() => {
            void saveName().finally(() => router.back());
          }}
        />
        <FaroText variant="title" accessibilityRole="header">
          Editar rutina
        </FaroText>
      </View>

      {template === null ? (
        <FaroText variant="body" tone="secondary">
          Esta rutina ya no existe.
        </FaroText>
      ) : template ? (
        <View style={styles.content}>
          <TextField
            label="Nombre de la rutina"
            value={name}
            onChangeText={setName}
            onBlur={() => void saveName()}
            error={nameError}
            maxLength={60}
            returnKeyType="done"
          />

          <View style={styles.block}>
            <FaroText variant="callout" tone="secondary">
              {template.items.length === 0 ? 'Tareas' : `Tareas · ${template.items.length}`}
            </FaroText>
            {template.items.length === 0 ? (
              <FaroText variant="footnote" tone="tertiary">
                Agrega abajo las tareas que quieres crear de una vez.
              </FaroText>
            ) : (
              <GlassPanel style={styles.items}>
                {template.items.map((item) => (
                  <View key={item.id} style={styles.item}>
                    <View style={styles.itemText}>
                      <FaroText variant="body">{item.title}</FaroText>
                      <FaroText variant="footnote" tone="secondary">
                        {item.time ? formatTime12(item.time) : 'Sin hora'}
                      </FaroText>
                    </View>
                    <View style={styles.trailing}>
                      <IconButton
                        icon="close"
                        accessibilityLabel={`Quitar ${item.title}`}
                        onPress={() => void remove(item.id)}
                      />
                    </View>
                  </View>
                ))}
              </GlassPanel>
            )}
          </View>

          <View style={styles.block}>
            <TextField
              label="Nueva tarea"
              placeholder="Ej.: Tender la cama"
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (itemError) setItemError(undefined);
              }}
              error={itemError}
              inputRef={titleRef}
              maxLength={120}
              returnKeyType="done"
              submitBehavior="submit"
              onSubmitEditing={() => void add()}
            />
            <View style={styles.row}>
              <Chip
                label={time ? formatTime12(time) : 'Agregar hora'}
                selected={time !== null}
                accessibilityLabel={time ? `Hora ${formatTime12(time)}. Cambiar` : 'Agregar hora'}
                onPress={() => setPicking(true)}
              />
              {time ? <Chip label="Sin hora" onPress={() => setTime(null)} /> : null}
            </View>
            <Button label="Agregar" icon="add" onPress={() => void add()} style={styles.add} />
          </View>

          <Button
            variant="ghost"
            tone="danger"
            label="Eliminar rutina"
            onPress={confirmDelete}
            style={styles.delete}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: rhythm.screenTop,
    marginBottom: rhythm.headerToContent,
  },
  content: { gap: rhythm.section },
  block: { gap: space.sm },
  items: { paddingHorizontal: space.md, paddingVertical: space.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56 },
  itemText: { flex: 1, minWidth: 0 },
  trailing: { flexShrink: 0 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  add: { alignSelf: 'flex-start' },
  delete: { alignSelf: 'flex-start' },
});
