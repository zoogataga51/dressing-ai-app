# Outils de l'audit visuel (captures avant / après)

Rien ici ne part dans l'appli. Serveur, météo et IA sont simulés : aucun appel payant, aucune vraie donnée.

1. `git worktree add <copie>` puis `npm ci`, `git apply scripts/audit-ux/version-web.patch`, `npm install`.
2. Copier les deux fichiers `react-native-*` de ce dossier dans `node_modules` de la copie :
   `react-native-web/dist/exports/Alert/index.js` et `react-native-safe-area-context/lib/module/NativeSafeAreaProvider.web.js`.
3. `npx expo export --platform web --output-dir <ce dossier>/web`
4. `SC=scen CONC=7 OUTD=shots-apres node run.js 393x852 '<filtre>'` (aussi `375x667`, `430x932`).
   `scen2` à `scen4` complètent `scen` (animations terminées, cas d'erreur) : les lancer après, dans l'ordre.
   `scen5` : lot 1 (bêta gratuite, météo et ville, ajout quand l'IA est en panne). `scen6` : lot 2 (looks, photos, « Annuler », duels).
   Échecs normaux depuis les lots 1 et 2 : `12-abonnement`, `11-profil-x`, `03-questionnaire-x`, `06-jour-y` (flèche grisée).
5. Planches : `python3 pl.py shots-apres sortie.jpg 300 393x852:<nom> …` ; paires avant | après : `aa.py` ; écrans qui ont changé : `cmp.py`.
6. Lot 3 : `scen8` (plusieurs photos, reprise, fiche) et `scen9` (garde-robe, historique, écrans vides). Avant de compiler, remplacer `src/lib/draftPhotos.ts` de la copie par `draftPhotos.web.ts`.
