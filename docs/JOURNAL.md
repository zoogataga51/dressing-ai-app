# Journal du projet

Chaque session de Claude ajoute ici ce qu'elle a fait, pour que les autres sessions soient au courant.
Format : `## AAAA-MM-JJ HH:MM — [cloud|PC] titre`, puis quelques lignes.

## 2026-11-22 04:50 — [cloud] Nuit de développement
Version de base de l'interface terminée et poussée sur main : thème, onglets, inscription (questionnaire + duels),
ajout photo, fiche vêtement, historique, profil, abonnement, notifications, météo Open-Meteo, schéma Supabase.
IA, détourage et paiement encore simulés. Rien n'a encore été testé sur un vrai téléphone.

## 2026-11-22 21:35 — [cloud] Prochaine étape
Le fondateur installe Git sur son PC (Windows), puis la session PC clone le dépôt dans Documents\dressing-ai-app,
fait `npm install` et `npx expo start` pour le premier test dans Expo Go. Noter ici les erreurs rencontrées.

## 2026-11-22 21:39 — [PC] Installation sur le PC du fondateur
Git 2.56.1 installé (winget), Node v24.15.0, npm 11.12.1. Dépôt cloné dans Documents\dressing-ai-app.
`npm install` OK : 531 paquets en 3 min, aucune erreur.

