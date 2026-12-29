# Critère 10.8 — questions avant audit

> Pour chaque page web, les contenus cachés ont-ils vocation à être ignorés par les technologies d’assistance ?

## Ce que l'audit fait sans le client

- Inventorier les cinq motifs du glossaire, leurs responsables et les portions réellement concernées dans chaque état.
- Examiner l’affichage, l’exposition aux aides techniques, les transitions, les références, les copies, les fonctions et les arrière-plans de fenêtres modales.
- Essayer les commandes au clavier, par pointage, au toucher, au survol et au focus, puis examiner leur position et leur effet.
- Suivre les changements différés, les défilements et les repositionnements du focus.
- Vérifier les effets de la recherche native dans la page et de la navigation native par fragment avec `REVELATION_NATIVE`.
- Vérifier la restitution dans les configurations mesurables. Une mesure indisponible reste à vérifier.
- Recouper les déclarations et rejouer les scénarios autorisés avec des données fictives.

## Ce qui demande le client

| Situation | Tag sans réponse |
|---|---|
| Base spécifique d’aides techniques annoncée mais indéterminée | `10.8.1-AV-BASE_REFERENCE_TA` |
| Destination d’un contenu jamais révélé | `10.8.1-AV-VOCATION_INCONNUE` |
| Rôle d’un texte affiché sous aria-hidden ou d’un autre composant ambigu | `10.8.1-AV-ROLE_TEXTE_ARIA_HIDDEN`, `10.8.1-AV-AGENT_INCERTAIN` |
| Rôle d’un visuel ou d’un passage non graphique produit par les styles | `10.8.1-AV-NATURE_IMAGE`, `10.8.1-AV-ROLE_CONTENU_CSS` |
| Usage du cadre lui-même | `10.8.1-AV-ROLE_TECHNIQUE_CADRE` |
| Fin de séquence ou procédure métier inconnue | `10.8.1-AV-ETAT_FINAL_INCONNU`, `10.8.1-AV-PROCEDURE_INCONNUE` |
| Effet précis d’une présentation non reproductible | `10.8.1-AV-REVELATION_NON_REJOUABLE` |
| Variante ou balisage d’une branche inaccessible | `10.8.1-AV-VARIANTE_INACCESSIBLE`, `10.8.1-AV-CONTENU_BRANCHE_INACCESSIBLE` |
| Contenus internes d’un cadre toujours illisible | `10.8.1-AV-CONTENU_CADRE_INACCESSIBLE` |
| Responsabilité d’un contenu tiers si le périmètre en dépend | `10.8.1-AV-CROSS_ORIGIN_CONTENT`, `10.8.1-AV-ORIGINE_CONTENU` |
| Scénario d’exploration lié encore inconnu | Tag du déclencheur dans la couverture |

Réutiliser les réponses déjà reçues pour le même fait, la même portion et la même version. Reprendre S-03 à S-05 et S-10 à S-15. Demander uniquement des exemples fictifs, sans données personnelles. Joindre l’extrait ou la capture disponible et préciser l’état observé.

Pour toutes les questions, une contradiction vérifiée ouvre E-13 une seule fois. Une réponse absente a le même effet que `[nsp]`. Une pièce exacte vaut constat pour les faits qu’elle montre. Une déclaration seule ne prouve pas la restitution réelle.

## Questions

### Q-10.8-01 — Configurations d’aides techniques
- **Quand** : formulaire global, uniquement si une base spécifique est annoncée ou requise par le dossier et que les configurations ne sont pas déjà connues.
- **Information** : `base_reference_ta`
- **Pour** : chef de projet
- **Question** : Quelles combinaisons de systèmes, navigateurs et aides techniques avez-vous retenues pour les essais de votre site ? Précisez les versions si vous utilisez une base spécifique.
- **Réponse** : `[standard]` base RGAA applicable par défaut · `[specifique]` liste des combinaisons et versions · `[nsp]` je ne sais pas
- **Exemples proposés** : `[standard]` base RGAA 4.1.2 · `[specifique]` Windows avec Firefox et NVDA, versions du dossier de test · `[specifique]` macOS avec Safari et VoiceOver, versions du dossier
- **Ce que ça ferme** : `10.8.1-AV-BASE_REFERENCE_TA`
- **Effet sur la preuve** : fixe le périmètre des essais. La restitution est établie par les mesures.
- **Résolution** : rejeu. `[standard]` → employer la base applicable par défaut. `[specifique]` → rattacher les configurations au dossier et rejouer les parcours concernés. `[nsp]` → base par défaut en l’absence d’annonce contraire, sinon maintenir le tag si le choix reste décisif.
- **Si « Je ne sais pas »** : `10.8.1-AV-BASE_REFERENCE_TA` quand la différence reste décisive. Un essai connu mais indisponible donne `AV-HORS_OUTIL`.
- **Pourquoi la machine ne peut pas le trouver** : le navigateur de collecte ne révèle pas les configurations retenues par l’organisme. La réponse commune de Q-1.3-01 est réutilisée.
- **Passage officiel** : « est rendu restituable par les technologies d’assistance »

