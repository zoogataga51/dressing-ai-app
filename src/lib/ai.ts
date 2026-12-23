/**
 * Services d'IA, toujours via les fonctions serveur Supabase (la clé de l'IA n'est JAMAIS dans l'appli) :
 *
 *  - analyzeGarment : « analyze-garment » reconnaît sur la photo type, couleur, coupe, matière, motif, saisons,
 *    manches, longueur, décolleté et transparence. L'utilisateur valide ou corrige (file d'attente : src/state/drafts.ts).
 *  - fetchAiOutfits : « generate-outfits » compose les 3 looks du jour (Gemini), vérifiés côté serveur.
 *
 * En mode démo, sans réseau ou si l'IA échoue : fiche vide à remplir (photos) et
 * moteur par règles du téléphone (looks). L'appli ne reste jamais bloquée.
 */
import { localDate } from '@/lib/date';
import { supabase } from '@/lib/supabase';
import type { Category, Fit, Garment, Mood, Outfit, Season, Weather } from '@/types';

/** Type, couleur et coupe sont absents tant que ni l'IA ni la personne ne les a donnés : on ne devine jamais. */
export type GarmentGuess = Pick<Garment, 'material' | 'seasons' | 'warmth' | 'formality'>
  & Partial<Pick<Garment, 'category' | 'subtype' | 'label' | 'colorName' | 'colorHex' | 'fit' | 'pattern' | 'sleeves' | 'length' | 'neckline' | 'sheer'>> & {
    /** 0 → 1 ; 0 = fiche vide à remplir (IA indisponible ou mode démo). */
    confidence: number;
    /** false si l'IA ne voit pas de vêtement sur la photo. */
    isGarment: boolean;
  };

export const EMPTY_GUESS: GarmentGuess = { material: '', seasons: [], warmth: 2, formality: 2, confidence: 0, isGarment: true };

type Analysis = {
  is_garment: boolean; category: Category; subtype: string; label: string; color_name: string; color_hex: string; fit: Fit;
  material: string; pattern: string; seasons: Season[]; warmth: 1 | 2 | 3; formality: 1 | 2 | 3; confidence: number;
  sleeves?: Garment['sleeves'] | null; length?: Garment['length'] | null; neckline?: Garment['neckline'] | null; sheer?: Garment['sheer'] | null;
};

/** Pourquoi une photo n'a pas pu être analysée : photo illisible, réseau, limite du jour, IA indisponible. */
export type AnalysisFailure = 'photo' | 'network' | 'limit' | 'ai';
export class AnalysisError extends Error {
  reason: AnalysisFailure;
  constructor(reason: AnalysisFailure) { super(reason); this.reason = reason; }
}

/** Analyse une photo déjà envoyée dans le bucket. Un seul appel à l'IA remplit toute la fiche. */
export async function analyzeGarment(photoPath: string): Promise<GarmentGuess> {
  if (!supabase) throw new AnalysisError('ai');
  const { data, error } = await supabase.functions.invoke<{ analysis: Analysis }>('analyze-garment', { body: { path: photoPath }, timeout: 60_000 });
  const a = data?.analysis;
  if (error || !a) {
    const status = (error as { context?: { status?: number } } | null)?.context?.status;
    throw new AnalysisError(status === 429 ? 'limit' : error && !status ? 'network' : 'ai');
  }
  return {
    category: a.category, subtype: a.subtype, label: a.label, colorName: a.color_name, colorHex: a.color_hex, fit: a.fit,
    material: a.material, pattern: a.pattern, seasons: a.seasons, warmth: a.warmth, formality: a.formality,
    sleeves: a.sleeves ?? undefined, length: a.length ?? undefined, neckline: a.neckline ?? undefined, sheer: a.sheer ?? undefined,
    confidence: a.confidence, isGarment: a.is_garment,
  };
}

type OutfitRow = { id: string; name: string; vibe: string | null; tip: string | null; garment_ids: string[] };

/**
 * Looks du jour composés par l'IA. Renvoie null si l'IA n'a rien pu proposer :
 * l'appli utilise alors le moteur par règles.
 */
const inflight = new Map<string, Promise<Outfit[] | null>>();

/** Une seule demande à la fois pour un même jour et une même humeur (l'écran peut se redessiner pendant l'attente). */
export function fetchAiOutfits(mood: Mood, weather: Weather | null, wardrobe: Garment[]): Promise<Outfit[] | null> {
  const key = `${localDate()}:${mood}:${weather ? 'meteo' : 'sans'}`;
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = fetchAiOutfitsOnce(mood, weather, wardrobe).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

async function fetchAiOutfitsOnce(mood: Mood, weather: Weather | null, wardrobe: Garment[]): Promise<Outfit[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.functions.invoke<{ outfits: OutfitRow[]; fallback?: boolean }>('generate-outfits', {
      body: { mood, weather, date: localDate() },
    });
    if (error || !data?.outfits?.length) return null;
    const ids = new Set(wardrobe.map((g) => g.id));
    const outfits = data.outfits
      .filter((o) => o.garment_ids.every((id) => ids.has(id))) // pièce supprimée entre-temps : on écarte le look
      .map((o) => ({ id: o.id, name: o.name, vibe: o.vibe ?? '', tip: o.tip ?? undefined, garmentIds: o.garment_ids, source: 'ai' as const }));
    return outfits.length ? outfits : null;
  } catch {
    return null;
  }
}
