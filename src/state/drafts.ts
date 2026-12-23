/**
 * Pièces en cours d'ajout : jusqu'à 10 photos choisies d'un coup, analysées en arrière-plan, puis validées une par une.
 *
 * Chaque photo suit son propre chemin (attente → analyse → prête ou ratée) : une photo ratée n'arrête pas les autres.
 * Tout est gardé sur le téléphone à chaque étape (photos comprises) : fermer l'appli ne perd rien, et une photo
 * dont l'analyse est revenue n'est jamais analysée une deuxième fois.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { CATEGORY_OPTIONS, DETAILS_FOR } from '@/data/garmentOptions';
import { AnalysisError, analyzeGarment, EMPTY_GUESS, type AnalysisFailure, type GarmentGuess } from '@/lib/ai';
import { track } from '@/lib/analytics';
import { cleanPhotos, keepPhoto, keptPhotoUri, photoExists } from '@/lib/draftPhotos';
import { preparePhoto } from '@/lib/photo';
import { deletePhoto, uploadPhoto } from '@/lib/sync';
import type { Garment } from '@/types';

export const MAX_DRAFTS = 10;
const PARALLEL = 3; // analyses en même temps

export type PickedPhoto = { uri: string; width: number; height: number };

export type Draft = {
  id: string; // sera l'identifiant du vêtement
  photo: PickedPhoto; // photo choisie, utile tant qu'elle n'est pas à l'abri
  /** Photo à l'abri dans le dossier durable. */
  kept: boolean;
  /** Photo allégée, prête à être envoyée. */
  light: boolean;
  status: 'waiting' | 'working' | 'ready' | 'failed';
  reason?: AnalysisFailure;
  photoPath?: string; // photo déjà envoyée dans le bucket
  guess?: GarmentGuess;
  /** Corrections de la personne : gardées même si l'analyse est relancée. */
  edits: Partial<GarmentGuess>;
};

type State = { drafts: Draft[]; validated: number };
const EMPTY: State = { drafts: [], validated: 0 };

let state = EMPTY;
let owner: string | null | undefined; // compte chargé (null : démo ; undefined : rien de chargé)
let loads = 0;
let running = 0;
let leftAppAt = 0;
let preparing: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
const storageKey = (userId: string | null) => `dressing-ai:drafts:${userId ?? 'demo'}`;

function commit(next: State) {
  state = next.drafts.length ? next : EMPTY;
  listeners.forEach((l) => l());
  if (owner !== undefined) AsyncStorage.setItem(storageKey(owner), JSON.stringify(state)).catch(() => {});
}
const find = (id: string) => state.drafts.find((d) => d.id === id);
const patch = (id: string, p: Partial<Draft>) => { if (find(id)) commit({ ...state, drafts: state.drafts.map((d) => (d.id === id ? { ...d, ...p } : d)) }); };

export const draftUri = (d: Draft) => (d.kept ? keptPhotoUri(d.id) : d.photo.uri);

/** Ce qui est affiché et sera enregistré : l'analyse, puis les corrections par-dessus. */
export function draftFields(d: Draft): GarmentGuess {
  const g = { ...EMPTY_GUESS, ...d.guess, ...d.edits };
  // Type ou couleur corrigés : le nom proposé par l'IA ne colle plus.
  if (d.edits.category && d.edits.category !== d.guess?.category) {
    g.subtype = CATEGORY_OPTIONS.find((c) => c.id === g.category)?.label;
    g.label = undefined;
  }
  if (d.edits.colorName && d.edits.colorName !== d.guess?.colorName) g.label = undefined;
  if (!g.label && g.subtype && g.colorName) g.label = `${g.subtype} ${g.colorName.toLowerCase()}`;
  return g;
}
export const isComplete = (g: GarmentGuess) => !!g.category && !!g.colorName && g.seasons.length > 0;
export const isPending = (d: Draft) => d.status === 'waiting' || d.status === 'working';

