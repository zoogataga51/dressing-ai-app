/** Choix proposés pour décrire un vêtement (ajout et modification). */
import type { Category, Fit, Length, Neckline, Season, Sheer, Sleeves } from '@/types';

export const CATEGORY_OPTIONS: { id: Category; label: string }[] = [
  { id: 'top', label: 'Haut' }, { id: 'bottom', label: 'Bas' }, { id: 'dress', label: 'Robe' },
  { id: 'outer', label: 'Veste' }, { id: 'shoes', label: 'Chaussures' }, { id: 'accessory', label: 'Accessoire' },
];
export const COLOR_OPTIONS: { name: string; hex: string }[] = [
  { name: 'Noir', hex: '#1B1B1F' }, { name: 'Blanc', hex: '#F1EFEA' }, { name: 'Beige', hex: '#E3D5BE' }, { name: 'Camel', hex: '#B48A5E' },
  { name: 'Gris', hex: '#9C9A95' }, { name: 'Marine', hex: '#24314F' }, { name: 'Bleu', hex: '#3E68C9' }, { name: 'Bleu jean', hex: '#4A6285' },
  { name: 'Kaki', hex: '#7F846C' }, { name: 'Vert', hex: '#3F6B4F' }, { name: 'Marron', hex: '#6B4A33' }, { name: 'Bordeaux', hex: '#7A2632' },
  { name: 'Rouge', hex: '#C2353A' }, { name: 'Rose', hex: '#E5A3B8' }, { name: 'Jaune', hex: '#E2B73F' }, { name: 'Violet', hex: '#6E3B55' },
  { name: 'Orange', hex: '#E0773A' }, { name: 'Crème', hex: '#F2EADB' }, { name: 'Argenté', hex: '#C4C7CC' }, { name: 'Doré', hex: '#C9A54B' },
];
/** Motifs (mêmes valeurs que la reconnaissance IA, supabase/functions/_shared/garment.ts). */
export const PATTERN_OPTIONS = ['Uni', 'Rayé', 'À carreaux', 'Fleuri', 'À pois', 'Imprimé', 'Graphique', 'Camouflage', 'Animal'] as const;
export const FIT_OPTIONS: { id: Fit; label: string }[] = [
  { id: 'slim', label: 'Ajusté' }, { id: 'regular', label: 'Droit' }, { id: 'loose', label: 'Ample' }, { id: 'oversize', label: 'Oversize' },
];
export const SEASON_OPTIONS: { id: Season; label: string }[] = [
  { id: 'spring', label: 'Printemps' }, { id: 'summer', label: 'Été' }, { id: 'autumn', label: 'Automne' }, { id: 'winter', label: 'Hiver' },
];

const UNSURE = { id: 'unknown', label: 'Je ne sais pas' } as const;
export const SLEEVE_OPTIONS: { id: Sleeves; label: string }[] = [
  { id: 'none', label: 'Sans manches' }, { id: 'short', label: 'Courtes' }, { id: 'mid', label: 'Mi-longues' }, { id: 'long', label: 'Longues' }, UNSURE,
];
export const LENGTH_OPTIONS: { id: Length; label: string }[] = [
  { id: 'above_knee', label: 'Au-dessus du genou' }, { id: 'knee', label: 'Au genou' }, { id: 'calf', label: 'Au mollet' }, { id: 'ankle', label: 'À la cheville' }, UNSURE,
];
export const NECKLINE_OPTIONS: { id: Neckline; label: string }[] = [
  { id: 'high', label: 'Montant' }, { id: 'crew', label: 'Ras du cou' }, { id: 'light', label: 'Léger' }, { id: 'deep', label: 'Profond' }, UNSURE,
];
export const SHEER_OPTIONS: { id: Sheer; label: string }[] = [
  { id: 'no', label: 'Non' }, { id: 'yes', label: 'Oui' }, UNSURE,
];

export type Detail = 'sleeves' | 'length' | 'neckline' | 'sheer';
/** Détails utiles selon le type (mêmes règles que supabase/functions/_shared/garment.ts). */
export const DETAILS_FOR: Record<Category, Detail[]> = {
  top: ['sleeves', 'neckline', 'sheer'],
  bottom: ['length', 'sheer'],
  dress: ['sleeves', 'length', 'neckline', 'sheer'],
  outer: ['sleeves'],
  shoes: [],
  accessory: [],
};
