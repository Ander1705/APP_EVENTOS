import { Platform } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const folder = () => new Directory(Paths.document, 'adjuntos');

/**
 * Abre el selector de fotos del sistema (no necesita permisos) y guarda una copia en la
 * carpeta de la app: la que entrega el selector vive en caché y Android la puede borrar.
 */
export async function pickPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  if (Platform.OS === 'web') return asset.uri;
  const dir = folder();
  dir.create({ intermediates: true, idempotent: true });
  const extension = /\.(jpe?g|png|webp|heic|gif)$/i.exec(asset.uri)?.[1]?.toLowerCase() ?? 'jpg';
  const target = new File(dir, `${randomUUID()}.${extension}`);
  await new File(asset.uri).copy(target);
  return target.uri;
}

export function deletePhoto(uri: string): void {
  if (Platform.OS === 'web') return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Si ya no está, no hay nada que borrar.
  }
}

/** Borra fotos que ya no usa ninguna tarea (por ejemplo, al eliminar tareas del Historial). */
export function deleteOrphanPhotos(inUse: string[]): void {
  if (Platform.OS === 'web') return;
  const dir = folder();
  if (!dir.exists) return;
  // Compara por nombre (son UUID): la ruta podría venir escrita distinto (file:/ vs file:///).
  const name = (uri: string) => uri.split('/').pop() ?? uri;
  const keep = new Set(inUse.map(name));
  for (const item of dir.list())
    if (item instanceof File && !keep.has(name(item.uri))) item.delete();
}