### Q-10.8-02 — Usage d’un contenu jamais révélé
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), portion non vide restée masquée à tous après les essais, sans déclencheur d’exploration plus précis, hors visuel, cadre et passage CSS spécialisés.
- **Information** : `vocation_contenu_cache`
- **Pour** : développeur
- **Question** : Nous avons trouvé {élément}, masqué par {cause} dans {états explorés}. À quoi sert cette partie ? Si elle est destinée aux visiteurs, précisez dans quelle situation ils doivent la consulter.
- **Réponse** : `[technique]` traitement interne ou statistique à préciser · `[inutilise]` contenu définitivement abandonné · `[autre_public]` autre version ou autre rôle à préciser · `[doublon]` copie avec emplacement de l’équivalent · `[affiche_condition]` présentation conditionnelle avec exemple fictif · `[non_rejouable]` présentation impossible à reproduire, avec sa condition · `[lecteur_ecran]` texte réservé aux lecteurs d’écran · `[utile]` autre information ou fonction à préciser · `[nsp]` je ne sais pas
- **Exemples proposés** : `[technique]` comptabilisation d’une visite · `[inutilise]` ancienne bannière conservée dans un gabarit · `[affiche_condition]` message après suppression du dernier article fictif · `[lecteur_ecran]` complément d’intitulé indiquant l’ouverture d’une fenêtre
- **Ce que ça ferme** : `10.8.1-AV-VOCATION_INCONNUE`
- **Effet sur la preuve** : un scénario ou un équivalent vérifié permet un résultat `constate`. Un usage établi uniquement par réponse donne `declaratif`.
- **Résolution** : rejugement et rejeu. `[technique]` → distinguer `10.8.1-C-STATISTIQUES` et `10.8.1-C-TRAITEMENT_TECHNIQUE`. `[inutilise]` → vérifier `10.8.1-C-INUTILISE`. `[autre_public]` → vérifier `10.8.1-C-VARIANTE_SANS_OBJET`. `[doublon]` → comparer informations et fonctions à l’étape 3. `[affiche_condition]` → rejouer puis appliquer les étapes 2 à 6, E-12 si introuvable. `[non_rejouable]` → Q-10.8-08 si l’effet manque. `[lecteur_ecran]` → vérifier contribution, équivalents et accès avant `10.8.1-NC-TEXTE_TA_MASQUE`. `[utile]` → étapes 4 à 6. `[nsp]` → garder le tag.
- **Si « Je ne sais pas »** : `10.8.1-AV-VOCATION_INCONNUE`, transfert possible à S-20.
- **Pourquoi la machine ne peut pas le trouver** : les commandes, scripts, comptes, consentements et présentations essayés ne révèlent pas l’usage métier ou l’abandon du contenu.
- **Passage officiel** : « Soit le contenu caché a vocation à être ignoré par les technologies d’assistance (un élément statistique de visites par exemple) »

### Q-10.8-03 — Destination d’une portion ambiguë
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), après comparaison des présentations et des copies, pour un texte affiché sous aria-hidden ou un autre composant ambigu hors Q-10.8-02, Q-10.8-04, Q-10.8-05 et Q-10.8-15.
- **Information** : `vocation_contenu_cache`
- **Pour** : contenu
- **Question** : Dans {état}, à quoi sert précisément {élément} ? S’il reprend une information ou une commande disponible ailleurs, indiquez laquelle et où elle se trouve. S’il doit être consulté séparément, indiquez son usage.
- **Réponse** : `[technique]` opération interne à préciser · `[ornement]` habillage sans message ni action · `[copie]` reprise avec emplacement et fonction · `[autre_public]` autre version ou rôle · `[utile]` information ou fonction propre à préciser · `[source]` texte servant uniquement à nommer ou décrire un autre élément, à indiquer · `[nsp]` je ne sais pas
- **Exemples proposés** : `[ornement]` caractères de séparation · `[copie]` note sur cinq répétée sous forme de texte · `[utile]` mention de rupture de stock · `[source]` précision utilisée uniquement par le nom du bouton
- **Ce que ça ferme** : `10.8.1-AV-ROLE_TEXTE_ARIA_HIDDEN` pour le texte affiché concerné, `10.8.1-AV-AGENT_INCERTAIN` pour les autres portions.
- **Effet sur la preuve** : repère ou fonction vérifiés → `constate`. Destination connue par la seule réponse → `declaratif`.
- **Résolution** : rejugement. `[technique]` → vérifier l’absence de fonction publique et distinguer les usages internes. `[ornement]` → vérifier `10.8.1-C-DECORATION`. `[copie]` → comparer la totalité des informations et fonctions accessibles. `[autre_public]` → vérifier le public et la variante. `[utile]` → étapes 4 à 6. `[source]` → contrôler les contributions effectives et l’absence d’usage autonome. `[nsp]` → maintenir le tag initial.
- **Si « Je ne sais pas »** : `10.8.1-AV-ROLE_TEXTE_ARIA_HIDDEN` ou `10.8.1-AV-AGENT_INCERTAIN` selon la portion.
- **Pourquoi la machine ne peut pas le trouver** : l’examen des textes, symboles, commandes, références et copies laisse la fonction éditoriale ou métier indéterminée.
- **Passage officiel** : « Le contenu caché a vocation à être ignoré par les technologies d’assistance »

