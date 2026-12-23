/**
 * Questionnaire de style : 8 questions à l'inscription, 6 facultatives dans le Profil (lot 4 de l'audit).
 *
 * Principes :
 *  - une question par écran, réponse en un ou deux appuis ;
 *  - jamais de jugement sur le corps : on demande ce que la personne AIME mettre en valeur,
 *    et cette question est facultative ;
 *  - chaque réponse sert à composer les looks (le champ `usage` dit à quoi elle sert) ;
 *  - les styles aimés sont déduits des duels de looks (src/data/duels.ts), pas demandés ici.
 *
 * Questions supprimées le 2026-12-23 : height, shoes, accessories, goodMood, confidence, lazy. Les réponses déjà
 * enregistrées restent dans `answers` (jamais effacées par l'appli), elles ne sont simplement plus utilisées.
 * Exception : « Voile » de l'ancienne question accessories, repris par la question coverage (src/lib/coverage.ts).
 */

/** Rayon choisi à la question « wardrobe ». */
export type Rayon = 'women' | 'men' | 'both';

export type Option = {
  id: string;
  label: string;
  hint?: string;
  /** Version courte, pour la ligne du Profil. */
  brief?: string;
  swatch?: string;
  /** Rayons pour lesquels l'option est proposée (par défaut : tous). */
  onlyFor?: Rayon[];
  /** Libellés accordés au rayon (« Élégante » / « Élégant ») ; `label` sert pour « Les deux ». */
  labels?: Partial<Record<Rayon, string>>;
};

export type Question = {
  id: string;
  section: 'Toi' | 'Ton quotidien' | 'Tes goûts' | 'Ta silhouette';
  /** Libellé court, pour la ligne du Profil. */
  short?: string;
  title: string;
  subtitle?: string;
  kind: 'single' | 'multi' | 'text';
  options?: Option[];
  /** Nombre max de choix pour une question multiple. */
  max?: number;
  optional?: boolean;
  placeholder?: string;
  /** Option qui désélectionne toutes les autres (« Aucune », « Rien de particulier »). */
  exclusiveOptionId?: string;
  usage: string;
};

const COLORS: Option[] = [
  { id: 'black', label: 'Noir', swatch: '#1B1B1F' },
  { id: 'white', label: 'Blanc', swatch: '#F5F3EE' },
  { id: 'beige', label: 'Beige et camel', swatch: '#C9A982' },
  { id: 'grey', label: 'Gris', swatch: '#9C9A95' },
  { id: 'navy', label: 'Marine', swatch: '#24314F' },
  { id: 'blue', label: 'Bleu', swatch: '#3E68C9' },
  { id: 'green', label: 'Vert et kaki', swatch: '#5E7451' },
  { id: 'brown', label: 'Marron', swatch: '#6B4A33' },
  { id: 'red', label: 'Rouge et bordeaux', swatch: '#9E2B32' },
  { id: 'pink', label: 'Rose', swatch: '#E5A3B8' },
  { id: 'yellow', label: 'Jaune et moutarde', swatch: '#D9A93A' },
  { id: 'purple', label: 'Violet et prune', swatch: '#6E3B55' },
  { id: 'pastel', label: 'Pastels', swatch: '#CFE0F2' },
  { id: 'bright', label: 'Couleurs vives', swatch: '#FF5A3C' },
];

