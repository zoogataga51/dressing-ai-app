/**
 * Photos des pièces en cours d'ajout, gardées dans un dossier durable du téléphone :
 * le cache peut être vidé par le système, ce dossier non. On retrouve une photo par l'identifiant de la pièce
 * (jamais par son chemin complet, qui change quand l'appli est mise à jour).
 */
import { Directory, File, Paths } from 'expo-file-system';

const folder = () => new Directory(Paths.document, 'ajouts');
const fileOf = (id: string) => new File(folder(), `${id}.jpg`);

export const keptPhotoUri = (id: string): string => fileOf(id).uri;

export async function keepPhoto(id: string, uri: string): Promise<void> {
  folder().create({ intermediates: true, idempotent: true });
  await new File(uri).copy(fileOf(id), { overwrite: true });
}

export function photoExists(uri: string): boolean {
  try { return new File(uri).exists; } catch { return false; }
}

/** Efface les photos qui ne servent plus : tout ce qui n'est pas dans `keep`. */
export function cleanPhotos(keep: string[]): void {
  try {
    if (!folder().exists) return;
    for (const f of folder().list()) if (!keep.includes(f.name.replace('.jpg', ''))) f.delete();
  } catch { /* on réessaiera au prochain démarrage */ }
}