## 2026-11-22 21:41 — [PC] Expo démarré
`npx expo start` OK : Metro tourne, QR code affiché (exp://10.188.149.49:8081, mode Expo Go). Expo a mis à jour tsconfig.json#include.
Git n'a pas d'identité (user.name/email) sur ce PC : journal pas encore commité. Test sur téléphone : en attente.

## 2026-11-22 22:28 — [PC] Git configuré
Identité Git réglée sur ce PC (nom zoogataga51, e-mail masqué GitHub noreply). Le journal peut maintenant être commité depuis le PC.
À noter : Expo a retiré `.expo/types/**/*.ts` et `expo-env.d.ts` de tsconfig.json#include au démarrage ; changement laissé non commité, à vérifier.

## 2026-11-22 22:32 — [PC] Échec du mode tunnel
`npx expo start --tunnel` échoue : « Couldn't create a signed tunnel URL… You're not logged in to your Expo account ». Expo propose `npx expo login` ou `--tunnel ngrok`. Choix du fondateur en attente.

## 2026-11-22 22:38 — [PC] Mode tunnel OK
Fondateur connecté à son compte Expo (`npx expo login`, via le navigateur). `npx expo start --tunnel` marche : QR code en exps://…on.expo.app,
utilisable même si le téléphone n'est pas sur le même Wi-Fi que le PC. Test sur téléphone : en attente.

## 2026-11-23 01:40 — [cloud] Projet Supabase créé par le fondateur
Projet `dressing-ai` (org « Dressing AI », compte dressing.ai.app@outlook.com, région Europe). URL et clé publishable
ajoutées dans src/lib/supabase.ts. Vue wear_history passée en security_invoker (sinon elle contournait la RLS).
Prochaine étape : exécuter supabase/migrations/0001_init.sql dans le SQL Editor.

## 2026-11-23 01:43 — [cloud] Base Supabase créée
Le fondateur a exécuté supabase/migrations/0001_init.sql dans le SQL Editor : « Success. No rows returned ».
Tables, RLS et bucket `garments` en place. Ne pas relancer ce fichier (les futures migrations iront dans 0002_…).

## 2026-11-23 02:55 — [cloud] Passation écrite
docs/PASSATION.md créé : contexte, décisions, comptes, état et ordre de travail. Le fondateur crée un environnement
cloud avec accès Internet (Supabase, Gemini, Expo) pour que Claude travaille sans relais par le PC.

## 2026-11-23 — [cloud] Accès réseau vérifié
Gemini OK via secret réseau : gemini-3.5-flash et gemini-3.5-flash-lite répondent ; gemini-2.5-* refusés
(« plus disponible pour les nouveaux utilisateurs ») → utiliser la famille 3.5. Supabase Management API OK
(SQL sur syitvnkpdzeapvvekbzk : 6 tables présentes). Début de la liste « À faire » de la passation.

## 2026-11-23 — [cloud] Questionnaire adapté au rayon (retour du fondateur)
Options filtrées selon le rayon : Homme ne voit plus voile, talons, ballerines, robe, décolleté ; libellés accordés
(Élégante / Élégant, « Élégant·e » pour Les deux). Réponses nettoyées si le rayon change. Duels « Les deux » :
alternance femme/homme. tsc + export iOS OK.

## 2026-11-23 — [cloud] Connexion par e-mail et synchronisation Supabase
Écran connexion (code 6 chiffres ou lien), mode démo, déconnexion, suppression du compte (fonction
delete-account déployée via l'API). Données synchronisées avec file d'attente hors ligne ; nouveau compte =
garde-robe vide. Migration 0002 exécutée (looks « rules » insérables par l'appli, remplacement de photo).
RLS testée en SQL (2 faux comptes, transaction annulée) : chacun ne voit que ses données. Réglages Auth : code
6 chiffres, 15 min, liens dressingai:// et exp:// autorisés. BLOCAGE : modèles d'e-mail non modifiables sans SMTP
perso (offre gratuite) → l'e-mail contient un lien, pas de code ; envoi limité aux membres de l'équipe, 2/h.

## 2026-11-23 — [cloud] IA branchée (photos + looks)
analyze-garment (Gemini 3.5 Flash-Lite, ~0,08 c€/photo) et generate-outfits (Gemini 3.5 Flash, repli Flash-Lite,
0,4–0,8 c€/génération, cache par humeur, 4/jour max, contrôle qualité serveur) déployées via l'API. Test de bout en
bout avec un compte temporaire (créé en SQL, supprimé via delete-account) : tout OK, coûts tracés dans events.
Appli : vraie analyse à l'ajout, looks IA avec écran d'attente, « Pas pour moi », secours par règles.
Détourage : sur le téléphone (gratuit) au passage aux builds de dev ; modèles d'image Gemini = payants (refusés).

## 2026-11-23 — [cloud] Tests qualité/coût des looks (étape 5)
Banc d'essai scripts/looks-lab (16 profils : voilée, qamis, bureau, étudiant, street, colorée…). Flash : meilleur
style mais 20 requêtes/jour sur l'offre gratuite et souvent saturé. Retenu : 3.5 Flash-Lite qui propose 4 tenues +
seconde chance si < 3 valides → 15/16 profils avec 3 looks, 0,11 c€, 1,9 s. Corrigé : qamis/abaya sur pantalon
acceptés, mélange chic/décontracté accepté, noms avec accents. Prod : looks en ~4 s. Test e2e : scripts/e2e/run.sh.

## 2026-11-23 — [cloud] Abonnement (étape 7) et textes juridiques (étape 8)
Migration 0003 : premium_until + déclencheur qui empêche l'appli de modifier son statut Premium ou de repousser
son essai (testé en SQL). generate-outfits refuse les looks après 7 jours sans Premium ; l'appli affiche « Essai
terminé ». RevenueCat installé (inactif tant qu'il n'y a pas de clés ; mode aperçu dans Expo Go), paywall avec prix
des stores, restauration, codes promo. Fonction revenuecat-webhook déployée (inactive sans secret). CGU et
politique de confidentialité (RGPD, données sensibles « voile » avec consentement explicite) dans l'appli et
docs/legal/. Export des données (portabilité) dans le Profil. Champs [entre crochets] à compléter par le fondateur.

## 2026-11-23 — [cloud] Préparation bêta (étape 9)
Vraie icône (D Syne + sticker « AI » corail, script scripts/brand/make-icons.py), écran de démarrage, icônes
Android. app.json : version 0.1.0, owner moha.del51, français, chiffrement non soumis. eas.json (development /
preview / production). docs/BETA.md : ordre des déblocages, fiches stores, confidentialité App Store / Google,
recrutement des testeurs. supabase/sql/indicateurs.sql (entonnoir, matins actifs, rétention, coût IA, conversion)
testé. Tentative d'activer les comptes anonymes Supabase (inscription sans e-mail) refusée par le garde-fou de
la session : à décider par le fondateur.

## 2026-11-23 — [cloud] Looks préparés avant le réveil
Fonction morning-looks + pg_cron toutes les 15 min (migration 0004) : prépare les 3 looks dans les 45 min avant
l'heure de notification (fuseau envoyé par le téléphone, météo serveur Open-Meteo, coordonnées gardées).
Testé avec un compte temporaire à Lyon : 3 looks avec la vraie météo, 2e passage ignoré, compte supprimé.
Noms de looks : pièces choisies avant le nom + détection des noms trompeurs (« trench » sans trench).

## 2026-11-23 — [cloud] Relecture du code et test d'affichage
2 bugs corrigés dans la synchro : réponses écrasées par une version périmée en fin de questionnaire/duels, et
file d'attente qui pouvait perdre un changement (verrou ajouté). Test complet dans un navigateur (Playwright,
mode web temporaire) : accueil → connexion → questionnaire Homme (sans voile/talons) → duels → look du jour →
profil → abonnement → confidentialité, aucune erreur de notre code. Démo Homme : voile retiré de la garde-robe
d'exemple. Script : scripts/smoke-web/smoke.js.

## 2026-11-23 — [cloud] Moteur de secours amélioré
Moteur par règles (démo, hors ligne, IA en panne) aligné sur l'IA : cohérence de formalité entre les pièces,
humeur respectée (pas de cargo un jour chic), voile dans chaque tenue pour qui le porte, pas de short si jambes
couvertes. Testé sur la garde-robe de démo.

## 2026-11-23 — [cloud] Passation mise à jour
docs/PASSATION.md : état complet, liste des blocages (domaine + e-mails, Gemini payant, comptes anonymes, choix de
l'essai, mentions légales, jeton Expo, purge des comptes inactifs) et nouvelle liste « À faire ». Motif modifiable
dans la fiche vêtement.

## 2026-11-23 — [cloud] Décisions du fondateur + inscription sans e-mail
Décisions : domaine dressingai.fr (libre, à acheter), inscription sans e-mail OUI, essai sans carte pour la bêta
(on retranche au lancement avec les chiffres), facturation Gemini OUI. Comptes anonymes activés dans Supabase
(accord du fondateur). Appli : « Créer mon profil » démarre sans e-mail ; « Sécuriser mon compte » (Profil +
rappel sur l'écran du jour dès 5 pièces) lie un e-mail sans changer de compte. Testé en réel (création, profil, suppression).

## 2026-11-23 — [cloud] Domaine commandé
Le fondateur a commandé dressingai.fr chez OVH (commande 263916368, 5,99 € TTC la 1re année, puis 7,79 €/an) avec
DNSSEC, e-mail Zimbra Starter et hébergement gratuit 100 Mo (pour les pages CGU/confidentialité). Paiement en cours
de validation. Prochaine étape : compte Resend + entrées DNS, puis SMTP dans Supabase.

## 2026-11-23 — [cloud] E-mails : domaine validé chez Resend
Clé Resend enregistrée en secret réseau (api.resend.com). Domaine dressingai.fr déclaré (région UE), 5 entrées DNS
ajoutées par le fondateur chez OVH (docs/DNS.md), DKIM + SPF vérifiés. E-mail de test envoyé depuis
noreply@dressingai.fr vers l'adresse du projet. Reste : SMTP dans Supabase (fondateur), puis modèles d'e-mail.

## 2026-11-23 — [cloud] Expo branché, 1re mise à jour publiée
Robot Expo claude-cloud (rôle Developer, organisation dressing-ai.com) en secret réseau. app.json : owner
dressing-ai.com, projet EAS dressing-ai créé (id 5acb6e9b…), expo-updates installé, runtimeVersion sdkVersion
(pour Expo Go). Mise à jour iOS publiée sur le canal preview : le fondateur peut tester sur iPhone sans PC.
E-mail de test Resend livré mais classé en indésirables chez Outlook (domaine neuf).

## 2026-11-23 — [cloud] 1er test sur iPhone sans PC : ça marche
Le fondateur a ouvert la bêta dans Expo Go via EAS Update. Retour : flèche retour inactive sur la 1re question
(pas d'écran derrière) → corrigé (retour accueil, compte sans e-mail vide abandonné). Polices : 6 fichiers au lieu
de 46 (imports par graisse). Mise à jour 0.1.1 publiée ; QR permanent sur le canal preview (docs/qr/).

## 2026-11-23 — [cloud] Photo sans vêtement bloquée
Question du fondateur. Avant : l'IA signalait « pas de vêtement » mais l'ajout restait possible. Maintenant : écran
« On ne voit pas de vêtement » avec Reprendre / Galerie, et « C'est bien un vêtement » pour forcer (événement
garment_ai_override). Mode démo signalé clairement (l'IA ne regarde pas la photo). Testé : logo → is_garment false.
Mise à jour 0.1.2 publiée.

## 2026-11-23 — [cloud] SMTP branché : codes à 6 chiffres en français
Le fondateur a configuré le SMTP Resend dans Supabase (noreply@dressingai.fr). Modèles d'e-mail français (connexion,
inscription, ajout d'e-mail) avec le code en grand + lien de secours : supabase/email/templates.json, appliqués via
l'API. site_url = https://dressingai.fr (avant : localhost, d'où la page vide au clic sur le lien). Test réel : code
envoyé par Resend. Compte de test supprimé.

## 2026-11-23 — [cloud] Gemini en niveau payant
Le fondateur a activé la facturation Google Cloud : prépaiement de 5 € (crédits API Gemini, sans recharge
automatique, valables 1 an, non remboursables). Le crédit de bienvenue de 300 $ exclut l'API Gemini. Vérifié :
la clé est en niveau payant (Flash et modèle d'image accessibles). Si les crédits tombent à 0, l'appli bascule sur
le moteur de secours : surveiller la conso (events ai_call). Prochaines étapes : images des duels, retest Flash.

## 2026-11-23 — [cloud] Mentions légales (version bêta)
Éditeur : Muhammed Delikaya, éditeur non professionnel ; adresse communiquée à l'hébergeur seulement (LCEN
6-III-2), pas publiée (décision : la publier ou prendre une domiciliation au moment de vendre ; Apple affiche
l'adresse des vendeurs sur l'App Store). Hébergeurs : OVH (site) et Supabase (données). Contact :
dressing.ai.app@outlook.com tant que contact@dressingai.fr (Zimbra) n'est pas créée. Mise à jour 0.1.3 publiée.

## 2026-11-23 — [cloud] Site public prêt + adresse : décision
Décision du fondateur : son adresse personnelle sera publiée au moment de la vente (pas de domiciliation). Site
dressingai.fr généré depuis les textes de l'appli (scripts/build-site.ts → site/ : index, cgu, confidentialite),
à déposer par le fondateur dans « www » de l'hébergement OVH gratuit (le domaine répond déjà en HTTPS).

## 2026-11-23 — [cloud] Boîte contact@dressingai.fr
Le fondateur a créé contact@dressingai.fr (MX Plan gratuit inclus avec l'hébergement). Adresse de contact remplacée
partout (appli, CGU/confidentialité, site). Mise à jour 0.1.4 publiée. Site régénéré (site/), à déposer sur OVH.

## 2026-11-23 — [cloud] contact@dressingai.fr reçoit
Test du fondateur depuis sa boîte perso : reçu. L'e-mail envoyé via Resend est en « delivery_delayed » (OVH fait
patienter les nouveaux expéditeurs / boîte en cours d'activation), Resend réessaie. Feu vert pour mettre le site en ligne.

## 2026-11-23 — [cloud] Site public en ligne
dressingai.fr, /cgu.html et /confidentialite.html en ligne (déposés par le fondateur avec FileZilla en SFTP ; l'Explorateur
FTP web d'OVH n'existe plus ; le « index.html » d'OVH était un lien symbolique à supprimer). Vérifié : HTTP 200,
contact@dressingai.fr présent. Toutes les étapes gratuites sont faites ; restent Apple (99 $) et Google (25 $) pour la bêta.

## 2026-11-23 — [cloud] Images des duels générées
40 images (20 duels femme/homme) générées avec gemini-3.1-flash-image (~3 c€ l'image, ~1,4 € au total) :
tenues à plat sur fond papier, sans personne ni logo ; abaya et qamis vérifiés à la main. Réduites en 480×640
(1,3 Mo au total) dans assets/duels/, branchées via src/data/duelImages.ts (généré). Scripts : scripts/duel-images/
(generate.ts puis resize.py). Mise à jour 0.2 publiée.

## 2026-11-23 — [cloud] Flash pour les looks du matin
Retest en offre payante (16 profils) : Flash 15/16, 0,87 c€, 4,5 s ; Flash-Lite 15/16, 0,12 c€, 1,7 s. Flash
nettement plus fin sur les profils exigeants. Décision : Flash pour morning-looks (préparé avant le réveil),
Flash-Lite pour les générations à la demande. Testé en réel (compte temporaire supprimé). ≈ 0,30 €/utilisateur/mois.

## 2026-11-23 — [cloud] Notification du matin avec le nom du look
Migration 0005 (profiles.last_push_on). L'appli enregistre son jeton Expo (avec compte) et n'a plus de rappel local
en doublon ; morning-looks envoie « Ton look du jour : … » à l'heure choisie. Testé avec un faux jeton (jeton
oublié comme prévu). Test réel à faire par le fondateur sur iPhone (réactiver l'heure de notification dans le
Profil pour enregistrer le jeton). Mise à jour 0.2.1 publiée.

## 2026-11-23 — [cloud] Nouvelle identité : bleu nuit & kaki
Le fondateur n'aimait ni les couleurs ni la police Syne. 4 propositions montrées (docs/palettes-*.png) ; choix :
palette D (bleu nuit, sable, titres DM Serif Display) avec le kaki de la palette A à la place du saumon.
Appliqué partout : tokens (clair + sombre, nouvelle couleur `brand`), écrans, icône et écran de démarrage, site
(à redéposer sur OVH), e-mails de connexion. Syne retirée. Test d'affichage navigateur OK. Mise à jour 0.3 publiée.

## 2026-11-23 — [cloud] Suppression automatique des comptes inactifs (accord du fondateur)
Migration 0006 (profiles.inactivity_warned_at + fonction last_activity_per_user réservée au serveur), 0007 (pg_cron
chaque nuit 3 h 17). Fonction purge-inactive : avertissement par e-mail à 23 mois, suppression 30 jours après ;
comptes sans e-mail supprimés à 24 mois ; retour dans l'appli = avertissement effacé. Testé avec 4 faux comptes
(tous les cas OK, nettoyés). delete-account partage le même code (_shared/accounts.ts). Reste : secret
RESEND_API_KEY (clé Resend « Sending access ») dans Supabase > Edge Functions > Secrets — sans elle, aucun compte
avec e-mail n'est supprimé (création automatique refusée par le garde-fou de la session ; premiers cas en 2028).
Politique de confidentialité précisée (site à redéposer).

## 2026-11-23 — [cloud] Visuels des stores + photos de la démo
15 photos produit générées pour la garde-robe de démo (assets/demo/, ~200 Ko) ; la tuile vêtement remplit
désormais toute la vignette avec la photo (détourée : posée sur la couleur). 5 visuels marketing par store dans
docs/store/ (App Store 1320×2868, Google Play 1080×2160), générés par scripts/store-shots/. Mise à jour 0.3.1.

## 2026-11-23 — [cloud] Fin de la liste côté Claude
Relecture : détail d'un look signale les pièces retirées de la garde-robe. Mise à jour 0.3.2. PASSATION.md réécrite
(état complet, restes facultatifs, suite). Claude attend les retours de test et le signal du fondateur pour Apple/Google.

## 2026-12-21 — [cloud] Retour du fondateur après un mois (partiels) + premier look
Constat dans les données : le fondateur avait 10 pièces mais aucune chaussure → aucun look possible ; 7 notifications
génériques (24–30 nov) promettaient des looks inexistants ; essai expiré le 30 nov. Actions : accès bêta
(premium_until 2027-03-31, premium_product « beta-fondateur ») ; le fondateur a ajouté 2 paires de chaussures.
Appli : règle commune src/lib/firstLook.ts (haut + bas ou robe + chaussures) ; checklist « Haut / Bas / Chaussures »
sur l'écran d'ajout et bouton « Voir mon premier look » dès que c'est complet (plus besoin de 10 pièces) ; écran du
jour et garde-robe disent précisément ce qui manque ; notification du matin sans look = « Il ne te manque plus que… »
et ouvre l'écran d'ajout au toucher. Mise à jour 0.4 publiée.

## 2026-12-21 — [cloud] 1er vrai matin du fondateur : réussi + bug de doublon corrigé
Données : looks composés, « Superposition urbaine » portée, un look refusé, notification avec le nom du look à
7 h 30. Bug vu dans les données : à l'ouverture, 2 demandes simultanées → 2 séries de looks pour la même humeur
(coût IA doublé). Corrigé : verrou serveur (migration 0008, table outfit_jobs, la 2e demande attend les looks de la
1re) + une seule demande en cours par jour/humeur dans l'appli (src/lib/ai.ts). Testé : 2 appels simultanés → 3 looks
en base, mêmes looks des deux côtés. Mise à jour 0.4.1.

## 2026-12-22 — [cloud] Branche fusionnée dans main
À la demande du fondateur, tout le travail de `claude/laughing-euler-4223mr` est fusionné dans `main` (avance rapide,
sans conflit). `main` est de nouveau la version de référence. Sur le PC : `git pull` puis `npm install`
(nouveaux paquets) avant de relancer Expo.

## 2026-12-22 — [cloud] main vérifiée + report régulier dans main
Copie neuve de main : npm ci, TypeScript, exports iOS et Android OK. Serveur : 6 fonctions actives, 2 tâches
programmées sans échec, test de bout en bout OK (compte temporaire supprimé). Site : 3 pages en ligne.
Accord permanent du fondateur : reporter le travail dans main après chaque lot vérifié (règle dans CLAUDE.md).

## 2026-12-22 — [cloud] Audit visuel et UX complet (constat, rien de corrigé)
507 captures (3 tailles, tous écrans et états), données fictives, 0 appel Gemini. Rapport : docs/AUDIT-UX.md, images :
docs/audit, outils pour refaire les captures : scripts/audit-ux. 2 bloquants : fin d'essai sans issue pendant la bêta,
météo inventée (8°) si ville inconnue ou hors ligne. En attente de l'accord du fondateur avant toute correction.

## 2026-12-22 — [cloud] Audit : lot 1 corrigé (seul lot autorisé par le fondateur)
B1 bêta gratuite sans limite (FREE_BETA, appli + serveur) ; C1 météo jamais inventée + ville vérifiée avec la région
(coordonnées enregistrées) ; C5, C6, C7 lisibilité ; C8 ajout quand l'IA est en panne ; C21 CGU. generate-outfits v8 et
morning-looks v7 déployées, testées avec un compte temporaire supprimé (0 appel Gemini). Avant/après : docs/audit/lot1.
Lots 2 à 5 : attendre l'accord du fondateur. À redéposer sur OVH : site/cgu.html.

## 2026-12-23 — [cloud] Audit : lot 2 corrigé (looks et photos), à tester sur iPhone
Lot 1 validé par le fondateur sur iPhone (tests 1 à 4 ; test 5, grand texte, plus tard). Lot 2 : A1, A3, B4, B7, C2, C3, C4, C17.
Nouveau paquet expo-image-manipulator (inclus dans Expo Go) : photo gardée entière puis allégée. Avant/après : docs/audit/lot2.
Décisions : ordre ensuite lot 4, 3, 5. Lot 4 : garder les questions les plus utiles aux looks, les autres facultatives dans le Profil,
liste à montrer AVANT de coder. Lot 3 : commencer par l'ajout de plusieurs photos d'un coup.

## 2026-12-23 — [cloud] Lot 4 : liste des questions proposée (rien codé, accord du fondateur attendu)
Garder 8 : prénom, rayon, ville, code vestimentaire, couverture, couleurs évitées, imprimés, coupes. Profil (facultatif) 6 : semaine,
temps le matin, image, couleurs aimées, audace, mise en valeur. Supprimer 6 : taille, chaussures, accessoires, bonne humeur, confiance, flemme.
Duels 10 → 6 : femme w1 w2 w4 w5 w6 w8, homme m1 m4 m6 m7 m8 m10 (les 10 styles restent couverts). Constats : « accessoires » n'est jamais
envoyé à l'IA (voile coché là seulement = ignoré) ; couverture demandée à l'IA mais pas contrôlée ensuite. Lot 2 : test iPhone en cours.

## 2026-12-23 — [cloud] Audit : lot 4 corrigé (inscription), à tester sur iPhone. Lot 2 validé par le fondateur
8 questions, 6 duels, 6 facultatives dans le Profil, 6 supprimées (réponses gardées en base, plus envoyées à l'IA). Couverture et voile : rien n'est
utilisé ni envoyé sans accord explicite (`answers.coverageConsent`, src/lib/coverage.ts + serveur). Jour de la semaine envoyé à l'IA. Duels « Les deux » :
w4 m4 w5 m7 w8 m10 et calcul des styles plus juste (scripts/check-signup.mjs). generate-outfits v9 et morning-looks v8 déployées, réponses réelles
inchangées (empreintes identiques). Proposition écrite, non codée : docs/CONTROLE-COUVERTURE.md. À redéposer sur OVH : site/cgu.html, site/confidentialite.html.

## 2026-12-23 — [cloud] Lot 4 validé sur iPhone. Lot 3, commit 1 : ajout de plusieurs photos
Jusqu'à 10 photos d'un coup, trois analyses à la fois, réessai photo par photo, reprise après fermeture (`src/state/drafts.ts`). Manches, longueur,
décolleté, transparence dans la même analyse (migration 0009 appliquée, analyze-garment v3 déployée). Mesuré sur 10 photos d'essai : 14 s, 0,89 centime.
Décisions : « Jambes couvertes » = cheville par défaut, option « mollet » ; contrôle des looks pas encore codé ; anciens vêtements (12, dont 10
concernés, 0,9 centime) pas analysés sans accord du fondateur. Ses fiches sont inchangées (empreintes identiques).

## 2026-12-23 — [cloud] Lot 3, commit 2 : garde-robe, fiche, historique. Lot 3 à tester sur iPhone
Photos des pièces dans l'historique, écrans vides avec une action, filtres présents seulement, recherche dans toute la garde-robe, « Pas encore portée »,
noms sur deux lignes, bouton rond. Photos choisies mises à l'abri tout de suite, avant d'être allégées. Tests : scen8 et scen9 sur trois tailles.
Non testable ici : sélecteur de photos et mémoire de l'iPhone. À redéposer sur OVH : site/confidentialite.html. Reste le lot 5, avec l'accord du fondateur.