// ───────────────────────── Analyse en arrière-plan ─────────────────────────

/** Met la photo à l'abri tout de suite, puis l'allège, l'une après l'autre (dix photos ouvertes en même temps saturent la mémoire). */
async function prepare(id: string) {
  const picked = find(id);
  if (picked && !picked.kept) {
    // Copie impossible : on continue avec la photo d'origine.
    await keepPhoto(id, picked.photo.uri).then(() => patch(id, { kept: true }), () => {});
  }
  preparing = preparing.then(async () => {
    const d = find(id);
    if (!d || d.light || d.status !== 'waiting') return;
    const uri = draftUri(d);
    try {
      if (!photoExists(uri)) throw new AnalysisError('photo');
      const light = await preparePhoto({ ...d.photo, uri });
      if (light !== uri) await keepPhoto(id, light);
      patch(id, { kept: d.kept || light !== uri, light: true });
    } catch {
      patch(id, { status: 'failed', reason: 'photo' });
    }
    pump();
  });
}

function pump() {
  if (owner === undefined) return; // compte pas encore chargé
  while (running < PARALLEL) {
    const d = state.drafts.find((x) => x.status === 'waiting' && x.light);
    if (!d) return;
    running += 1;
    patch(d.id, { status: 'working' });
    work(d, owner).finally(() => { running -= 1; pump(); });
  }
}

async function work(d: Draft, userId: string | null) {
  const started = Date.now();
  try {
    if (!userId) { // démo : l'IA ne regarde pas les photos, la fiche est à remplir
      await new Promise((r) => setTimeout(r, 1100));
      patch(d.id, { status: 'ready', guess: EMPTY_GUESS });
      return;
    }
    let path = d.photoPath;
    if (!path) {
      if (!photoExists(draftUri(d))) throw new AnalysisError('photo');
      path = await uploadPhoto(userId, d.id, draftUri(d)).catch(() => { throw new AnalysisError('network'); });
      if (!find(d.id)) { deletePhoto(path); return; } // retirée pendant l'envoi
      patch(d.id, { photoPath: path });
    }
    patch(d.id, { status: 'ready', guess: await analyzeGarment(path), reason: undefined });
  } catch (e) {
    if (!find(d.id)) return;
    // L'appli est passée en arrière-plan pendant l'envoi : ce n'est pas la photo qui pose problème, on reprend.
    if (leftAppAt > started) { patch(d.id, { status: 'waiting' }); return; }
    const reason = e instanceof AnalysisError ? e.reason : 'network';
    patch(d.id, { status: 'failed', reason });
    track('garment_analysis_failed', { reason });
  }
}

// ───────────────────────── Actions ─────────────────────────

/** Ajoute des photos (dans la limite de 10 pièces en cours). Renvoie l'identifiant de la première. */
export function addPhotos(photos: PickedPhoto[]): string | undefined {
  const added = photos.slice(0, MAX_DRAFTS - state.drafts.length)
    .map(({ uri, width, height }): Draft => ({ id: Crypto.randomUUID(), photo: { uri, width, height }, kept: false, light: false, status: 'waiting', edits: {} }));
  if (!added.length) return undefined;
  commit({ ...state, drafts: [...state.drafts, ...added] });
  added.forEach((d) => prepare(d.id));
  track('garments_picked', { count: added.length });
  return added[0].id;
}

export function retryDraft(id: string) {
  const d = find(id);
  if (d?.status !== 'failed') return;
  patch(id, { status: 'waiting', reason: undefined });
  if (d.light) pump(); else prepare(id);
}

export function editDraft(id: string, edits: Partial<GarmentGuess>) {
  const d = find(id);
  if (d) patch(id, { edits: { ...d.edits, ...edits } });
}

