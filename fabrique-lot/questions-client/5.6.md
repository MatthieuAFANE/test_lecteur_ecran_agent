# Critère 5.6 — questions avant audit

> Pour chaque tableau de données, chaque en-tête de colonne et chaque en-tête de ligne sont-ils correctement déclarés ?

## Ce que l'audit fait sans le client

- Inventorier les grilles accessibles, rejouer les états et reconstruire les cellules, portées et relations avec le DOM, les captures et les aides publiques.
- Relever les balises et les rôles et exploiter les mesures de restitution disponibles. Réutiliser les faits déjà établis pour la même occurrence, version et situation.

## Ce qui demande le client

| Situation | Tag sans réponse |
|---|---|
| Relation de données encore ambiguë | `5.6.x-AV-USAGE_TABLEAU` |
| Fonction, axe, portée ou relation d’en-têtes encore ambiguë | `5.6.1` à `5.6.3-AV-PORTEE_ENTETE` ou `5.6.4-AV-RELATIONS_ENTETES` |
| Fait de grille décisif dans un état attesté inaccessible | `5.6.x-AV-ETAT_TABLEAU` ou AV du déclencheur lié |
| Fait de grille décisif dans un cadre toujours illisible | `5.6.x-AV-CONTENU_CADRE` |
| Base spécifique décisive et non documentée | `5.6.x-AV-BASE_REFERENCE` |

## Questions

### Q-5.6-01 — Usage de la grille

- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), après examen des indices et réutilisation des réponses sur la même grille, notamment Q-5.3-01 et Q-5.1-01.
- **Information** : `relations_cellules_tableau`
- **Pour** : contenu
- **Question** : Pour les cellules repérées dans {élément}, quelles données vos visiteurs lisent-ils ensemble en suivant les lignes ou les colonnes ? Si la grille sert à placer des blocs, indiquez les zones concernées.
- **Réponse** : `[relation]` données liées et repères · `[disposition]` blocs disposés avec repères · `[mixte]` zones de chaque usage · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[relation]` chaque tarif se lit avec la période en colonne » · « `[mixte]` les horaires sont regroupés à gauche, le bloc d’aide est à droite »
- **Ce que ça ferme** : `5.6.x-AV-USAGE_TABLEAU` pour les sous-tests concernés.
- **Effet sur la preuve** : une qualification fondée sur la seule réponse est `declaratif`. Voir la règle de recoupement de la section 5 de `PROCESS.md` pour toutes les questions.
- **Résolution** : rejugement. `[relation]` qualifie la grille de données après recoupement. `[mixte]` borne sa partie de données. `[disposition]` conduit à `5.6.x-NA-SANS_TABLEAU_DONNEES` sur le candidat si l’usage est établi. `[nsp]` maintient l’AV.
- **Si « Je ne sais pas »** : conserver `5.6.x-AV-USAGE_TABLEAU` sur les branches décisives.
- **Pourquoi la machine ne peut pas le trouver** : le rendu, la structure et les guides consultables laissent plusieurs lectures métier pour les cellules repérées.
- **Passage officiel** : « Cette balise permet de structurer des informations en lignes et en colonnes via des cellules de données et des cellules d’en-têtes. »

### Q-5.6-02 — Fonction et relations de la cellule

- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), pour le seul fait qui manque après les mesures, les aides et les réponses réutilisables, notamment le volet en-tête de Q-5.1-01.
- **Information** : `relations_cellules_tableau`
- **Pour** : contenu
- **Question** : Dans {élément}, la cellule repérée sert-elle d’intitulé ? Si oui, indiquez chaque axe concerné et les cellules qu’elle qualifie. Si nous cherchons les intitulés qui qualifient cette cellule, repérez-les, même si la cellule sert elle-même d’intitulé.
- **Réponse** : `[entete]` intitulé, axe ou axes et cellules couvertes · `[donnee]` valeur sans fonction d’intitulé · `[liens]` intitulés qui qualifient la cellule, avec leurs repères ou indication qu’il n’y en a aucun · `[nsp]` je ne sais pas. `[liens]` peut compléter les deux premiers codes.
- **Exemples proposés** : « `[entete]` C2 intitule C4 à C8 » · « `[liens]` la valeur en D8 se lit avec les intitulés de B8 et D2 »
- **Ce que ça ferme** : `AV-PORTEE_ENTETE` ou `AV-RELATIONS_ENTETES` sur les sous-tests concernés.
- **Effet sur la preuve** : un repère vérifié permet un constat. Un lien établi par la seule explication rend le verdict qui en dépend `declaratif`.
- **Résolution** : rejugement. `[entete]` fait recalculer la portée pour chaque axe et le décompte des cellules concernées. `[donnee]` écarte la fonction d’en-tête de la cellule repérée. `[liens]` fait recompter ses intitulés. `[nsp]` maintient le tag du fait demandé.
- **Si « Je ne sais pas »** : conserver `5.6.1-AV-PORTEE_ENTETE`, `5.6.2-AV-PORTEE_ENTETE`, `5.6.3-AV-PORTEE_ENTETE` ou `5.6.4-AV-RELATIONS_ENTETES` selon le fait.
- **Pourquoi la machine ne peut pas le trouver** : après les comparaisons de grille, la fonction d’un libellé métier ou ses destinataires restent ambigus pour la cellule indiquée.
- **Passage officiel** : « qui sert d’intitulé pour la totalité ou une partie des cellules de la colonne ou de la ligne » · « chaque cellule associée à plusieurs en-têtes »

### Q-5.6-03 — Fait de grille dans un état inaccessible

- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), pour une grille ou portion précise attestée, après traitement des scénarios, hors cadre illisible et hors déclencheur d’exploration plus précis.
- **Information** : `tableau_etat_inaccessible`
- **Pour** : développeur
- **Question** : Dans {état et version}, que montre {grille ou portion repérée} pour {seul fait demandé} ? Si possible, joignez une capture ou l’extrait du HTML rendu dans cet état sur données fictives.
- **Réponse** : `[absent]` occurrence ou portion absente, avec repère · `[identique]` fait identique au témoin, avec repère de version · `[different]` fait précis ou pièce de cet état · `[impossible]` fait et pièce indisponibles, avec la raison · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[different]` l’intitulé B7 couvre trois lignes supplémentaires dans cette version » · « `[identique]` mêmes cellules propriétaires que dans le témoin joint de l’édition annuelle »
- **Ce que ça ferme** : `5.6.x-AV-ETAT_TABLEAU` pour le fait et la portion indiqués.
- **Effet sur la preuve** : constat limité aux faits établis par la pièce. Une identité ou une absence seulement déclarée est `declaratif`.
- **Résolution** : rejugement. `[absent]` ferme la piste de l’occurrence ou fait recalculer la grille si seule la portion manque. `[identique]` transfère uniquement le fait rattaché au témoin. `[different]` fait vérifier le fait fourni. `[impossible]` et `[nsp]` maintiennent l’AV.
- **Si « Je ne sais pas »** : conserver `5.6.x-AV-ETAT_TABLEAU` sur les sous-tests affectés.
- **Pourquoi la machine ne peut pas le trouver** : l’état ou la fenêtre attestée reste inaccessible après les essais autorisés. Le témoin accessible ne montre pas le fait demandé.
- **Passage officiel** : « Retrouver dans le document les tableaux de données » · « chaque cellule associée à plusieurs en-têtes »

### Q-5.6-04 — Détail de grille après un scénario non rejouable

