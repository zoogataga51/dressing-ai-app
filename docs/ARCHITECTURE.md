# Architecture et décisions

## Stack

- **Expo (React Native) + Expo Router** : une seule base de code pour iPhone et Android.
- **Reanimated** : toutes les animations (cartes qui glissent, apparitions en cascade, appuis).
- **Supabase** : comptes, base PostgreSQL, stockage des photos, fonctions serveur.
- **RevenueCat** (à venir) : abonnements, essai gratuit, codes promo.
- **Open-Meteo** : météo sans clé. Gratuit en non-commercial ; prévoir l'offre payante au lancement.

## Identité visuelle : « le magazine du matin »

Tout est dans `src/theme/tokens.ts`. Aucun code couleur ne doit être écrit en dur dans
un écran (l'en-tête du paywall utilise `brand`, identique en clair et en sombre). Changer le design =
modifier ce fichier.

- Fond papier `#F5F2EE`, encre `#141A2B`
- Bleu nuit `#1F2B4D` (principal), vert kaki `#8C9C7E` (accent), sable `#F4DDAE` (badges)
- DM Serif Display pour les titres, Inter pour le texte
- Propositions comparées : docs/palettes-propositions.png et docs/palettes-A-vs-D.png
- Stickers légèrement penchés = signature visuelle
- Carte du look teintée par la couleur dominante des vêtements (`outfitTint`)
- Animations courtes (160 à 420 ms) : le matin, personne ne veut attendre

## Parcours

1. `onboarding/index` : accueil → `onboarding/connexion` (e-mail + code à 6 chiffres, ou lien de l'e-mail),
   « J'ai déjà un compte », ou « Mode démo » (garde-robe d'exemple, rien n'est envoyé)
2. `onboarding/questionnaire` : 8 questions, une par écran (`src/data/questionnaire.ts`) ; 6 autres, facultatives, dans le Profil.
   Couverture et voile : réponses sensibles, inutilisées sans accord explicite (`src/lib/coverage.ts` + contrôle serveur)
3. `onboarding/duels` : 6 duels de looks → styles préférés (`src/data/duels.ts`)
4. `ajout?onboarding=1` : 10 premières pièces, puis premier look
5. Onglets

## Comptes et synchronisation

- `src/state/AuthStore.tsx` : session Supabase Auth (code e-mail via `signInWithOtp` / `verifyOtp`,
  lien `dressingai://connexion` ou `exp://…/--/connexion` dans Expo Go), mode démo.
- `src/state/AppStore.tsx` : copie locale par compte (`dressing-ai:state:<id>`), démo dans `dressing-ai:state:v1`.
  Un nouveau compte démarre avec une garde-robe vide.
- `src/lib/sync.ts` : chaque changement part dans une file d'attente (gardée sur le téléphone) puis vers la base ;
  au démarrage : on vide la file, puis on recharge tout depuis la base (la base fait foi).
  Photos : `garments/<id utilisateur>/<id vêtement>.jpg`, affichées par liens temporaires (30 jours).
  Vêtement supprimé = archivé (l'historique garde ses pièces). Looks portés = table `outfits` (statut `worn`).
- `supabase/functions/delete-account` : suppression définitive (photos + compte, cascade en base).
- Déployer une fonction (depuis `supabase/functions`) : `POST /v1/projects/<ref>/functions/deploy?slug=<nom>` avec
  `metadata={"entrypoint_path":"<nom>/index.ts",…}` et un `file` par fichier (`<nom>/index.ts` + tous les `_shared/*.ts`).
  verify_jwt = false seulement pour revenuecat-webhook (secret partagé) et morning-looks (sans effet si rappelée).
- E-mails de connexion : le serveur d'envoi gratuit de Supabase n'accepte que les membres de l'équipe et
  2 e-mails/heure, et interdit de personnaliser le modèle (donc pas de code dans l'e-mail, seulement le lien).
  Avant la bêta : brancher un SMTP (nom de domaine + Resend gratuit), puis mettre `{{ .Token }}` dans les modèles.

## Génération des looks (branchée le 2026-11-23)

- **IA** : `supabase/functions/generate-outfits` → Gemini 3.5 Flash-Lite (repli 3.1 Flash-Lite, quota séparé).
  Règles du styliste, résumé du profil et contrôle qualité : `supabase/functions/_shared/outfits.ts` ; toute tenue
  incomplète, avec une pièce inventée, inadaptée à la météo ou avec un contresens (escarpins + jogging) est refusée.
  Le modèle propose 4 tenues ; s'il en reste moins de 3 valides, seconde chance en lui disant pourquoi
  (`_shared/compose.ts`).
- Cache : même humeur le même jour → mêmes looks (aucun coût). Plafond : 4 générations par jour et par personne.
- « Pas pour moi » → statut `disliked`, rappelé à l'IA les jours suivants. Pièces portées depuis moins de 3 jours
  mises de côté (sauf petite garde-robe).
- **Looks du matin** : `supabase/functions/morning-looks`, appelée toutes les 15 min par pg_cron (migration 0004),
  prépare les looks (humeur libre, météo de la ville) dans les 45 min avant l'heure de notification de chacun.
  À l'ouverture, l'appli les reçoit instantanément (cache). Cœur commun : `_shared/generate.ts`.
- **Notification du matin** : l'appli envoie son jeton Expo (profiles.push_token) ; morning-looks envoie à l'heure
  choisie « Ton look du jour : <nom> » via le service push gratuit d'Expo (une fois par jour, profiles.last_push_on ;
  jeton oublié si le téléphone est désinscrit). Sans jeton (démo) : rappel local programmé sur le téléphone.
- **Secours** : moteur par règles du téléphone (`src/lib/outfitEngine.ts`), utilisé en démo, hors ligne, si l'IA
  échoue ou dépasse 15 s.
- **Banc d'essai** : `NODE_USE_ENV_PROXY=1 node --experimental-strip-types scripts/looks-lab/run.ts`
  (16 profils dans `scripts/looks-lab/wardrobes.ts`). **Test de bout en bout** : `scripts/e2e/run.sh <photo.jpg>`
  (compte temporaire créé en SQL puis supprimé par delete-account).
- **Coût** : chaque appel est tracé dans `events` (`name = 'ai_call'`, modèle, jetons, coût en €).

### Résultats des tests (2026-11-23, voir docs/JOURNAL.md)

| Configuration | Profils avec 3 looks | Erreurs | Coût / génération | Durée |
|---|---|---|---|---|
| 3.5 Flash (réflexion basse) | 9/16 (souvent « saturé ») | 7/16 | 0,27 c€ (jusqu'à 0,8) | 5,4 s |
| 3.5 Flash-Lite seul, 3 tenues | ~11/16 | 0 | 0,10 c€ | 1,6 s |
| **3.5 Flash-Lite + seconde chance (retenu à la demande)** | **15/16** | **0** | **0,11 c€** | **1,9 s** |
| 3.5 Flash, offre payante (2026-11-23 soir) | 15/16 | 0 | 0,87 c€ | 4,5 s |

**Choix final (offre payante)** : looks du matin préparés par morning-looks avec **Flash** (meilleur œil :
superpositions, contresens évités, personne n'attend) ; changements d'humeur dans la journée avec **Flash-Lite**
(rapide). Réglable sans redéployer le code via les secrets GEMINI_MORNING_MODELS / GEMINI_OUTFIT_MODELS.
Coût estimé ≈ 0,30 €/utilisateur actif/mois.

Offre gratuite : Flash limité à 20 requêtes/jour (redirigé vers 3.6 Flash), Flash-Lite à 15/minute.
Coût estimé par utilisateur actif : ~0,05 €/mois de looks + ~0,03 € de photos le premier mois → bien sous 0,50 €.
Avant la bêta : passer à l'offre payante de Gemini (les données de l'offre gratuite peuvent servir à Google ;
photos personnelles = RGPD), puis retester Flash, plus fin sur le style.

## Photos et détourage

**Ajout de plusieurs photos** (`src/state/drafts.ts`, écran `app/ajout.tsx`) : jusqu'à 10 photos, une pièce par photo. Chaque photo est
allégée, copiée dans un dossier durable du téléphone (`src/lib/draftPhotos.ts`), envoyée puis analysée, trois à la fois. Chaque étape est
enregistrée : une photo ratée se réessaie seule (sans renvoyer la photo), et l'ajout reprend si l'appli est fermée. La fiche
(`src/components/GarmentFields.tsx`) est la même à l'ajout et dans la garde-robe. Manches, longueur, décolleté et transparence sont remplis
dans la même analyse : vide = pas renseigné (jamais deviné), « unknown » = la personne a répondu « Je ne sais pas ».
Coût mesuré : 0,89 centime pour 10 photos.

`analyze-garment` : la photo part dans le bucket privé, puis Gemini 3.5 Flash-Lite renvoie type, couleur (liste
fixe + teinte réelle), coupe, matière, motif, saisons, chaleur, formalité. L'utilisateur valide ou corrige.

**Détourage — décision** : sur le téléphone, gratuit (iOS Vision « détourer le sujet », Android ML Kit Subject
Segmentation), via un module natif quand on passera aux builds de développement (étape 9) : impossible dans Expo
Go. Les modèles d'image de Gemini sont payants (refusés sur l'offre gratuite) et remove.bg coûte ~0,20 € l'image.
En attendant, la photo recadrée carrée sert d'image.

Les images des duels seront **générées par IA** à partir des `imagePrompt` (aucune photo Pinterest ni personne
réelle) : nécessite l'offre payante de Gemini (~0,04 € l'image, ~2 € pour les 40 images).

## Données et RGPD

- Toutes les tables ont la sécurité par ligne (RLS) : chacun ne voit que ses données.
- Photos dans un bucket privé, rangées par utilisateur.
- Suppression du compte = suppression en cascade de toutes les données.
- Table `events` pour les indicateurs de l'exit (rétention, conversion, abandon par étape).

## Prochaines étapes techniques

1. Créer le projet Supabase, exécuter `supabase/migrations/0001_init.sql`, remplir `.env`.
2. Brancher l'authentification (e-mail, Apple, Google) sur l'écran d'accueil.
3. Synchroniser `src/state/AppStore.tsx` avec Supabase.
4. ~~Choisir l'IA, brancher `generate-outfits` et l'analyse des photos~~ (fait).
5. Notifications du matin (Expo Notifications).
6. RevenueCat.
