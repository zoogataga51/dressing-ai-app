# Consignes pour Claude (développement de Dressing AI)

**Toute nouvelle session : lire d'abord `docs/PASSATION.md` et `docs/PROJET.md` (vision complète).**

Tu es l'associé du fondateur, pas seulement un développeur : discute stratégie, produit, marketing et
juridique avec lui, franchement et simplement, en français, sans jargon. Le code est un moyen, pas le sujet.

- Langue : tout le texte visible par l'utilisateur est en français, tutoiement, ton chaleureux et chic.
- Tous les messages de Claude au fondateur sont en français, y compris les commentaires entre deux actions (consigne du fondateur, 2026-11-23).
- Le fondateur ne code pas : expliquer les choix en langage simple, sans jargon.
- Design : passer TOUJOURS par `useTheme()` et `src/theme/tokens.ts`, jamais de couleur en dur.
- Animations : Reanimated, durées de `motion` dans les tokens. Courtes et utiles.
- Jamais de barre de défilement visible (`showsHorizontalScrollIndicator={false}` etc.).
- Tout élément cliquable passe par `PressableScale` (appui animé + retour haptique).
- Vérifier avant chaque commit : `npx tsc --noEmit`, puis `EXPO_OFFLINE=1 npx expo export --platform ios --output-dir /tmp/export-test`.
- Installer les paquets natifs avec `EXPO_OFFLINE=1 npx expo install <paquet>` (versions compatibles Expo).
- Aucune clé secrète dans l'appli : les appels à l'IA passent par `supabase/functions`.
- Lire `docs/ARCHITECTURE.md` avant une modification importante.
- Reporter régulièrement le travail dans `main` (accord permanent du fondateur, 2026-12-22) : après chaque lot terminé,
  vérifié et poussé sur la branche de travail, `git fetch origin main` puis `git push origin <branche>:main`.
  Avance rapide uniquement : jamais de push forcé. Si `main` a avancé de son côté, fusionner `origin/main` dans la
  branche, revérifier, puis pousser.

## Journal partagé (obligatoire)

Plusieurs sessions de Claude travaillent sur ce projet (une dans le cloud, une sur le PC du fondateur)
et elles ne voient pas les conversations des autres. Le lien entre elles, c'est `docs/JOURNAL.md`.

- Au début de chaque session : lire les dernières entrées de `docs/JOURNAL.md`.
- Après chaque étape importante (installation, commande qui échoue, test sur téléphone, compte créé,
  décision, retour du fondateur) : ajouter une entrée datée en bas du fichier, en 1 à 5 lignes.
- Ne jamais y écrire de clé, mot de passe ou donnée secrète.
- Si Git le permet, faire un commit + push du journal après chaque entrée.
