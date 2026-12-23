# Contrôler vraiment la couverture (étape 1 faite le 23 décembre, contrôle des looks pas encore codé)

À faire avant la bêta. Aujourd'hui, l'IA reçoit les préférences comme consigne, mais rien ne vérifie le look qu'elle
renvoie : la fiche d'un vêtement ne dit ni la longueur des manches, ni la longueur du bas, ni la forme du col.

## 1. Ajouter quatre informations à la fiche du vêtement

| Information | Pour quelles pièces | Valeurs |
|---|---|---|
| Manches | hauts, robes, vestes | sans manches, courtes, mi-longues, longues |
| Longueur | bas, robes | au-dessus du genou, genou, mollet, cheville |
| Décolleté | hauts, robes | montant, ras du cou, léger, profond |
| Transparent | hauts, bas, robes | oui, non |

La coupe (ajusté, droit, ample, oversize) existe déjà et sert pour « Tenues amples ».

- L'IA les remplit en même temps que l'analyse de la photo : pas d'appel supplémentaire.
- La personne peut les corriger sur la fiche. Une valeur dont l'IA doute reste « à vérifier », jamais devinée.
- Ces champs ne sont montrés en évidence qu'aux personnes qui ont une préférence de couverture.

## 2. Compléter les vêtements déjà ajoutés

Une seule analyse par vêtement déjà en photo, pour les comptes qui ont une préférence de couverture et ont donné leur accord.
Les autres vêtements se complètent quand on ouvre leur fiche. Rien de ce que la personne a corrigé n'est écrasé.

## 3. Vérifier chaque look avant de l'afficher

| Préférence | Le look est accepté si |
|---|---|
| Épaules couvertes | au moins une pièce du haut a des manches courtes ou plus longues, et n'est pas transparente |
| Jambes couvertes | le bas ou la robe descend à la cheville (ou au mollet si la personne a choisi cette option) |
| Pas de décolleté | la pièce du haut est montante ou ras du cou, ou portée sur une pièce qui l'est |
| Tenues amples | aucune pièce visible n'est ajustée |
| Je porte le voile | un voile de la garde-robe est dans le look |

- Le contrôle est fait par des règles fixes, pas par l'IA. Même contrôle pour les looks de l'IA et pour les looks de secours.
- Les superpositions comptent : une robe sans manches sur un haut à manches longues passe. Une veste ne compte pas, car on l'enlève.
- Un look refusé est recomposé une fois. S'il reste moins de 3 looks, on en montre moins.
- Information inconnue : le look n'est pas proposé, et l'appli demande de compléter la fiche (« Manches de ta blouse ? »).
- Garde-robe insuffisante : on le dit et on indique la pièce qui manque, au lieu de montrer un look qui ne respecte pas la préférence.

## 4. Ce qu'on pourra promettre ensuite

« On vérifie chaque look avec les informations de tes fiches. » Pas « garanti » : une fiche fausse donne un contrôle faux.

## Ordre de travail

1. Champs de la fiche, analyse photo et correction à la main (déjà utile seul).
2. Contrôle des looks, avec des garde-robes d'essai où chaque règle doit refuser les mauvais looks.
3. Vêtements existants, puis nouvelle phrase dans l'appli et la politique de confidentialité.

Coût : quelques mots de plus par photo analysée, et une seconde composition de temps en temps (environ 0,1 centime).

## Décidé par le fondateur (23 décembre 2026)

- « Jambes couvertes » veut dire **jusqu'à la cheville** par défaut, avec une option « mollet ».
- Les anciens vêtements ne sont **pas analysés sans son accord**. Il y en a 12, tous avec photo, dont 10 concernés (4 hauts,
  3 bas, 3 vestes ; les 2 paires de chaussures n'ont pas ces informations). Coût estimé : 0,9 centime, une seule fois.
- L'étape 1 est faite : champs de la fiche, remplis dans la même analyse, corrigeables, « Je ne sais pas » possible.
  Les étapes 2 et 3 attendent son accord.
