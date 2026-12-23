/** Prépare une photo de vêtement avant l'envoi : entière, en JPEG, et assez légère pour partir vite en 4G. */
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const MAX_SIDE = 1600;

export async function preparePhoto(asset: { uri: string; width: number; height: number }): Promise<string> {
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > MAX_SIDE) context.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
    const image = await context.renderAsync();
    return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75 })).uri;
  } catch {
    return asset.uri; // préparation impossible : on garde la photo d'origine
  }
}