export function removeDraft(id: string) {
  const path = find(id)?.photoPath;
  commit({ ...state, drafts: state.drafts.filter((d) => d.id !== id) });
  if (path) deletePhoto(path);
  track('garment_draft_removed');
}

/** Transforme une fiche complète en vêtement, et la retire des pièces en cours. */
export function validateDraft(id: string, add: (g: Garment) => void, onboarding: boolean): boolean {
  const d = find(id);
  if (!d) return false;
  const { confidence: _c, isGarment: _g, ...g } = draftFields(d);
  if (!g.category || !g.colorName || !g.colorHex || !g.seasons.length) return false;
  const subtype = g.subtype ?? CATEGORY_OPTIONS.find((c) => c.id === g.category)?.label ?? 'Pièce';
  const details = DETAILS_FOR[g.category];
  add({
    ...g, id, category: g.category, colorName: g.colorName, colorHex: g.colorHex, subtype, label: g.label ?? `${subtype} ${g.colorName.toLowerCase()}`,
    fit: g.fit ?? 'regular',
    sleeves: details.includes('sleeves') ? g.sleeves : undefined, length: details.includes('length') ? g.length : undefined,
    neckline: details.includes('neckline') ? g.neckline : undefined, sheer: details.includes('sheer') ? g.sheer : undefined,
    photoPath: d.photoPath, imageUrl: draftUri(d), wearCount: 0,
  });
  commit({ drafts: state.drafts.filter((x) => x.id !== id), validated: state.validated + 1 });
  track('garment_added', { category: g.category, onboarding });
  return true;
}

/** Oublie tout ce qui est en cours sur ce téléphone (déconnexion, suppression du compte). */
export async function clearDrafts(): Promise<void> {
  state = EMPTY;
  listeners.forEach((l) => l());
  cleanPhotos([]);
  if (owner !== undefined) await AsyncStorage.removeItem(storageKey(owner)).catch(() => {});
}

// ───────────────────────── Chargement et lecture ─────────────────────────

async function load(userId: string | null, isKnown: (id: string) => boolean) {
  const turn = ++loads;
  owner = undefined;
  commit(EMPTY);
  let saved = EMPTY;
  try { saved = { ...EMPTY, ...JSON.parse((await AsyncStorage.getItem(storageKey(userId))) ?? '{}') }; } catch { /* brouillons abîmés */ }
  if (turn !== loads) return; // le compte a encore changé entre-temps
  owner = userId;
  // Déjà dans la garde-robe : l'appli s'est fermée juste après la validation.
  // Analyse interrompue par la fermeture, ou envoi coupé par le réseau : la photo repart toute seule.
  const drafts = saved.drafts.filter((d) => !isKnown(d.id))
    .map((d) => (d.status === 'working' || d.reason === 'network' ? { ...d, status: 'waiting' as const, reason: undefined } : d));
  commit({ ...saved, drafts: [...drafts, ...state.drafts] });
  drafts.filter((d) => !d.light).forEach((d) => prepare(d.id));
  pump();
}

/** À monter une seule fois : charge les pièces en cours du compte et reprend les analyses interrompues. */
export function useDraftsLoader(ready: boolean, userId: string | null, syncedUserId: string | null, wardrobe: Garment[]) {
  useEffect(() => {
    if (ready) load(userId, (id) => wardrobe.some((g) => g.id === id));
  }, [ready, userId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Une fois la garde-robe rechargée, les photos déjà enregistrées sur le compte ne servent plus sur le téléphone.
  useEffect(() => {
    if (!userId || syncedUserId !== userId || owner !== userId) return;
    cleanPhotos([...state.drafts.map((d) => d.id), ...wardrobe.filter((g) => g.imageUrl?.startsWith('file:')).map((g) => g.id)]);
  }, [syncedUserId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background') leftAppAt = Date.now(); else if (s === 'active') pump(); });
    return () => sub.remove();
  }, []);
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useDrafts = (): State => useSyncExternalStore(subscribe, () => state, () => state);