### Q-10.8-04 — Rôle du visuel
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), si le rôle du visuel demeure décisif après examen des captures, fichiers, présentations et réponses du thème 1.
- **Information** : `nature_image` (volet 1)
- **Pour** : contenu
- **Question** : Quel rôle joue {élément} dans {état} ? Précisez son message, l’action qu’il représente ou le passage qui donne déjà la même information. Si son rôle dépend d’une situation, donnez un exemple fictif.
- **Réponse** : `[information]` message propre à préciser · `[fonction]` action ou destination à préciser · `[decoratif]` ornement · `[redondant]` reprise d’un passage identifié · `[groupe]` partie d’un groupe, avec le repère du message commun · `[nsp]` je ne sais pas
- **Exemples proposés** : `[information]` pastille signalant un retard · `[fonction]` icône de suppression · `[decoratif]` illustration d’ambiance · `[redondant]` coche accompagnée du texte Dossier validé
- **Ce que ça ferme** : `10.8.1-AV-NATURE_IMAGE`
- **Effet sur la preuve** : un rôle donné par la seule réponse rend le verdict `declaratif`. Les copies et fonctions restent vérifiées.
- **Résolution** : rejugement. `[information]` et `[fonction]` → vérifier les informations, commandes et voies de consultation. `[decoratif]` → appliquer J1. `[redondant]` → comparer la copie et le nom de l’ancêtre interactif. `[groupe]` → vérifier l’accès au message commun et l’absence de fonction propre. `[nsp]` → maintenir le tag.
- **Si « Je ne sais pas »** : `10.8.1-AV-NATURE_IMAGE`.
- **Pourquoi la machine ne peut pas le trouver** : le fichier, les captures, les textes voisins et les interactions ne donnent pas toujours le sens attribué par l’auteur à un pictogramme, un dessin ou une couleur.
- **Passage officiel** : « a vocation à être ignoré par les technologies d’assistance »

### Q-10.8-05 — Usage du cadre caché
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), après examen des traces et réutilisation des réponses des critères 2.1 et 2.2.
- **Information** : `role_technique_cadre`
- **Pour** : développeur
- **Question** : Le cadre {élément}, caché dans {état}, sert-il exclusivement à une opération interne ou présente-t-il parfois une information ou une commande aux visiteurs ? Précisez l’usage et les situations concernées.
- **Réponse** : `[technique]` opération interne à préciser · `[interface]` contenu ou commande publique · `[mixte]` les deux usages, avec les situations correspondantes · `[nsp]` je ne sais pas
- **Exemples proposés** : `[technique]` comptabilisation des consultations · `[interface]` sélection d’un point de retrait · `[mixte]` vérification silencieuse puis demande de confirmation
- **Ce que ça ferme** : `10.8.1-AV-ROLE_TECHNIQUE_CADRE`
- **Effet sur la preuve** : usage vérifiable par rejeu → `constate`. Usage interne seulement déclaré → `declaratif`.
- **Résolution** : rejugement et rejeu. `[technique]` → vérifier `10.8.1-C-STATISTIQUES` ou `10.8.1-C-CADRE_TECHNIQUE`. `[interface]` → examiner l’affichage et les étapes 4 à 6. `[mixte]` → séparer les états et les portions. `[nsp]` → maintenir le tag.
- **Si « Je ne sais pas »** : `10.8.1-AV-ROLE_TECHNIQUE_CADRE`. E-14 reste applicable si son lien est vérifié.
- **Pourquoi la machine ne peut pas le trouver** : les dimensions, l’origine, le code et les usages observés ne permettent pas toujours d’identifier une interface dépendant d’une condition serveur.
- **Passage officiel** : « Soit le contenu caché a vocation à être ignoré par les technologies d’assistance (un élément statistique de visites par exemple) »

### Q-10.8-06 — Fin d’une séquence de présentation
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), si une suite est attestée mais sa condition métier terminale reste inconnue après les essais et l’exploration.
- **Information** : `procedure_restitution_contenu_cache` (volet état final)
- **Pour** : développeur
- **Question** : Après {actions réalisées}, {élément} reste dans {état observé}. Le visiteur peut-il conserver cet état ou une étape supplémentaire est-elle prévue ? Précisez la condition et ce qui est présenté à la fin.
- **Réponse** : `[final]` état conservable sans suite attendue · `[action]` action complémentaire avec son emplacement · `[condition]` condition du service avec exemple fictif · `[non_rejouable]` suite connue mais non reproductible, avec son effet et un témoin éventuel · `[nsp]` je ne sais pas
- **Exemples proposés** : `[action]` choisir une option puis confirmer · `[condition]` le dossier fictif passe à l’état Validé · `[final]` la fiche reste telle quelle jusqu’à fermeture
- **Ce que ça ferme** : `10.8.1-AV-ETAT_FINAL_INCONNU`
- **Effet sur la preuve** : état rejoué → `constate`. Condition seulement déclarée → `declaratif`.
- **Résolution** : rejeu puis rejugement. `[final]` → examiner l’état observé aux étapes 3 et 4. `[action]` et `[condition]` → reproduire la suite et examiner sa fin. `[non_rejouable]` → examiner le témoin et garder AV pour les faits non établis. `[nsp]` → maintenir le tag si la fin reste décisive.
- **Si « Je ne sais pas »** : `10.8.1-AV-ETAT_FINAL_INCONNU`.
- **Pourquoi la machine ne peut pas le trouver** : les délais, transitions et mutations ont été suivis. Une condition métier extérieure à la page empêche de déterminer la fin de la séquence.
- **Passage officiel** : « Dans ce cas, c’est l’état final du contenu qui doit être considéré. »

