import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { GarmentTile, PHOTO_RATIO } from '@/components/GarmentTile';
import type { Category, Garment } from '@/types';

const GAP = 8;
/** Les grandes pièces d'abord : elles occupent les plus grandes photos. */
const ORDER: Record<Category, number> = { dress: 0, top: 1, bottom: 2, outer: 3, shoes: 4, accessory: 5 };

/** Nombre de pièces par rangée, sans jamais laisser de case vide. */
function rowsFor(n: number): number[] {
  if (n <= 2) return [n];
  if (n === 4) return [2, 2];
  const rows = Math.ceil(n / 3);
  const small = rows * 3 - n; // rangées de 2 au lieu de 3, placées en haut
  return Array.from({ length: rows }, (_, i) => (i < small ? 2 : 3));
}

/**
 * Photos d'un look, façon page de magazine : une mise en page par nombre de pièces (jamais de trou),
 * réduite si besoin pour tenir dans `maxHeight`. `wrap` entoure chaque photo (animation, bouton…).
 */
export function OutfitPhotos({ pieces, width, maxHeight, labelColor, wrap = (_, __, tile) => tile }: {
  pieces: Garment[]; width: number; maxHeight: number; labelColor: string; wrap?: (g: Garment, k: number, tile: ReactNode) => ReactNode;
}) {
  const { fontScale } = useWindowDimensions();
  const label = 4 + 15 * Math.max(1, fontScale);
  const sorted = [...pieces].sort((a, b) => ORDER[a.category] - ORDER[b.category]);
  const tile = (g: Garment, k: number, w: number, labelW = w) => <View key={g.id}>{wrap(g, k, <GarmentTile garment={g} width={w} labelColor={labelColor} labelWidth={labelW} />)}</View>;

  if (sorted.length === 3) {
    // Une grande photo à gauche, deux petites à droite, alignées en haut et en bas.
    const extra = PHOTO_RATIO * (label + GAP);
    const small = Math.floor(Math.min((width - GAP - extra) / 3, (maxHeight - 2 * label - GAP) * PHOTO_RATIO / 2));
    return (
      <View style={{ flexDirection: 'row', gap: GAP, justifyContent: 'center' }}>
        {tile(sorted[0], 0, small * 2 + extra)}
        <View style={{ gap: GAP }}>{tile(sorted[1], 1, small)}{tile(sorted[2], 2, small)}</View>
      </View>
    );
  }

  const rows = rowsFor(sorted.length);
  const full = (n: number) => (width - GAP * (Math.max(n, 2) - 1)) / Math.max(n, 2);
  const photos = rows.reduce((sum, n) => sum + full(n) / PHOTO_RATIO, 0);
  const scale = Math.min(1, (maxHeight - rows.length * label - GAP * (rows.length - 1)) / photos);
  let k = 0;
  return (
    <View style={{ gap: GAP }}>
      {rows.map((n, r) => {
        const start = k;
        k += n;
        const photo = Math.floor(full(n) * scale);
        const cell = Math.min(photo + 20, full(n)); // photos réduites : la place gagnée sert à écrire les noms
        return (
          <View key={r} style={{ flexDirection: 'row', gap: GAP, justifyContent: 'center' }}>
            {sorted.slice(start, k).map((g, i) => tile(g, start + i, photo, cell))}
          </View>
        );
      })}
    </View>
  );
}