- **Quand** : par élément (complément de E-01 à E-12 ou E-16 : lien vérifié, scénario traité, rejeu impossible ou sans effet observable, grille ou portion précise attestée et fait décisif encore manquant).
- **Information** : `tableau_etat_inaccessible`
- **Pour** : développeur
- **Question** : Pour le tableau {repère} du résultat déjà décrit, pouvez-vous documenter {seul point manquant sur la balise, la portée ou les liens de la cellule} ? Un extrait du HTML rendu ou une capture sur données fictives suffit s’il montre ce point.
- **Réponse** : `[identique]` fait identique au témoin avec sa version · `[different]` fait précis ou pièce de l’état · `[impossible]` fait et pièce indisponibles avec la raison · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[different]` la cellule liée à ces deux intitulés est rendue avec le rôle `cell`, voici son fragment » · « `[identique]` même balise propriétaire que la cellule entourée du témoin »
- **Ce que ça ferme** : le tag AV du sous-test concerné associé au déclencheur E-01 à E-12 ou E-16, pour le fait résiduel de cet élément.
- **Effet sur la preuve** : une pièce exacte permet un constat sur le fait qu’elle montre. Une réponse seule donne un verdict `declaratif` si elle suffit à l’établir.
- **Résolution** : rejugement. `[identique]` rapproche le seul fait demandé du témoin exact. `[different]` fournit le fait à vérifier. `[impossible]` et `[nsp]` maintiennent l’AV du déclencheur.
- **Si « Je ne sais pas »** : conserver le tag du déclencheur sur les sous-tests encore affectés.
- **Pourquoi la machine ne peut pas le trouver** : le résultat général est déjà renseigné. Le rejeu, les sources et les témoins accessibles n’ont pas livré le détail décisif.
- **Passage officiel** : « qui sert d’intitulé pour la totalité ou une partie des cellules de la colonne ou de la ligne » · « chaque cellule associée à plusieurs en-têtes »

### Q-5.6-05 — Fait de grille dans un cadre illisible

- **Quand** : par élément (complément de E-14 : lien vérifié et blocage maintenu après traitement de la réponse et rejeu éventuel, avec un fait de grille encore décisif).
- **Information** : `nature_contenu_cadre`
- **Pour** : développeur
- **Question** : Dans le document du cadre {repère et version}, pouvez-vous montrer {seul fait manquant sur la grille signalée ou la cellule repérée} ? Joignez si possible une capture et le fragment du HTML rendu sur données fictives.
- **Réponse** : `[sans_tableau]` grille signalée absente ou simple disposition, avec repère · `[tableau]` présence et détail demandé sur l’usage, la balise, le rôle, la portée ou les intitulés liés · `[impossible]` fait ou pièce indisponible avec la raison · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[tableau]` l’intitulé repéré couvre les lignes 3 à 5, voir l’extrait » · « `[sans_tableau]` ce panneau présente seulement du texte de confirmation »
- **Ce que ça ferme** : `5.6.x-AV-CONTENU_CADRE` pour le fait indiqué.
- **Effet sur la preuve** : la pièce établit les seuls faits qu’elle montre. Un verdict qui dépend de la seule réponse est `declaratif`.
- **Résolution** : rejugement. `[sans_tableau]` ferme la piste de cette grille après recoupement. `[tableau]` lance le contrôle du seul détail et de ses implications. `[impossible]` et `[nsp]` maintiennent l’AV. Un accès fourni permet de reprendre E-14.
- **Si « Je ne sais pas »** : conserver `5.6.x-AV-CONTENU_CADRE` sur les sous-tests qui dépendent du fait manquant.
- **Pourquoi la machine ne peut pas le trouver** : la lecture du document a échoué et E-14 n’a pas donné de rendu exploitable. Les données disponibles sur le cadre ne suffisent pas à établir le fait demandé.
- **Passage officiel** : « Retrouver dans le document les tableaux de données » · « chaque cellule associée à plusieurs en-têtes »

### Q-5.6-06 — Base de référence spécifique

- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), quand une base spécifique signalée reste inconnue après lecture et réutilisation de `base_reference_ta`, et qu’une voie ARIA en dépend.
- **Information** : `base_reference_ta`
- **Pour** : développeur
- **Question** : Pour le service qui contient {élément}, quelle est la base de référence applicable ? Si elle est spécifique, donnez les combinaisons applicables, leurs versions et le document qui en précise le périmètre.
- **Réponse** : `[rgaa]` base RGAA 4.1.2 · `[specifique]` liste des systèmes, navigateurs et technologies d’assistance, versions et périmètre · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[rgaa]` la base RGAA 4.1.2 s’applique au service » · « `[specifique]` le dossier joint liste les combinaisons et versions autorisées pour l’intranet »
- **Ce que ça ferme** : `5.6.x-AV-BASE_REFERENCE` sur les occurrences couvertes par la réponse.
- **Effet sur la preuve** : fixe les configurations à mesurer. La restitution mesurée est `constate`.
- **Résolution** : rejeu. `[rgaa]` programme les essais de la base RGAA applicable. `[specifique]` programme les essais des combinaisons établies. Une mesure décisive indisponible dans une base connue relève d’`AV-HORS_OUTIL`. `[nsp]` maintient l’AV de base.
- **Si « Je ne sais pas »** : conserver `5.6.x-AV-BASE_REFERENCE` pour les voies décisives concernées.
- **Pourquoi la machine ne peut pas le trouver** : le dossier consultable signale une configuration spécifique sans livrer les combinaisons qui s’appliquent à ce service.
- **Passage officiel** : « dans les différentes combinaisons prévues dans l’environnement de test »

## Couverture

`5.6.x` désigne chacun des sous-tests concernés.

| Point à couvrir | Origine | Questions | Si aucune question |
|---|---|---|---|
| Usage de la grille (`5.6.1-AV-USAGE_TABLEAU`, `5.6.2-AV-USAGE_TABLEAU`, `5.6.3-AV-USAGE_TABLEAU`, `5.6.4-AV-USAGE_TABLEAU`) | `PROCESS.md` section 5, `AGENT_INCERTAIN` | Q-5.6-01 | Réutiliser les volets établis de `relations_cellules_tableau`. |
| Fonction, axe, portée ou liens métier (`5.6.1-AV-PORTEE_ENTETE`, `5.6.2-AV-PORTEE_ENTETE`, `5.6.3-AV-PORTEE_ENTETE`, `5.6.4-AV-RELATIONS_ENTETES`) | `PROCESS.md` section 5, `AGENT_INCERTAIN` | Q-5.6-02 | Réutiliser les volets établis de `relations_cellules_tableau`. |
| Occurrence ou portion attestée indisponible, hors cadre illisible (`5.6.1-AV-ETAT_TABLEAU`, `5.6.2-AV-ETAT_TABLEAU`, `5.6.3-AV-ETAT_TABLEAU`, `5.6.4-AV-ETAT_TABLEAU` en l’absence de déclencheur plus précis) | `PROCESS.md` section 5, `AGENT_INCERTAIN` | Q-5.6-03 ou Q-5.6-04 selon le déclencheur | Utiliser le rejeu et les faits réutilisables en premier. |
| `INPUT_LISTENERS` | `collecte.json`, tag suffixé du code | E-01 | Q-5.6-04 uniquement pour le fait résiduel. |
| `SENSITIVE_CONTROLS` | idem | E-02 | Même condition. |
| `UNEXPLORED_CONTROLS` | idem | E-03 | Même condition. |
| `TIMER_PENDING` | idem | E-04 | Même condition. |
| `INTERVAL_UNOBSERVED` | idem | E-05 | Même condition. |
| `IO_NOT_INTERSECTED` | idem | E-06 | Même condition. |
| `UNEXECUTED_CODE` | idem | E-07 | Même condition. |
| `UNLOADED_CHUNK_CODE` | idem | E-08 | Même condition. |
| `TEMPLATE_NOT_OBSERVED` | idem | E-09 | Même condition. |
| `CSP_ORIGIN_NOT_OBSERVED` | idem | E-10 | Même condition. |
| `VARY_USER_AGENT` | idem | E-11 | Même condition. |
| `DECLARED_ELEMENT_NOT_FOUND` | idem | E-12 | Même condition. |
| `DECLARATION_CONTREDITE` | idem | E-13 | E-13 demande déjà la situation réelle. |
| `FRAME_CONTENT_UNAVAILABLE`, puis `CONTENU_CADRE` | `collecte.json`, `tags.json` | E-14, puis Q-5.6-05 | Le complément attend un fait de grille décisif. |
| `INTERACTIVE_CANVAS` | `collecte.json`, tag suffixé du code | E-16 | Q-5.6-04 uniquement pour le fait résiduel. |
| `BASE_REFERENCE` | `PROCESS.md` section 5, `AGENT_INCERTAIN` | Q-5.6-06 | Réutiliser la base déjà établie. |
| `AV-HORS_OUTIL` | Tags communs | — | Une limite de mesure dans une configuration connue se traite par l’audit. |
| `AV-DECLARATION_MANQUANTE`, `AV-ETAT_INACCESSIBLE`, `AV-BRANCHE_NON_EXPLOREE` | Tags communs | Question répertoriée selon la cause | Préférer le tag spécifique quand il s’applique. |
| Périmètre, variantes, protection, accès, recette et données de test | Socle commun | S-03, S-05, S-10 à S-15 | Aucun inventaire général supplémentaire. L’origine tierce seule ne déclenche aucune question propre à 5.6. |
