import { useEffect, useState } from 'react';
import { Alert, Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useSQLiteContext } from 'expo-sqlite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addAttachment, listAttachments, removeAttachment } from '../../data/attachments';
import { linkLabel, mapsUrl, type Attachment } from '../../domain/attachments';
import { ValidationError } from '../../domain/validation';
import { deletePhoto, pickPhoto } from '../../services/photos';
import { BottomSheet } from '../../ui/components/BottomSheet';
import { Button } from '../../ui/components/Button';
import { Chip } from '../../ui/components/Chip';
import { FaroText } from '../../ui/components/FaroText';
import { Icon } from '../../ui/components/Icon';
import { IconButton } from '../../ui/components/IconButton';
import { Snackbar } from '../../ui/components/Snackbar';
import { TextField } from '../../ui/components/TextField';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { colors as palette, dimensions, radius, space, touch } from '../../ui/theme/tokens';
import { useTasksStore } from '../tasks/store';

type Form = 'link' | 'direccion';

const title = (item: Attachment) =>
  item.kind === 'link' ? linkLabel(item.value) : item.kind === 'direccion' ? item.value : 'Foto';
const action = (item: Attachment) =>
  item.kind === 'link' ? 'Abrir link' : item.kind === 'direccion' ? 'Abrir en Maps' : 'Ver foto';

/**
 * Sección "Adjuntos" del detalle de una tarea. Devuelve la sección y su capa (hoja y visor),
 * porque la hoja tiene que ir en el overlay de la pantalla.
 */
export function useAttachments(taskId: string | undefined) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reportError = useTasksStore((state) => state.reportError);
  const [items, setItems] = useState<Attachment[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [viewing, setViewing] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!taskId) return;
    listAttachments(db, taskId).then(setItems).catch(reportError);
  }, [db, taskId, reportError]);

  const reload = async () => {
    if (taskId) setItems(await listAttachments(db, taskId));
  };

  const openForm = (kind: Form) => {
    setText('');
    setError(undefined);
    setForm(kind);
  };

  const save = async () => {
    if (!taskId || !form) return;
    try {
      await addAttachment(db, taskId, form, text);
      setForm(null);
      await reload();
    } catch (failure) {
      if (failure instanceof ValidationError) setError(failure.message);
      else reportError(failure);
    }
  };

  const addPhoto = async () => {
    if (!taskId) return;
    try {
      const uri = await pickPhoto();
      if (!uri) return;
      await addAttachment(db, taskId, 'foto', uri);
      await reload();
    } catch {
      setProblem('No pude guardar la foto. Intenta con otra.');
    }
  };

  const remove = async (item: Attachment) => {
    try {
      const removed = await removeAttachment(db, item.id);
      if (removed?.kind === 'foto') deletePhoto(removed.value);
      await reload();
    } catch (failure) {
      reportError(failure);
    }
  };

  const confirmRemove = (item: Attachment) => {
    if (item.kind !== 'foto') return void remove(item);
    Alert.alert(
      '¿Quitar la foto?',
      'Se borra la copia guardada en Faro. La foto de tu galería no se toca.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Quitar', style: 'destructive', onPress: () => void remove(item) },
      ],
    );
  };

  const open = (item: Attachment) => {
    if (item.kind === 'foto') return setViewing(item.value);
    Linking.openURL(item.kind === 'link' ? item.value : mapsUrl(item.value)).catch(() =>
      setProblem(
        item.kind === 'link'
          ? 'No encontré una app para abrir este link.'
          : 'No pude abrir Maps. Revisa que tengas una app de mapas.',
      ),
    );
  };

  const section = (
    <View style={styles.section}>
      <FaroText variant="callout" tone="secondary">
        {items.length ? `Adjuntos · ${items.length}` : 'Adjuntos'}
      </FaroText>
      {items.map((item) => (
        <View key={item.id} style={styles.row}>
          <Pressable
            accessibilityRole={item.kind === 'foto' ? 'imagebutton' : 'link'}
            accessibilityLabel={`${title(item)}. ${action(item)}`}
            onPress={() => open(item)}
            style={styles.main}>
            {item.kind === 'foto' ? (
              <Image
                source={{ uri: item.value }}
                style={styles.thumb}
                contentFit="cover"
                accessible={false}
              />
            ) : (
              <View
                style={[
                  styles.thumb,
                  styles.iconBox,
                  { backgroundColor: colors.glassFill, borderColor: colors.glassBorder },
                ]}>
                <Icon
                  name={item.kind === 'link' ? 'link' : 'location_on'}
                  color={colors.textSecondary}
                />
              </View>
            )}
            <View style={styles.text}>
              <FaroText variant="body" numberOfLines={2}>
                {title(item)}
              </FaroText>
              <FaroText variant="footnote" tone="accent">
                {action(item)}
              </FaroText>
            </View>
          </Pressable>
          <View style={styles.trailing}>
            <IconButton
              icon="close"
              accessibilityLabel={`Quitar ${title(item)}`}
              onPress={() => confirmRemove(item)}
            />
          </View>
        </View>
      ))}
      <View style={styles.chips}>
        <Chip label="+ Link" onPress={() => openForm('link')} />
        <Chip label="+ Foto" onPress={() => void addPhoto()} />
        <Chip label="+ Dirección" onPress={() => openForm('direccion')} />
      </View>
    </View>
  );

  const overlay = (
    <>
      {problem ? (
        <Snackbar message={problem} onHide={() => setProblem(null)} visibleKey={problem.length} />
      ) : null}
      <BottomSheet
        visible={form !== null}
        onClose={() => setForm(null)}
        title={form === 'link' ? 'Agregar link' : 'Agregar dirección'}>
        <TextField
          label={form === 'link' ? 'Link' : 'Dirección'}
          placeholder={form === 'link' ? 'pagina.com/recibo' : 'Calle 26 # 68-35, Bogotá'}
          helper={form === 'direccion' ? 'Se abre en Google Maps.' : undefined}
          value={text}
          onChangeText={(value) => {
            setText(value);
            if (error) setError(undefined);
          }}
          error={error}
          autoFocus
          maxLength={form === 'link' ? 2000 : 300}
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={() => void save()}
        />
        <View style={styles.actions}>
          <Button variant="ghost" label="Cancelar" onPress={() => setForm(null)} />
          <Button label="Guardar" onPress={() => void save()} />
        </View>
      </BottomSheet>
      <Modal
        visible={viewing !== null}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setViewing(null)}>
        {/* El visor siempre es oscuro: así la foto se ve igual en tema claro u oscuro. */}
        <View style={[styles.viewer, { backgroundColor: palette.dark.bg }]}>
          {viewing ? (
            <Image
              source={{ uri: viewing }}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              accessibilityLabel="Foto adjunta"
            />
          ) : null}
          <View style={[styles.close, { top: insets.top + space.sm }]}>
            <IconButton
              icon="close"
              accessibilityLabel="Cerrar foto"
              onPress={() => setViewing(null)}
            />
          </View>
        </View>
      </Modal>
    </>
  );

  return { section, overlay, modalOpen: form !== null || viewing !== null };
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  main: {
    flex: 1,
    minWidth: 0,
    minHeight: touch.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  thumb: { width: touch.minTarget, height: touch.minTarget, borderRadius: radius.sm },
  iconBox: { alignItems: 'center', justifyContent: 'center', borderWidth: dimensions.border },
  text: { flex: 1, minWidth: 0 },
  trailing: { flexShrink: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space.xs },
  viewer: { flex: 1 },
  close: { position: 'absolute', right: space.md },
});