### Q-10.8-07 — Procédure conditionnelle de consultation
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), pour un contenu utile si {indice} atteste une procédure non observée, sans commande non activée ni question d’exploration plus précise.
- **Information** : `procedure_restitution_contenu_cache` (volet procédure)
- **Pour** : développeur
- **Question** : Pour {élément}, nous avons relevé {indice}. Quelle procédure est offerte au visiteur dans cette situation ? Précisez l’emplacement de la commande éventuelle, sa condition d’utilisation et l’endroit où le site place le focus.
- **Réponse** : `[commande]` commande et emplacement · `[focus]` déplacement du focus, cible et condition · `[deux]` deux mécanismes à préciser · `[automatique]` apparition automatique seule · `[aucune]` aucune procédure · `[non_rejouable]` procédure connue mais impossible à reproduire, avec témoin éventuel · `[nsp]` je ne sais pas
- **Exemples proposés** : `[commande]` ouvrir le menu du dossier puis choisir Détails · `[focus]` le premier champ de la fenêtre reçoit le focus · `[automatique]` apparition à la réception de la réponse du service
- **Ce que ça ferme** : `10.8.1-AV-PROCEDURE_INCONNUE`
- **Effet sur la preuve** : un parcours effectivement rejoué permet un constat. Une procédure seulement déclarée reste `declaratif`.
- **Résolution** : rejeu puis rejugement. `[commande]` → voie A. `[focus]` → voie B. `[deux]` → examiner les deux voies. `[automatique]` → vérifier l’absence des deux voies et distinguer la transition initiale avant tout `10.8.1-NC-APPARITION_AUTOMATIQUE`. `[aucune]` → recouper la couverture avant le NC d’absence de voie. `[non_rejouable]` → exploiter le témoin, puis Q-10.8-08 si l’effet précis manque. `[nsp]` → maintenir le tag.
- **Si « Je ne sais pas »** : `10.8.1-AV-PROCEDURE_INCONNUE` tant que la procédure reste décisive.
- **Pourquoi la machine ne peut pas le trouver** : les commandes, relations, scripts, essais et déplacements de focus ont été examinés. L’indice renvoie à une condition métier non publiée.
- **Passage officiel** : « Soit d’une action de l’utilisateur réalisable au clavier ou par tout dispositif de pointage sur un élément précédent le contenu caché » et « Soit d’une fonction de programmation qui repositionne le focus sur le contenu. »

### Q-10.8-08 — Effet d’une présentation déclarée non reproductible
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), après `[non_rejouable]` à Q-10.8-02 ou Q-10.8-07, hors branche d’exploration déjà identifiée, si l’effet sur la portion reste inconnu.
- **Information** : `procedure_restitution_contenu_cache` (volet effet)
- **Pour** : développeur
- **Question** : Dans {situation déclarée}, que devient {élément} ? Indiquez la commande qui le présente, le cas échéant, et la cible du focus. Joignez si possible une trace ou une capture fictive de cette version.
- **Réponse** : `[focus]` présentation et déplacement du focus, cible à préciser · `[affiche_sans_focus]` présentation après action, commande à préciser · `[reste_ignore]` présentation avec maintien du masquage aux lecteurs d’écran · `[sans_action]` présentation automatique seule · `[nsp]` je ne sais pas
- **Exemples proposés** : `[focus]` la fenêtre de fin de session reçoit le focus · `[affiche_sans_focus]` le bouton de vérification situé au-dessus du bloc l’ouvre · `[sans_action]` un bandeau apparaît les jours de grève
- **Ce que ça ferme** : `10.8.1-AV-REVELATION_NON_REJOUABLE`
- **Effet sur la preuve** : faits seulement déclarés → `declaratif`. Mesures et pièces exactes → `constate` dans les limites de leur contenu.
- **Résolution** : rejugement. `[focus]` → vérifier cible, origine et restitution de la voie B. `[affiche_sans_focus]` → vérifier position, modalités et restitution de la voie A, E-12 si la commande annoncée demeure introuvable. `[reste_ignore]` → examiner discordance et cause résiduelle. `[sans_action]` → même examen que `[automatique]` de Q-10.8-07. `[nsp]` → maintenir le tag. Une preuve réelle manquante reste `AV-HORS_OUTIL`.
- **Si « Je ne sais pas »** : `10.8.1-AV-REVELATION_NON_REJOUABLE`.
- **Pourquoi la machine ne peut pas le trouver** : aucune branche observée ne permet de reproduire la situation déclarée. L’effet précis dépend du service ou d’une donnée indisponible en recette.
- **Passage officiel** : « est rendu restituable par les technologies d’assistance suite à une action de l’utilisateur réalisable au clavier ou par tout dispositif de pointage sur un élément précédent le contenu caché ou suite à un repositionnement du focus dessus. »

### Q-10.8-09 — Présentation d’une variante inaccessible
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), variante attestée du périmètre encore inaccessible après exploitation du socle et des scénarios, hors cadre et occurrence relevant de E-12.
- **Information** : `tableau_etat_inaccessible` (volet présentation)
- **Pour** : développeur
- **Question** : Dans {variante signalée}, le bloc {élément} existe-t-il avec le même contenu, les mêmes commandes et la même présentation que dans {version observée} ? Précisez les différences et joignez si possible un extrait généré avec son contexte sur données fictives.
- **Réponse** : `[absent]` bloc absent avec repère · `[identique]` mêmes faits avec repère de version · `[acces]` moyen ciblé de l’observer · `[html]` extrait de la version avant et après l’action · `[different]` différence connue à préciser · `[impossible]` présentation indisponible avec raison · `[nsp]` je ne sais pas
- **Exemples proposés** : `[absent]` panneau absent pour le rôle Consultation · `[acces]` choisir le dossier fictif indiqué en recette · `[html]` versions fermée et ouverte du panneau
- **Ce que ça ferme** : `10.8.1-AV-VARIANTE_INACCESSIBLE`
- **Effet sur la preuve** : `[acces]` permet un scénario `constate`. Identité ou différence seulement déclarée → `declaratif`.
- **Résolution** : rejeu ou rejugement. `[absent]` → fermer la piste de cette occurrence après recoupement. `[identique]` → reprendre les seuls faits d’identité établis. `[acces]` → rejouer les étapes 1 à 6. `[html]` → examiner le balisage et conserver les mesures encore nécessaires. `[different]` → identifier les portions à réexaminer. `[impossible]` ou `[nsp]` → maintenir le tag.
- **Si « Je ne sais pas »** : `10.8.1-AV-VARIANTE_INACCESSIBLE`.
- **Pourquoi la machine ne peut pas le trouver** : les comptes, tailles, consentements, navigateurs et scénarios disponibles n’ont pas produit la variante. Son balisage dépend du déploiement ou d’une condition serveur.
- **Passage officiel** : « Dans chaque page web, chaque contenu caché vérifie-t-il une de ces conditions ? »

