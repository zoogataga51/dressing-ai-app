/**
 * Textes juridiques affichés dans l'appli (Profil, paywall) et exportés en Markdown pour le site
 * (scripts/export-legal.ts → docs/legal/). Rédigés pour la France (RGPD, Code de la consommation).
 *
 * Version bêta (non commerciale) : éditeur non professionnel, adresse communiquée à l'hébergeur seulement
 * (art. 6-III-2 de la loi pour la confiance dans l'économie numérique).
 * ⚠️ AVANT LA VENTE : ajouter l'adresse (ou une domiciliation), le SIRET de la micro-entreprise et le médiateur de
 * la consommation ; repasser l'éditeur en professionnel. À faire relire si possible.
 */

export type LegalDoc = { id: 'cgu' | 'confidentialite'; title: string; updated: string; sections: { title: string; body: string[] }[] };

const EDITOR = 'Muhammed Delikaya (éditeur non professionnel ; coordonnées communiquées à l’hébergeur)';
const HOST = 'OVH SAS, 2 rue Kellermann, 59100 Roubaix (site dressingai.fr) ; Supabase Inc., serveurs situés dans l’Union européenne (données de l’appli)';
const CONTACT = 'contact@dressingai.fr';

export const PRIVACY: LegalDoc = {
  id: 'confidentialite',
  title: 'Politique de confidentialité',
  updated: '23 décembre 2026',
  sections: [
    { title: 'En bref', body: [
      'Tes données servent à une seule chose : composer tes looks. On ne les vend pas, on ne fait pas de publicité, et tu peux tout effacer en un geste depuis le Profil.',
    ] },
    { title: 'Qui est responsable de tes données ?', body: [
      `Dressing AI est édité par ${EDITOR}. Pour toute question sur tes données : ${CONTACT}.`,
    ] },
    { title: 'Ce qu’on collecte', body: [
      '- Ton compte : ton adresse e-mail (pour la connexion par code).',
      '- Ton profil de style : prénom, ville, réponses au questionnaire (à l’inscription et dans le Profil) et choix des duels de looks.',
      '- Ta garde-robe : les photos de tes vêtements et leur description (type, couleur, coupe, matière, saison, manches, longueur, décolleté, transparence).',
      '- Ton utilisation : looks proposés, portés ou refusés, humeur choisie, et des statistiques d’usage (ouverture de l’appli, étapes de l’inscription).',
      '- Ton abonnement : son statut et sa date de fin. Le paiement lui-même est géré par Apple ou Google : on ne voit jamais ta carte bancaire.',
    ] },
    { title: 'Données sensibles', body: [
      'La question « Y a-t-il des parties du corps que tu préfères couvrir ? » est facultative. Certaines réponses, surtout « Je porte le voile », peuvent révéler tes convictions religieuses. Tu peux passer la question ou choisir « Je préfère ne pas répondre ».',
      'Si tu réponds, on te demande un accord explicite, avec une case à cocher, et on garde la date de cet accord. Tes réponses servent uniquement à composer tes looks : elles sont enregistrées dans ton compte et transmises à l’IA Gemini de Google, qui compose les tenues. Sans ton accord, elles ne sont pas utilisées et ne sont pas transmises à l’IA.',
      'L’IA reçoit tes préférences comme une consigne, mais elle peut se tromper : on ne garantit pas encore qu’elles soient respectées dans chaque look. Vérifie la tenue avant de la porter.',
      'Tu peux changer d’avis à tout moment dans Profil > Affiner mes looks > Zones à couvrir : modifier ta réponse, ou l’effacer. L’effacer retire aussi ton accord, et l’IA ne la reçoit plus pour tes prochains looks.',
      'Si tu avais déjà répondu avant le 23 décembre 2026, ta réponse est gardée mais mise en pause : elle n’est plus utilisée tant que tu n’as pas donné cet accord dans l’appli.',
      'Le style « Mode couvrante », déduit des duels de looks, est un goût vestimentaire : on n’en déduit rien sur tes convictions.',
    ] },
    { title: 'Pourquoi, et sur quelle base', body: [
      '- Fournir le service (compte, garde-robe, looks du jour, abonnement) : exécution du contrat.',
      '- Tenir compte de tes préférences sensibles (zones du corps à couvrir, voile) : ton consentement explicite, que tu peux retirer à tout moment.',
      '- La notification du matin : ton consentement (réglable dans les réglages du téléphone).',
      '- Améliorer l’appli et mesurer son fonctionnement (statistiques internes) : notre intérêt légitime.',
    ] },
    { title: 'L’intelligence artificielle', body: [
      'Pour reconnaître tes vêtements et composer tes looks, la photo d’un vêtement, ou la liste de ta garde-robe avec tes goûts, la météo, le jour de la semaine et ton humeur, est envoyée à l’IA Gemini de Google, via nos serveurs. Tes préférences sensibles n’en font partie que si tu as donné ton accord. Google agit comme sous-traitant : il ne réutilise pas ces données pour entraîner ses modèles. Ton prénom, ta clé de connexion et ton e-mail ne sont jamais envoyés à l’IA.',
      'Les looks sont des suggestions : c’est toujours toi qui choisis ce que tu portes.',
      'Conseil : photographie tes vêtements seuls, sans personne dessus.',
    ] },
    { title: 'Qui y a accès', body: [
      'Personne d’autre que toi et nous. Nos prestataires techniques, liés par contrat, traitent les données uniquement pour notre compte :',
      '- Supabase (hébergement de la base de données et des photos, serveurs en Union européenne).',
      '- Google (IA Gemini, reconnaissance des vêtements et composition des looks).',
      '- RevenueCat, Apple et Google (gestion de l’abonnement).',
      '- Open-Meteo (météo : seul le nom de ta ville est envoyé).',
      'Certains de ces prestataires peuvent traiter des données hors de l’Union européenne ; ces transferts sont encadrés par les garanties prévues par le RGPD (clauses contractuelles types de la Commission européenne ou Data Privacy Framework).',
    ] },
    { title: 'Combien de temps', body: [
      '- Tant que ton compte existe. Si tu le supprimes, tout est effacé immédiatement : profil, vêtements, photos, historique.',
      '- Compte inactif pendant 2 ans : il est supprimé. Si tu as indiqué un e-mail, on te prévient 30 jours avant (il suffit d’ouvrir l’appli pour le garder).',
      '- Les statistiques d’usage sont anonymisées à la suppression du compte.',
    ] },
    { title: 'Tes droits', body: [
      'Tu peux accéder à tes données, les corriger, les effacer, en demander une copie (portabilité), t’opposer à un traitement, limiter son usage ou retirer ton consentement à tout moment.',
      `- Effacer ton compte : Profil > Supprimer mon compte.`,
      `- Pour tout le reste : écris à ${CONTACT}. Réponse sous un mois maximum.`,
      '- Si tu penses que tes droits ne sont pas respectés, tu peux saisir la CNIL (cnil.fr).',
    ] },
    { title: 'Âge minimum', body: [
      'Dressing AI s’adresse aux personnes de 15 ans et plus. En dessous, l’accord d’un parent est nécessaire.',
    ] },
    { title: 'Sécurité', body: [
      'Les échanges sont chiffrés. Chaque personne n’a accès qu’à ses propres données (règles de sécurité de la base), et les photos sont stockées dans un espace privé.',
    ] },
    { title: 'Modifications', body: [
      'Si cette politique change de façon importante, on te prévient dans l’appli avant que le changement s’applique.',
    ] },
  ],
};