/** Les 8 questions de l'inscription, dans l'ordre. */
export const QUESTIONS: Question[] = [
  { id: 'firstName', section: 'Toi', kind: 'text', title: 'Comment tu t’appelles ?', subtitle: 'Juste ton prénom, pour te dire bonjour le matin.',
    placeholder: 'Ton prénom', usage: 'Personnalisation des messages et de la notification.' },
  { id: 'wardrobe', section: 'Toi', kind: 'single', title: 'Tu t’habilles plutôt au rayon…', subtitle: 'Ça nous aide à te montrer les bons looks.',
    options: [
      { id: 'women', label: 'Femme' },
      { id: 'men', label: 'Homme' },
      { id: 'both', label: 'Les deux', hint: 'Je pioche partout' },
    ], usage: 'Choix de la série de duels et du vocabulaire des conseils.' },
  { id: 'city', section: 'Toi', kind: 'text', title: 'Tu vis dans quelle ville ?', subtitle: 'Pour adapter chaque look à la météo du jour.',
    placeholder: 'Ex. : Lyon', usage: 'Météo quotidienne.' },
  { id: 'dresscode', section: 'Ton quotidien', kind: 'single', title: 'Au travail ou en cours, il y a un code vestimentaire ?',
    subtitle: 'On en tient compte les jours de travail ou de cours, pas le week-end.',
    options: [
      { id: 'none', label: 'Aucun', hint: 'Je mets ce que je veux' },
      { id: 'casual', label: 'Décontracté' },
      { id: 'smart', label: 'Smart casual', hint: 'Soigné sans costume' },
      { id: 'formal', label: 'Formel', hint: 'Costume, tailleur' },
      { id: 'uniform', label: 'Tenue de travail imposée' },
    ], usage: 'Niveau d’habillé les jours de travail ou de cours (pas le week-end par défaut).' },
  { id: 'coverage', section: 'Ton quotidien', kind: 'multi', optional: true, short: 'Zones à couvrir',
    title: 'Y a-t-il des parties du corps que tu préfères couvrir ?',
    subtitle: 'Facultatif. L’IA en tient compte pour composer tes looks, mais elle peut se tromper : vérifie avant de t’habiller.',
    exclusiveOptionId: 'none',
    options: [
      { id: 'none', label: 'Rien de particulier' },
      { id: 'shoulders', label: 'Épaules couvertes' },
      { id: 'legs', label: 'Jambes couvertes' },
      { id: 'neckline', label: 'Pas de décolleté', onlyFor: ['women', 'both'] },
      { id: 'loose', label: 'Tenues amples' },
      { id: 'hijab', label: 'Je porte le voile', onlyFor: ['women', 'both'] },
      { id: 'skip', label: 'Je préfère ne pas répondre' },
    ], usage: 'Consigne stricte donnée à l’IA, seulement avec un accord explicite (src/lib/coverage.ts).' },
  { id: 'colorsAvoid', section: 'Tes goûts', kind: 'multi', title: 'Les couleurs que tu évites', exclusiveOptionId: 'none',
    options: [{ id: 'none', label: 'Aucune, j’aime tout' }, ...COLORS], usage: 'Couleurs évitées autant que possible.' },
  { id: 'prints', section: 'Tes goûts', kind: 'single', title: 'Les imprimés (rayures, carreaux, fleurs…) ?',
    options: [
      { id: 'love', label: 'J’adore' },
      { id: 'some', label: 'Avec modération', hint: 'Un seul par tenue' },
      { id: 'plain', label: 'Uni seulement' },
    ], usage: 'Nombre maximal de pièces à motif par look.' },
  { id: 'fits', section: 'Ta silhouette', kind: 'multi', title: 'Les coupes dans lesquelles tu te sens bien',
    options: [
      { id: 'slim', label: 'Ajusté' },
      { id: 'regular', label: 'Droit' },
      { id: 'loose', label: 'Ample' },
      { id: 'oversize', label: 'Oversize' },
    ], usage: 'Équilibre des volumes haut/bas.' },
];

/** Les 6 questions facultatives du Profil. */
export const PROFILE_QUESTIONS: Question[] = [
  { id: 'week', section: 'Ton quotidien', kind: 'multi', optional: true, short: 'Ma semaine', title: 'À quoi ressemble ta semaine ?', subtitle: 'Choisis tout ce qui te correspond.',
    options: [
      { id: 'school', label: 'Cours ou études' },
      { id: 'office', label: 'Bureau' },
      { id: 'remote', label: 'Télétravail' },
      { id: 'onfeet', label: 'Travail debout ou physique' },
      { id: 'kids', label: 'Enfants à gérer' },
      { id: 'nightout', label: 'Sorties le soir' },
      { id: 'sport', label: 'Sport' },
    ], usage: 'Niveau d’habillé et confort des looks en semaine.' },
  { id: 'morningTime', section: 'Ton quotidien', kind: 'single', optional: true, short: 'Mon temps le matin', title: 'Le matin, tu as combien de temps pour t’habiller ?',
    options: [
      { id: 'rush', label: 'Moins de 5 minutes', hint: 'Toujours à la bourre' },
      { id: 'normal', label: '5 à 15 minutes' },
      { id: 'slow', label: 'Je prends mon temps' },
    ], usage: 'Complexité des looks (superpositions, accessoires).' },
  { id: 'image', section: 'Tes goûts', kind: 'multi', max: 2, optional: true, short: 'L’image que je donne', title: 'Avec tes tenues, tu veux qu’on te trouve…', subtitle: 'Deux choix maximum.',
    options: [
      { id: 'elegant', label: 'Élégant·e', labels: { women: 'Élégante', men: 'Élégant' } },
      { id: 'cool', label: 'Cool' },
      { id: 'original', label: 'Original·e', labels: { women: 'Originale', men: 'Original' } },
      { id: 'neat', label: 'Discret·e et soigné·e', labels: { women: 'Discrète et soignée', men: 'Discret et soigné' } },
      { id: 'comfy', label: 'Bien dans mes baskets', hint: 'Le confort d’abord' },
      { id: 'sexy', label: 'Séduisant·e', labels: { women: 'Séduisante', men: 'Séduisant' } },
    ], usage: 'Ton général des looks et des noms de looks.' },
  { id: 'colorsLoved', section: 'Tes goûts', kind: 'multi', optional: true, short: 'Mes couleurs préférées', title: 'Les couleurs que tu aimes porter', options: COLORS,
    usage: 'Couleurs favorisées dans les associations.' },
  { id: 'boldness', section: 'Tes goûts', kind: 'single', optional: true, short: 'Mon audace', title: 'Côté audace, on fait comment ?',
    options: [
      { id: 'safe', label: 'Je reste dans ma zone de confort', brief: 'Zone de confort' },
      { id: 'bit', label: 'Un peu de nouveauté, ça me va', brief: 'Un peu' },
      { id: 'surprise', label: 'Surprends-moi' },
    ], usage: 'Part d’associations inhabituelles parmi les 3 looks du jour.' },
  { id: 'highlight', section: 'Ta silhouette', kind: 'multi', optional: true, short: 'Ce que je mets en valeur', title: 'Ce que tu aimes mettre en valeur',
    exclusiveOptionId: 'nothing',
    options: [
      { id: 'waist', label: 'La taille' },
      { id: 'legs', label: 'Les jambes' },
      { id: 'shoulders', label: 'Les épaules' },
      { id: 'arms', label: 'Les bras' },
      { id: 'nothing', label: 'Rien en particulier' },
    ], usage: 'Choix des coupes et de la façon de porter (rentré, ceinturé…).' },
];