### Q-10.8-10 — Balisage d’une branche non rejouable
- **Quand** : par élément (complément de E-01 à E-12 ou de E-16 : lien vérifié, branche identifiée, réponse traitée et rejeu impossible ou infructueux, présentation encore inconnue).
- **Information** : `tableau_etat_inaccessible` (volet présentation)
- **Pour** : développeur
- **Question** : Pour {étape identifiée}, quels blocs cachés ou commandes sont ajoutés ou modifiés autour de {élément} ? Pouvez-vous fournir sur données fictives le balisage généré avant et après l’action, avec le contexte immédiat ?
- **Réponse** : `[aucun]` aucun changement pertinent · `[identique]` présentation identique à un témoin identifié · `[html]` extrait généré avec ses états · `[different]` changement connu à décrire · `[impossible]` aucun témoin exploitable, avec raison · `[nsp]` je ne sais pas
- **Exemples proposés** : `[aucun]` seule une valeur visible est actualisée · `[html]` message initialement caché puis affiché · `[different]` la confirmation contient un panneau replié
- **Ce que ça ferme** : `10.8.1-AV-CONTENU_BRANCHE_INACCESSIBLE` pour le seul fait résiduel.
- **Effet sur la preuve** : extrait exact rattaché à la version → constat limité à son balisage. Récit seul → `declaratif`.
- **Résolution** : rejugement. `[aucun]` → fermer la piste de présentation après recoupement. `[identique]` → reporter les faits communs établis. `[html]` → examiner motifs, portions, contrôles et ordre. `[different]` → qualifier les changements et garder les lacunes décisives. `[impossible]` ou `[nsp]` → maintenir le tag. Si seul l’effet sur une portion connue manque, appliquer Q-10.8-11.
- **Si « Je ne sais pas »** : `10.8.1-AV-CONTENU_BRANCHE_INACCESSIBLE`. Le scénario initial reste ouvert s’il n’a pas été résolu.
- **Pourquoi la machine ne peut pas le trouver** : l’exploration et son rejeu n’ont pas livré le DOM de cette présentation. La description générale du résultat ne donne ni ses attributs ni ses commandes.
- **Passage officiel** : « Retrouver les contenus cachés (éléments pourvus de l’attribut hidden ou de l’attribut WAI-ARIA aria-hidden, ou bien d’une classe ou d’un ensemble de styles CSS susceptibles de masquer le contenu). »

### Q-10.8-11 — Effet d’une branche sur un contenu identifié
- **Quand** : par élément (complément de E-01 à E-12 ou de E-16 : lien vérifié, situation identifiée non reproductible, portion déjà connue et effet précis non fourni par la réponse ou le témoin).
- **Information** : `procedure_restitution_contenu_cache` (volet effet)
- **Pour** : développeur
- **Question** : Pour {étape identifiée}, le code vise la partie cachée {contenu}. Que devient précisément cette partie dans le résultat présenté au visiteur ? Si le site déplace le focus, indiquez sa cible.
- **Réponse** : `[focus]` présentation avec déplacement du focus, cible à préciser · `[affiche_sans_focus]` présentation sans déplacement · `[reste_ignore]` présentation avec maintien du masque aux lecteurs d’écran · `[reste_cache]` reste caché · `[non_utilise]` partie inutilisée dans cet état · `[nsp]` je ne sais pas
- **Exemples proposés** : `[focus]` le message de refus reçoit le focus · `[affiche_sans_focus]` la confirmation apparaît au-dessus du formulaire · `[non_utilise]` le bloc appartient à une autre étape
- **Ce que ça ferme** : `10.8.1-AV-REVELATION_NON_REJOUABLE` pour l’effet précis de cette branche.
- **Effet sur la preuve** : effet seulement déclaré → `declaratif`. Position observée de la commande → `constate`.
- **Résolution** : rejugement. `[focus]` → vérifier la cible et la voie B. `[affiche_sans_focus]` → examiner l’antériorité, les modalités, les éventuelles autres voies et leur résultat. `[reste_ignore]` → vérifier la discordance ou le motif résiduel. `[reste_cache]` → réexaminer J1 et les autres voies. `[non_utilise]` → fermer cette piste pour la portion après recoupement. `[nsp]` → maintenir le tag. Ne pas clore par ces réponses un essai de restitution absent.
- **Si « Je ne sais pas »** : `10.8.1-AV-REVELATION_NON_REJOUABLE`, avec maintien du déclencheur initial si sa propre branche demeure irrésolue.
- **Pourquoi la machine ne peut pas le trouver** : le scénario est identifié mais le rejeu est impossible. Le code disponible ne permet pas de savoir quelle branche conditionnelle s’exécute ni où aboutit le focus.
- **Passage officiel** : « Soit d’une fonction de programmation qui repositionne le focus sur le contenu. »

