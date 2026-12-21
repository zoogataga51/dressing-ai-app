/**
 * Ce qu'il manque à la garde-robe pour composer une première tenue complète :
 * un haut + un bas (ou une robe) + une paire de chaussures. Même règle que le serveur
 * (supabase/functions/_shared/generate.ts et morning-looks).
 */
import type { Category, Garment } from '@/types';

export type Missing = { category: Category; label: string };

export function missingForFirstLook(wardrobe: Pick<Garment, 'category'>[]): Missing[] {
  const has = (c: Category) => wardrobe.some((g) => g.category === c);
  const missing: Missing[] = [];
  if (!has('dress')) {
    if (!has('top')) missing.push({ category: 'top', label: 'un haut' });
    if (!has('bottom')) missing.push({ category: 'bottom', label: 'un bas' });
  }
  if (!has('shoes')) missing.push({ category: 'shoes', label: 'une paire de chaussures' });
  return missing;
}

/** « un haut et une paire de chaussures » */
export function missingSentence(missing: Missing[]): string {
  const l = missing.map((m) => m.label);
  return l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`;
}