/** Rayon à partir des réponses (Femme par défaut tant que la question n'a pas été posée). */
export function rayonOf(answers: Record<string, string[]>): Rayon {
  const r = answers['wardrobe']?.[0];
  return r === 'men' || r === 'both' ? r : 'women';
}

/** Une option est-elle proposée pour ce rayon ? */
export const optionFits = (o: Option, rayon: Rayon) => !o.onlyFor || o.onlyFor.includes(rayon);

/** Questions adaptées au rayon : options filtrées et libellés accordés. */
export function questionsFor(rayon: Rayon, list: Question[] = QUESTIONS): Question[] {
  return list.map((q) => (q.options
    ? { ...q, options: q.options.filter((o) => optionFits(o, rayon)).map((o) => ({ ...o, label: o.labels?.[rayon] ?? o.label })) }
    : q));
}

/** Retire des réponses les options qui ne correspondent plus au rayon (ex. : retour en arrière, rayon changé). */
export function sanitizeAnswers(answers: Record<string, string[]>): Record<string, string[]> {
  const rayon = rayonOf(answers);
  const out: Record<string, string[]> = { ...answers };
  for (const q of [...QUESTIONS, ...PROFILE_QUESTIONS]) {
    if (!q.options || !out[q.id]) continue;
    const allowed = new Set(q.options.filter((o) => optionFits(o, rayon)).map((o) => o.id));
    out[q.id] = out[q.id].filter((id) => allowed.has(id));
  }
  return out;
}

/** Nouvelle sélection après un appui (choix unique, choix multiple, option qui exclut les autres, maximum). */
export function toggleOption(q: Question, current: string[], id: string): string[] {
  const alone = (x: string) => x === q.exclusiveOptionId || x === 'skip';
  if (q.kind === 'single') return [id];
  if (current.includes(id)) return current.filter((x) => x !== id);
  if (alone(id)) return [id];
  const next = [...current.filter((x) => !alone(x)), id];
  return q.max && next.length > q.max ? next.slice(next.length - q.max) : next;
}

const OPPOSITE: Record<string, string> = { colorsLoved: 'colorsAvoid', colorsAvoid: 'colorsLoved' };
/** La liste de couleurs opposée (aimées ↔ évitées), s'il y en a une. */
export const oppositeOf = (id: string): string | undefined => OPPOSITE[id];

/** On ne peut pas aimer ET éviter une couleur : le dernier choix l'emporte, l'autre liste perd la couleur ajoutée. */
export function resolveColors(before: Record<string, string[]>, after: Record<string, string[]>, changed: string): Record<string, string[]> {
  const other = OPPOSITE[changed];
  if (!other || !after[other]?.length) return after;
  const added = (after[changed] ?? []).filter((c) => c !== 'none' && !(before[changed] ?? []).includes(c));
  return added.length ? { ...after, [other]: after[other].filter((c) => !added.includes(c)) } : after;
}

/** Styles déduits des duels (affichés dans le Profil). */
export const STYLE_OPTIONS: Option[] = [
  { id: 'classic', label: 'Classique' },
  { id: 'street', label: 'Streetwear' },
  { id: 'minimal', label: 'Minimaliste' },
  { id: 'chic', label: 'Chic' },
  { id: 'modest', label: 'Mode couvrante' },
  { id: 'boho', label: 'Bohème' },
  { id: 'sporty', label: 'Sportswear' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'rock', label: 'Rock' },
  { id: 'colorful', label: 'Coloré' },
];

export const STYLE_OPTIONS_BY_ID: Record<string, Option> = Object.fromEntries(STYLE_OPTIONS.map((o) => [o.id, o]));