### Q-10.8-12 — Contenus cachés dans un cadre inaccessible
- **Quand** : par élément (complément de E-14 : document toujours illisible après traitement de la réponse et des accès disponibles, composition interne décisive).
- **Information** : `nature_contenu_cadre`
- **Pour** : développeur
- **Question** : Le document intégré dans {élément} contient-il des parties masquées, des panneaux fermés ou des messages conditionnels ? Précisez leur usage et leur mode de présentation. Joignez si possible un extrait ou des captures de cette version sur données fictives.
- **Réponse** : `[aucun]` aucune partie concernée, avec usage du document · `[technique]` parties exclusivement internes à préciser · `[contenu]` parties destinées aux visiteurs, avec leur présentation · `[temoin]` extrait ou captures de la version exacte · `[impossible]` document également inconnu de l’organisme · `[nsp]` je ne sais pas
- **Exemples proposés** : `[technique]` document de traitement sans interface · `[contenu]` choix d’un point de retrait dans un panneau · `[temoin]` fenêtre du prestataire avant et après ouverture
- **Ce que ça ferme** : `10.8.1-AV-CONTENU_CADRE_INACCESSIBLE`
- **Effet sur la preuve** : réponse seule → `declaratif`. Pièce exacte → constat limité aux faits observables.
- **Résolution** : rejugement. `[aucun]` → fermer la piste interne après recoupement. `[technique]` → appliquer J1. `[contenu]` → identifier les voies et conserver AV pour les résultats inconnus. `[temoin]` → examiner les faits documentés aux étapes 1 à 6. `[impossible]` ou `[nsp]` → maintenir le tag.
- **Si « Je ne sais pas »** : `10.8.1-AV-CONTENU_CADRE_INACCESSIBLE`. Le masque du cadre parent reste examinable séparément.
- **Pourquoi la machine ne peut pas le trouver** : le chargement ou la lecture a échoué malgré E-14. Le document parent ne contient pas le balisage interne du service.
- **Passage officiel** : « Pour chaque contenu caché, vérifier que »

### Q-10.8-13 — Responsabilité d’un contenu d’une autre origine
- **Quand** : par élément (complément de E-15 : une règle générale applicable exige des faits propres à l’occurrence que le volet domaine ne permet pas d’établir).
- **Information** : `relation_domaine_tiers` (volet contenu)
- **Pour** : juridique
- **Question** : Pour {élément} fourni par {service} et ses commandes de présentation, votre organisme a-t-il produit, commandé, financé ou fait développer le contenu ? Peut-il le modifier ou en demander la modification ? Précisez la portée de ces droits sans transmettre de document confidentiel.
- **Réponse** : `[organisme]` contenu de l’organisme ou de son prestataire · `[finance]` financement ou commande · `[controle]` droit de modification à préciser · `[aucun]` contenu tiers ni financé, ni développé, ni contrôlé · `[nsp]` je ne sais pas
- **Exemples proposés** : `[organisme]` interface de notre équipe hébergée ailleurs · `[controle]` le contrat permet de modifier l’ouverture du panneau · `[aucun]` publication indépendante sans droit de modification
- **Ce que ça ferme** : `10.8.1-AV-ORIGINE_CONTENU`
- **Effet sur la preuve** : fixe le périmètre. Une exclusion fondée sur la seule réponse est `declaratif`.
- **Résolution** : choix fermé après recoupement lorsque le résultat de l’occurrence est déjà établi, sinon rejugement. `[organisme]`, `[finance]`, `[controle]` → conserver l’occurrence et son résultat. `[aucun]` → `10.8.1-NA-HORS_PERIMETRE` uniquement si toutes les conditions de la règle applicable sont réunies, sinon conserver le résultat. `[nsp]` → maintenir le tag si l’inclusion reste indéterminée.
- **Si « Je ne sais pas »** : `10.8.1-AV-ORIGINE_CONTENU` pour cette occurrence si le fait demeure décisif.
- **Pourquoi la machine ne peut pas le trouver** : les origines techniques et la réponse sur le domaine ne donnent pas nécessairement les droits portant sur ce contenu et ses commandes.
- **Passage officiel** : « Tous les contenus utilisant une ou plusieurs de ces propriétés et attributs sont applicables pour le critère 10.8. »