export const TERMS: LegalDoc = {
  id: 'cgu',
  title: 'Conditions d’utilisation',
  updated: '22 décembre 2026',
  sections: [
    { title: 'Éditeur', body: [
      `Dressing AI est édité par ${EDITOR}. Contact : ${CONTACT}.`,
      `Hébergement : ${HOST}.`,
      'Pendant la bêta, l’appli est gratuite et proposée à titre non commercial.',
    ] },
    { title: 'Le service', body: [
      'Dressing AI propose chaque jour des tenues composées avec les vêtements que tu as ajoutés, en tenant compte de la météo, de ton humeur et de ton style. Les tenues sont des suggestions générées en partie par une intelligence artificielle : elles peuvent parfois être imparfaites.',
    ] },
    { title: 'Ton compte', body: [
      'Tu peux commencer sans donner d’adresse e-mail : ton compte est alors lié à ton téléphone, et tu risques de le perdre si tu te déconnectes, supprimes l’appli ou changes de téléphone. En ajoutant ton adresse e-mail depuis le Profil, tu peux le retrouver ; tu es alors responsable de l’accès à cette adresse. Un compte est personnel. Tu peux le supprimer à tout moment depuis le Profil.',
    ] },
    { title: 'Essai gratuit et abonnement', body: [
      '- Pendant la bêta, tout est gratuit, sans limite de durée et sans moyen de paiement. Les points suivants s’appliqueront à la sortie de l’appli ; tu en seras prévenu·e avant.',
      '- À l’inscription, tu profites de 7 jours d’essai gratuit, sans moyen de paiement.',
      '- Ensuite, les looks du jour nécessitent l’abonnement Premium : 6,99 € par mois ou 39,99 € par an (prix TTC en France, susceptibles d’évoluer : tu en serais prévenu·e).',
      '- Le paiement est réalisé par l’App Store (Apple) ou Google Play, selon leurs conditions. L’abonnement se renouvelle automatiquement, sauf résiliation au moins 24 heures avant la fin de la période en cours, dans les réglages de ton compte Apple ou Google.',
      '- Sans abonnement, tu gardes l’accès à ta garde-robe ; seuls les looks du jour s’arrêtent.',
      '- Codes promo : un code donne une réduction sur l’abonnement selon les conditions indiquées lors de son utilisation.',
    ] },
    { title: 'Droit de rétractation et remboursements', body: [
      'L’abonnement donne accès immédiatement au service. En le souscrivant pendant ou après l’essai, tu demandes son exécution immédiate et tu reconnais que ton droit de rétractation ne s’applique plus une fois le service commencé (article L221-28 du Code de la consommation). Les demandes de remboursement se font auprès d’Apple ou de Google, selon leurs règles.',
    ] },
    { title: 'Tes photos et tes contenus', body: [
      'Tes photos restent à toi. Tu nous autorises seulement à les stocker et à les analyser pour faire fonctionner le service, pendant la durée de ton compte. Tu t’engages à n’ajouter que des photos de vêtements, sans contenu illicite, et sans photographier d’autres personnes sans leur accord.',
    ] },
    { title: 'Bon usage', body: [
      'Il est interdit de détourner le service (tentative d’accès aux données d’autrui, extraction automatisée, revente, contournement de l’abonnement). En cas d’abus, le compte peut être suspendu après avertissement, sauf urgence.',
    ] },
    { title: 'Responsabilité', body: [
      'On fait de notre mieux pour que le service soit disponible et utile, sans pouvoir garantir l’absence de panne. Les conseils de style et la météo sont donnés à titre indicatif. Rien dans ces conditions ne limite les droits que la loi t’accorde en tant que consommateur.',
    ] },
    { title: 'Évolution des conditions', body: [
      'Ces conditions peuvent évoluer. En cas de changement important, tu en es informé·e dans l’appli au moins 30 jours avant ; tu peux alors résilier sans frais.',
    ] },
    { title: 'Litiges', body: [
      `Ces conditions sont soumises au droit français. En cas de souci, écris-nous d’abord à ${CONTACT} : on cherchera une solution ensemble. Dès l’ouverture des abonnements payants, tu pourras aussi recourir gratuitement à un médiateur de la consommation, dont les coordonnées figureront ici. À défaut d’accord, les tribunaux compétents sont ceux prévus par la loi.`,
    ] },
  ],
};

export const LEGAL_DOCS = { cgu: TERMS, confidentialite: PRIVACY } as const;
