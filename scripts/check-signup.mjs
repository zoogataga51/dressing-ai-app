// Vérifie l'inscription sans téléphone : questions, duels, accord sur la couverture, réponses conservées, texte envoyé à l'IA.
// node --experimental-strip-types scripts/check-signup.mjs
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith('/duelImages')) return { url: 'data:text/javascript,export const DUEL_IMAGES = {}', shortCircuit: true };
    if (spec.startsWith('.') && !/\.\w+$/.test(spec) && existsSync(new URL(`${spec}.ts`, ctx.parentURL))) return next(`${spec}.ts`, ctx);
    return next(spec, ctx);
  },
});
const { duelsFor, stylesFromDuels } = await import('../src/data/duels.ts');
const Q = await import('../src/data/questionnaire.ts');
const C = await import('../src/lib/coverage.ts');
const S = await import('../supabase/functions/_shared/outfits.ts');

// — Questions —
assert.equal(Q.QUESTIONS.length, 8); assert.equal(Q.PROFILE_QUESTIONS.length, 6);
assert(Q.PROFILE_QUESTIONS.every((q) => q.optional && q.short));

// — Duels : chaque style proposé, et retrouvé par quelqu'un qui l'aime (tous les autres choix étant quelconques) —
const STYLES = Q.STYLE_OPTIONS.map((s) => s.id);
for (const w of ['women', 'men', 'both']) {
  const duels = duelsFor(w); assert.equal(duels.length, 6);
  const line = STYLES.map((x) => {
    const shown = duels.flatMap((d) => [d.a, d.b]).filter((l) => l.styles.includes(x)).length;
    let ok = 0;
    for (let b = 0; b < 64; b++) {
      const picks = duels.map((d, i) => {
        const A = d.a.styles.includes(x), B = d.b.styles.includes(x);
        return { duelId: d.id, picked: A !== B ? (A ? 'a' : 'b') : (b >> i) & 1 ? 'a' : 'b' };
      });
      if (stylesFromDuels(duels, picks).includes(x)) ok++;
    }
    return { x, shown, pct: Math.round((100 * ok) / 64) };
  });
  console.log(`${w.padEnd(6)} ${duels.map((d) => d.id).join(' ')}\n       ${line.map((l) => `${l.x} ×${l.shown} ${l.pct} %`).join(' · ')}`);
  if (w === 'both') {
    assert.equal(duels.filter((d) => d.id[0] === 'w').length, 3);
    assert(line.every((l) => l.shown >= 1 && l.pct >= 80), 'un style se perd pour « Les deux »');
  }
}
assert.deepEqual(stylesFromDuels(duelsFor('women'), duelsFor('women').map((d) => ({ duelId: d.id, picked: 'none' }))), []);

// — Réponses conservées : questionnaire refait sans rien changer, avec d'anciennes réponses —
const old = { wardrobe: ['women'], dresscode: ['smart'], coverage: ['none'], colorsAvoid: ['pink'], colorsLoved: ['black'], prints: ['some'], fits: ['regular'], week: ['office'],
  morningTime: ['rush'], image: ['neat'], boldness: ['bit'], highlight: ['waist'], height: ['tall'], shoes: ['heels'], accessories: ['bag'], goodMood: ['color'], confidence: ['black'], lazy: ['dress'], styles: ['chic'] };
const redo = Q.sanitizeAnswers(old);
assert.deepEqual(C.saveCoverage(redo, C.coverageOf(redo)), old);
const asMan = Q.sanitizeAnswers({ ...old, wardrobe: ['men'] });
for (const k of ['height', 'shoes', 'accessories', 'goodMood', 'confidence', 'lazy']) assert.deepEqual(asMan[k], old[k]);

// — Accord —
const legacy = { ...old, coverage: ['none'], accessories: ['bag', 'hijab'] };
assert.deepEqual(C.pendingCoverage(legacy), ['hijab']); assert.deepEqual(C.usableCoverage(legacy), []);
const yes = C.saveCoverage(legacy, C.pendingCoverage(legacy));
assert.deepEqual([yes.coverage, yes.accessories, C.usableCoverage(yes), C.pendingCoverage(yes)], [['hijab'], ['bag'], ['hijab'], []]);
const no = C.saveCoverage(legacy, []);
assert(!('coverage' in no) && !C.hasConsent(no) && !C.pendingCoverage(no).length);
assert.deepEqual(C.pendingCoverage({ coverage: ['legs'] }), ['legs']);
assert(!C.hasConsent(C.saveCoverage({}, ['skip'])));

// — Couleurs : le dernier choix l'emporte, sans toucher au reste —
assert.deepEqual(Q.resolveColors({ colorsLoved: ['red', 'blue'] }, { colorsLoved: ['red', 'blue'], colorsAvoid: ['red'] }, 'colorsAvoid').colorsLoved, ['blue']);
assert.deepEqual(Q.toggleOption({ kind: 'multi', exclusiveOptionId: 'none' }, ['skip'], 'legs'), ['legs']);

// — Ce que reçoit l'IA —
const prompt = (answers, day) => S.buildOutfitPrompt({ wardrobe: [], answers, styles: ['modest'], weather: { tempC: 10, condition: 'sun' }, mood: 'free', day });
assert(prompt(old, '2026-12-23').includes('JOUR\nmercredi (jour de semaine)'));
assert(prompt(old, '2026-12-26').includes('samedi (week-end') && prompt(old, '2026-12-27').includes('dimanche (week-end'));
assert(!/voile|Couverture/.test(prompt(legacy, '2026-12-23')) && !/jambes couvertes/.test(prompt({ coverage: ['legs'] }, '2026-12-23')));
assert(/Couverture \(STRICT\) : porte le voile/.test(prompt(yes, '2026-12-23')));
assert(!/Taille :|Chaussures préférées|humeur →|flemme|confiance →|modeste/.test(prompt(old, '2026-12-23')));
assert(S.OUTFIT_SYSTEM.includes('11. Code vestimentaire'));
console.log('\nTout est bon.\n\n' + prompt({ ...yes, colorsLoved: ['pink', 'black'] }, '2026-12-23').split('\n').slice(0, 22).join('\n'));