### Q-10.8-14 — Contenu tiers servi depuis le site
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), provenance tierce attestée malgré une diffusion de même origine, règle générale applicable et relation décisive inconnue.
- **Information** : `relation_domaine_tiers` (volet contenu)
- **Pour** : juridique
- **Question** : Nous avons relevé {indice de provenance externe} pour {élément}. Votre organisme produit-il, commande-t-il ou finance-t-il cette partie et ses commandes ? Peut-il les modifier ou demander au fournisseur de les modifier ?
- **Réponse** : `[organisme]` contenu de l’organisme ou de son prestataire · `[finance]` contenu commandé ou financé · `[controle]` modification possible, portée à préciser · `[aucun]` contenu tiers ni financé, ni développé, ni contrôlé · `[nsp]` je ne sais pas
- **Exemples proposés** : `[organisme]` composant du prestataire intégré à notre application · `[controle]` réglage disponible dans notre espace de gestion · `[aucun]` contenu externe indépendant repris automatiquement
- **Ce que ça ferme** : `10.8.1-AV-ORIGINE_CONTENU` pour une occurrence de même origine.
- **Effet sur la preuve** : fixe le périmètre. Une exclusion dépendant de faits seulement déclarés est `declaratif`.
- **Résolution** : choix fermé après recoupement lorsque le résultat est déjà établi, sinon rejugement. `[organisme]`, `[finance]`, `[controle]` → conserver le résultat applicable. `[aucun]` → `10.8.1-NA-HORS_PERIMETRE` uniquement si la règle générale prévoit l’exclusion et toutes ses conditions sont établies. Sinon conserver le résultat. `[nsp]` → maintenir le tag si l’inclusion reste indéterminée.
- **Si « Je ne sais pas »** : `10.8.1-AV-ORIGINE_CONTENU` si le périmètre demeure décisif.
- **Pourquoi la machine ne peut pas le trouver** : l’origine de diffusion est celle du site. Les indices disponibles ne précisent ni le financement ni les droits de modification du contenu fourni par le tiers.
- **Passage officiel** : « Tous les contenus utilisant une ou plusieurs de ces propriétés et attributs sont applicables pour le critère 10.8. »

### Q-10.8-15 — Rôle d’un passage produit par les styles
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), passage non graphique généré ou révélé par CSS dans une occurrence applicable, après comparaison des présentations, références et copies.
- **Information** : `nature_image` (volet 4)
- **Pour** : contenu
- **Question** : Quel rôle joue {passage} dans {état} ? S’il apporte une information, précisez laquelle. S’il reprend un texte déjà disponible, indiquez où se trouve ce texte.
- **Réponse** : `[information]` message propre à préciser · `[decoratif]` ornement sans information · `[redondant]` reprise d’un passage à citer · `[nsp]` je ne sais pas
- **Exemples proposés** : `[information]` numérotation indiquant une étape obligatoire · `[decoratif]` signe de séparation · `[redondant]` numéro déjà donné dans le titre
- **Ce que ça ferme** : `10.8.1-AV-ROLE_CONTENU_CSS`
- **Effet sur la preuve** : intention connue uniquement par la réponse → `declaratif`. Une reprise vérifiée permet un constat.
- **Résolution** : rejugement. `[information]` → vérifier les étapes 4 à 6. `[decoratif]` → vérifier `10.8.1-C-DECORATION`. `[redondant]` → vérifier la disponibilité et l’équivalence du passage avant `10.8.1-C-DOUBLON_INFORMATION`. `[nsp]` → maintenir le tag.
- **Si « Je ne sais pas »** : `10.8.1-AV-ROLE_CONTENU_CSS`.
- **Pourquoi la machine ne peut pas le trouver** : les outils ont identifié le passage généré et ses autres présentations. Sa fonction éditoriale reste ambiguë malgré les comparaisons.
- **Passage officiel** : « une classe ou d’un ensemble de styles CSS susceptibles de masquer le contenu » et « a vocation à être ignoré par les technologies d’assistance ».
- **Origine** : ajouté par le juge. Réutilisation du volet 4 de `nature_image` pour le rôle du contenu CSS non graphique.

## Couverture

Les tags d’exploration portent le préfixe `10.8.1-AV-` suivi exactement du code de la première colonne. Chaque ligne suppose le lien vérifié. Les compléments de branche sont réservés aux faits encore inconnus après réponse et échec ou impossibilité du rejeu.

