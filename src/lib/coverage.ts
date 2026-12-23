/**
 * Préférences de couverture (question « coverage ») : réponses sensibles, car le voile peut révéler la religion.
 *
 * Règle : sans accord explicite (`answers.coverageConsent`, date de l'accord), ces réponses ne servent à rien :
 * ni envoyées à l'IA (même contrôle côté serveur, supabase/functions/_shared/outfits.ts), ni utilisées par l'appli.
 * Elles se modifient et s'effacent dans le Profil.
 */
import { localDate } from './date';

type Answers = Record<string, string[]>;
export const CONSENT = 'coverageConsent';

/** Réponses qui demandent un accord (« Rien de particulier » et « Je préfère ne pas répondre » ne disent rien). */
const sensitive = (ids: string[] = []) => ids.filter((id) => id !== 'none' && id !== 'skip');
export const needsConsent = (ids: string[] = []) => sensitive(ids).length > 0;
export const hasConsent = (answers: Answers) => !!answers[CONSENT]?.length;

/** Ancienne question « accessoires » (supprimée) : « Voile » y était coché sans jamais être transmis à l'IA. */
const oldHijab = (answers: Answers) => (answers['accessories'] ?? []).includes('hijab') && answers['wardrobe']?.[0] !== 'men';

/** Réponse de la personne, avec le « Voile » de l'ancienne question reporté ici. */
export function coverageOf(answers: Answers): string[] {
  const now = answers['coverage'] ?? [];
  return oldHijab(answers) && !now.includes('hijab') ? [...sensitive(now), 'hijab'] : now;
}

/** Réponses déjà données pour lesquelles il manque l'accord. */
export const pendingCoverage = (answers: Answers) => (hasConsent(answers) && !oldHijab(answers) ? [] : sensitive(coverageOf(answers)));

/** Réponses utilisables pour composer les looks (vide sans accord). */
export const usableCoverage = (answers: Answers) => (hasConsent(answers) ? sensitive(answers['coverage']) : []);

/** Enregistre la réponse et, si besoin, l'accord donné. L'ancien « Voile » est déplacé, pas copié. */
export function saveCoverage(answers: Answers, ids: string[]): Answers {
  const { coverage: _c, [CONSENT]: _d, ...rest } = answers;
  const out: Answers = { ...rest };
  if (out['accessories']?.includes('hijab')) out['accessories'] = out['accessories'].filter((x) => x !== 'hijab');
  if (ids.length) out['coverage'] = ids;
  if (needsConsent(ids)) out[CONSENT] = [localDate()];
  return out;
}