| Point à couvrir | Origine | Questions | Si aucune question |
|---|---|---|---|
| I1, `10.8.1-AV-BASE_REFERENCE_TA` | PROCESS.md § 5 | Q-10.8-01 | Réutiliser Q-1.3-01. Base par défaut sans annonce contraire. |
| I2, `10.8.1-AV-VOCATION_INCONNUE` | PROCESS.md § 5 | Q-10.8-02 | Réutiliser `vocation_contenu_cache` pour la même portion, le même état et la même version. |
| I2, `10.8.1-AV-ROLE_TEXTE_ARIA_HIDDEN`, `10.8.1-AV-AGENT_INCERTAIN` | PROCESS.md § 5 | Q-10.8-03 | Réutiliser `vocation_contenu_cache` pour la même portion, le même état et la même version. |
| I2, `10.8.1-AV-NATURE_IMAGE` | PROCESS.md § 5 | Q-10.8-04 | Réutiliser `nature_image`, volet 1. |
| I2, `10.8.1-AV-ROLE_TECHNIQUE_CADRE` | PROCESS.md § 5 | Q-10.8-05 | Réutiliser les critères 2.1 et 2.2. |
| I2 bis, `10.8.1-AV-ROLE_CONTENU_CSS` | PROCESS.md § 5 | Q-10.8-15 | Réutiliser Q-10.2-02. |
| I3, `10.8.1-AV-VARIANTE_INACCESSIBLE` | PROCESS.md § 5 | Q-10.8-09 | S-05 et accès du socle déjà exploités. |
| I4, `10.8.1-AV-ETAT_FINAL_INCONNU` | PROCESS.md § 5 | Q-10.8-06 | `procedure_restitution_contenu_cache`, volet état final. Fin de séquence uniquement. |
| I4, `10.8.1-AV-PROCEDURE_INCONNUE` | PROCESS.md § 5 | Q-10.8-07 | `procedure_restitution_contenu_cache`, volet procédure. Aucune question en l’absence établie de voie. |
| I5, `10.8.1-AV-REVELATION_NON_REJOUABLE` | PROCESS.md § 5 | Q-10.8-08 ou Q-10.8-11 | `procedure_restitution_contenu_cache`, volet effet sur une portion connue, hors ou après exploration. |
| I5, `10.8.1-AV-CONTENU_BRANCHE_INACCESSIBLE` | PROCESS.md § 5 | Q-10.8-10 | Balisage et présentation d’une branche identifiée. |
| I6, `10.8.1-AV-CONTENU_CADRE_INACCESSIBLE` | PROCESS.md § 5 | E-14, Q-10.8-12 | Réutiliser les témoins du document. |
| I7, `10.8.1-AV-ORIGINE_CONTENU` | PROCESS.md § 5 | E-15, Q-10.8-13 ou Q-10.8-14 | Aucune demande sans règle générale applicable. |
| I8, `INPUT_LISTENERS` | collecte.json | E-01, Q-10.8-10 ou Q-10.8-11 | Valeurs métier. |
| `SENSITIVE_CONTROLS` | collecte.json | E-02, Q-10.8-10 ou Q-10.8-11 | Aucune opération réelle. |
| `UNEXPLORED_CONTROLS` | collecte.json | E-03, Q-10.8-10 ou Q-10.8-11 | — |
| `TIMER_PENDING` | collecte.json | E-04, Q-10.8-10 ou Q-10.8-11 | — |
| `INTERVAL_UNOBSERVED` | collecte.json | E-05, Q-10.8-10 ou Q-10.8-11 | — |
| `IO_NOT_INTERSECTED` | collecte.json | E-06, Q-10.8-10 ou Q-10.8-11 | — |
| `UNEXECUTED_CODE` | collecte.json | E-07, Q-10.8-10 ou Q-10.8-11 | — |
| `UNLOADED_CHUNK_CODE` | collecte.json | E-08, Q-10.8-10 ou Q-10.8-11 | — |
| `TEMPLATE_NOT_OBSERVED` | collecte.json | E-09, Q-10.8-10 ou Q-10.8-11 | — |
| `CSP_ORIGIN_NOT_OBSERVED` | collecte.json | E-10, Q-10.8-10 ou Q-10.8-11 | Référence conditionnelle précise requise. |
| `VARY_USER_AGENT` | collecte.json | E-11, Q-10.8-10 ou Q-10.8-11 | Aucun complément si le rejeu fournit la présentation. |
| `DECLARED_ELEMENT_NOT_FOUND` | collecte.json | E-12, Q-10.8-10 ou Q-10.8-11 | — |
| `DECLARATION_CONTREDITE` | collecte.json | E-13 | Une seule relance par réponse. |
| `FRAME_CONTENT_UNAVAILABLE` | collecte.json | E-14, Q-10.8-12 | Accès puis contenu interne. |
| `CROSS_ORIGIN_CONTENT` | collecte.json | E-15, Q-10.8-13 | Réutiliser le volet domaine déjà renseigné. |
| `INTERACTIVE_CANVAS` | collecte.json | E-16, Q-10.8-10 ou Q-10.8-11 | — |
| `AGENT_INCERTAIN` | collecte.json | Q-10.8-02 à Q-10.8-09, Q-10.8-14 et Q-10.8-15 | Dernier recours pour un fait client. |
| `AV-DECLARATION_MANQUANTE` | Tags communs | Question précise du fait manquant, E-13, E-15 | Privilégier le tag spécialisé. |
| `AV-ETAT_INACCESSIBLE` | Tags communs | S-10 à S-15, E-02, E-14, Q-10.8-08 à Q-10.8-12 selon le fait | Ne pas redemander les accès. |
| `AV-BRANCHE_NON_EXPLOREE` | Tags communs | E-01, E-03 à E-12, E-16 | Lien vérifié, tag spécialisé prioritaire. |
| `AV-HORS_OUTIL` | Tags communs | — | Une déclaration ne remplace ni l’instrumentation ni l’essai réel. |
| `AV-INCERTAIN` | Tags communs | Questions I2 à I7 si un fait client manque | Une hésitation d’analyse appelle une revue. |
| `AV-CAS_NON_PREVU` | Tags communs | — | Lacune du catalogue. |
| `AV-DESACCORD` | Tags communs | — | Désaccord entre modèles sans fait client manquant. |
| Exception de destination | Test et note technique | Q-10.8-02 à Q-10.8-05 et Q-10.8-15 | Jugement direct si la page suffit. |
| Discordance momentanée | Note technique | Q-10.8-06 | Seulement si la condition finale demeure inconnue. |
| Exemption propre au critère | Texte officiel | — | Aucune exemption propre à 10.8. |
| Comptes, recette, autorisations, protection et données fictives | Socle commun | S-10 à S-15 | Aucune nouvelle demande. |
| Variations de public et contenu | Socle commun | S-05, Q-10.8-09 | Seule la présentation précise peut manquer. |
| Consentement, tailles, clavier, pointage, focus, survol et délais | PROCESS.md § 6 | — | Essais automatiques puis exploration liée. |
| Recherche native et fragment | PROCESS.md § 6 | — | Mesurer l’effet réel avec `REVELATION_NATIVE` et les traces `ECOUTEURS`. |
| Restitution réelle par TA | PROCESS.md § 6 | Q-10.8-01 pour la base uniquement | Rendu indisponible, `AV-HORS_OUTIL` si décisif. |
| Fichier source d’un média | PROCESS.md § 7 | — | Aucun fichier de média requis pour juger isolément un mécanisme de masquage. |
