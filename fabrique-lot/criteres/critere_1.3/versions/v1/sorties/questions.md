# Critère 1.3 — questions avant audit

> Pour chaque image porteuse d’information ayant une alternative textuelle, cette alternative est-elle pertinente (hors cas particuliers) ?

## Ce que l'audit fait sans le client

- Recense, dans chaque état (cookies acceptés/refusés, comptes de test, tailles d'écran, états interactifs), dans le Shadow DOM et dans chaque cadre lisible, les `<img>`, éléments de rôle `img`, `<area>`/`<map>`, `<input type="image">`, `<object>`/`<embed>` de type image (attribut `type` ou type HTTP servi), `<svg>` et `<canvas>`, et calcule l'alternative textuelle gagnante selon l'ordre du glossaire ainsi que les contenus alternatifs.
- Écarte mécaniquement les éléments masqués dans l'état courant, les cartes `<map>` non utilisées, les éléments sans alternative exposée (critère 1.1), et les images seul contenu d'un lien (critère 6.1) ou d'un `<button>`/`role="button"` (critères 11.9 / 7.1) ; repère les services de CAPTCHA connus et les groupes d'images.
- Mesure la longueur de l'alternative (indicateur des 80 caractères), détecte les motifs suspects (nom de fichier, URL, mot générique, préfixe redondant, alternative dupliquée), vérifie la cohérence linguistique, le chargement réseau et l'exposition dans l'arbre d'accessibilité du contenu alternatif interne de `<canvas>`.
- Juge visuellement chaque capture d'image dans son contexte pour qualifier les cas clairs (informative vs décorative vs CAPTCHA/image-test), contrôler la pertinence (y compris la reprise du texte visible sur `<input type="image">`) et apprécier la concision.

## Ce qui demande le client

| Situation | Tag sans réponse |
|---|---|
| Environnement de test (base de référence) non déclaré lorsque le rendu `LECTEUR_ECRAN` est actif (1.3.8 et `title` seul) | `1.3.1-AV-BASE_REFERENCE_NON_DECLAREE`, `1.3.8-AV-BASE_REFERENCE_NON_DECLAREE` (`AV-HORS_OUTIL` tant que `LECTEUR_ECRAN` manque) |
| Pages ou parcours contenant des CAPTCHA ou images-test (quiz, jeu, examen) | `AV-NATURE_IMAGE` du sous-test en cas de doute de l'agent |
| Image dont le rôle (informative, décorative ou image-test) dépend de l'intention de l'auteur | `AV-NATURE_IMAGE` du sous-test (`1.3.1` à `1.3.9`) |
| Image porteuse d'information dont le sens ou un sigle métier demande une précision (ou image hors écran sans fichier lisible) | `AV-INFORMATION_IMAGE` du sous-test (`1.3.1` à `1.3.7`) |
| Image qui ne s'est pas affichée pendant la collecte (erreur HTTP, blocage, format non rendu) | `AV-IMAGE_NON_CHARGEE` du sous-test (`1.3.1` à `1.3.6`, `1.3.9`) |
| Image animée dont les vues suivantes ne sont pas visibles sur la capture fixe | `AV-IMAGE_ANIMEE_INCOMPLETE` du sous-test (`1.3.1` à `1.3.7`) |
| Cadre resté illisible après `E-14` pouvant contenir des images porteuses d'information | `1.3.1-AV-FRAME_CONTENT_UNAVAILABLE` |
| Image issue d'un cadre ou script d'une autre origine (exemption tiers possible) | `AV-CROSS_ORIGIN_CONTENT` du sous-test (`1.3.1` à `1.3.9`, `E-15`) |
| Branches dynamiques non explorées ou `<canvas>` interactif | `1.3.1-AV-INPUT_LISTENERS` à `1.3.1-AV-FRAME_CONTENT_UNAVAILABLE` ou `1.3.7-AV-INTERACTIVE_CANVAS` (`E-01` à `E-16`) |

## Questions

### Q-1.3-01 — Environnement de test (base de référence) retenu pour le site
- **Quand** : formulaire global
- **Information** : `base_reference_ta`
- **Pour** : chef de projet
- **Question** : Quel environnement de test (base de référence : combinaisons système d'exploitation, navigateur et lecteur d'écran) votre organisme retient-il pour déclarer la compatibilité avec l'accessibilité de ce site ?
- **Réponse** : choix multiple : `[rgaa_defaut]` base de référence RGAA 4.1.2 par défaut (NVDA + Firefox, JAWS + Firefox, VoiceOver + Safari) · `[specifique]` autre(s) combinaison(s) retenue(s) : préciser système, navigateur et lecteur d'écran · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[rgaa_defaut]` Base de référence RGAA 4.1.2 standard » ; « `[specifique]` Intranet Windows : NVDA + Edge et JAWS + Chrome »
- **Ce que ça ferme** : `1.3.1-AV-BASE_REFERENCE_NON_DECLAREE`, `1.3.8-AV-BASE_REFERENCE_NON_DECLAREE`, `AV-DECLARATION_MANQUANTE`
- **Effet sur la preuve** : fixe le périmètre (permet ensuite un verdict `constate` dès que le rendu `LECTEUR_ECRAN` est disponible)
- **Résolution** : choix fermé : `[rgaa_defaut]` ou `[specifique]` → enregistre la base de référence pour les tests de restitution TA (tant que le rendu `LECTEUR_ECRAN` manque, le tag commun `AV-HORS_OUTIL` reste posé ; dès que `LECTEUR_ECRAN` est actif, jugement `constate` sur les combinaisons déclarées) ; `[nsp]` → `1.3.1-AV-BASE_REFERENCE_NON_DECLAREE` / `1.3.8-AV-BASE_REFERENCE_NON_DECLAREE` lorsque `LECTEUR_ECRAN` est actif
- **Si « Je ne sais pas »** : `1.3.1-AV-BASE_REFERENCE_NON_DECLAREE` et `1.3.8-AV-BASE_REFERENCE_NON_DECLAREE` dès qu'un test de restitution TA avec `LECTEUR_ECRAN` est nécessaire (`AV-HORS_OUTIL` tant que ce rendu manque) ; question transférable au référent accessibilité ou au contact technique (`S-20`).
- **Pourquoi la machine ne peut pas le trouver** : l'environnement de test retenu par l'organisme (base RGAA standard ou parc interne déclaré dans la déclaration d'accessibilité) est une décision organisationnelle absente du code HTML des pages.
- **Passage officiel** : « On procède alors à un test avec les outils de l’environnement de test défini pour le site. »

### Q-1.3-02 — Images qui servent de test ou de CAPTCHA
- **Quand** : formulaire global
- **Information** : `inventaire_images_test`
- **Pour** : chef de projet
- **Question** : Votre site affiche-t-il des images qui servent de test : CAPTCHA en image, quiz, jeu, examen ou exercice où le visiteur doit reconnaître ce que montre l'image ? Si oui, sur quelles pages ou à quelle étape de quel parcours ?
- **Réponse** : choix multiple : `[aucune]` aucune image de ce type · `[oui]` liste : page ou étape de parcours → nature du test (CAPTCHA, quiz, jeu, examen) et images concernées · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[oui]` /inscription → CAPTCHA en image du prestataire » ; « `[oui]` /quiz-patrimoine → 10 photos de monuments à reconnaître » ; « `[aucune]` »
- **Ce que ça ferme** : branche du cas particulier (`NA-CAPTCHA_OU_IMAGE_TEST` du sous-test) ; `AV-NATURE_IMAGE` du sous-test pour les images des pages déclarées
- **Effet sur la preuve** : fixe le périmètre ; `[oui]` rend le classement des images recoupées `declaratif`
- **Résolution** : choix fermé : `[aucune]` → l'agent classe sans cas particulier (un indice contraire tel qu'un service CAPTCHA détecté fait partir `DECLARATION_CONTREDITE`, `E-13`) ; `[oui]` → les images des pages citées correspondant à la description reçoivent `NA-CAPTCHA_OU_IMAGE_TEST` du sous-test et `1.3.9-NA-CAPTCHA_OU_IMAGE_TEST` (`declaratif`) après recoupement (une image déclarée jamais retrouvée fait partir `DECLARED_ELEMENT_NOT_FOUND`, `E-12`) ; `[nsp]` → l'agent classe seul (J2) et pose `Q-1.3-03` en cas de doute
- **Si « Je ne sais pas »** : pas de tag immédiat ; les images douteuses reçoivent `AV-NATURE_IMAGE` du sous-test et passent par `Q-1.3-03` ; transférable au contact technique (`S-20`).
- **Pourquoi la machine ne peut pas le trouver** : l'outil reconnaît les services de CAPTCHA connus, mais une photo de quiz ou de jeu ressemble à n'importe quelle photo éditoriale et ces écrans se trouvent souvent au bout d'un parcours.
- **Passage officiel** : « Il existe une gestion de cas particuliers lorsque l’image est utilisée comme CAPTCHA ou comme image-test. »

### Q-1.3-03 — Rôle d'une image pour le visiteur
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`)
- **Information** : `nature_image`
- **Pour** : contenu
- **Question** : Nous avons observé {élément} (capture jointe), avec le texte de remplacement « {alternative} ». À quoi sert cette image pour le visiteur ? Un visiteur qui ne la voit pas perd-il une information nécessaire à la compréhension ? Si oui, donnez un exemple de ce qu'il perdrait.
- **Réponse** : choix multiple : `[information]` elle apporte une information que le texte autour ne donne pas : préciser laquelle en une ligne · `[decoration]` elle n'apporte rien que le texte autour ne dise déjà, ou sert seulement d'ornement · `[test]` elle sert de CAPTCHA ou de question dans un quiz, un jeu ou un examen · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[information]` le pictogramme rouge signale un dossier incomplet » ; « `[information]` montre l'emplacement de la vanne d'arrêt sur le compteur » ; « `[decoration]` photo d'ambiance en tête d'article » ; « `[test]` détail de tableau à reconnaître dans le quiz »
- **Ce que ça ferme** : `AV-NATURE_IMAGE` du sous-test (y compris `1.3.8-AV-NATURE_IMAGE` et `1.3.9-AV-NATURE_IMAGE`) et `AV-INCERTAIN` pour cet élément
- **Effet sur la preuve** : `[decoration]` et `[test]` rendent le classement `declaratif` ; `[information]` permet un verdict `constate` après rejugement (l'agent compare lui-même l'alternative à l'image)
- **Résolution** : choix fermé, puis rejugement pour `[information]` : `[information]` → nouvel appel de l'agent sur l'élément avec la réponse, qui donne le `C` ou le `NC` du sous-test et le tag de `1.3.9` (et de `1.3.8` si `<canvas>` avec contenu interne) ; `[decoration]` → `NA-DECORATION` du sous-test et `1.3.9-NA-DECORATION` (et `1.3.8-NA-DECORATION` le cas échéant, le critère 1.2 juge l'alternative) ; `[test]` → `NA-CAPTCHA_OU_IMAGE_TEST` du sous-test et `1.3.9-NA-CAPTCHA_OU_IMAGE_TEST` (et `1.3.8-NA-CAPTCHA_OU_IMAGE_TEST` le cas échéant) ; `[nsp]` → `AV-NATURE_IMAGE` du sous-test et `1.3.9-AV-NATURE_IMAGE`. Un texte lisible dans l'image et absent de la page contredit `[decoration]` (`DECLARATION_CONTREDITE`, `E-13`).
- **Si « Je ne sais pas »** : `AV-NATURE_IMAGE` du sous-test et `1.3.9-AV-NATURE_IMAGE` (et `1.3.8-AV-NATURE_IMAGE` si applicable).
- **Pourquoi la machine ne peut pas le trouver** : l'agent a déjà analysé l'image, son alternative et son contexte sans pouvoir trancher ; le caractère purement décoratif, informatif ou d'épreuve dépend de l'intention de l'auteur.
- **Passage officiel** : « Image qui véhicule une information nécessaire à la compréhension du contenu auquel elle est associée. »

### Q-1.3-04 — Information métier ou signification d'un visuel ou d'un sigle
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`)
- **Information** : `information_image`
- **Pour** : contenu
- **Question** : Nous avons observé {élément} (capture jointe) portant le texte de remplacement « {alternative} ». Nous ne pouvons pas vérifier ce que cette image doit apprendre au visiteur ni si ce libellé ou sigle est exact et connu du public visé ({raison}). Que représente exactement cette image, et ce libellé est-il exact et compris par votre public ?
- **Réponse** : choix multiple : `[precision]` explication factuelle de l'information portée par l'image et du sens du sigle/libellé pour le public cible · `[erreur_connue]` l'alternative est inexacte ou reprend un code interne inconnu du public · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[precision]` symbole officiel DPE classe B ; le sigle DPE est défini dans la page et usuel pour le public » ; « `[precision]` la courbe montre une hausse de 12 % des demandes en 2025 » ; « `[erreur_connue]` code interne ERP_STAT_04 affiché par erreur dans alt »
- **Ce que ça ferme** : `AV-INFORMATION_IMAGE` du sous-test et `AV-INCERTAIN` pour cet élément
- **Effet sur la preuve** : le fait métier devient `declaratif` ; l'agent rejuge la pertinence à partir de ce fait (ou applique `siReponse` pour `[erreur_connue]`)
- **Résolution** : rejugement et choix fermé : `[precision]` → nouvel appel de l'agent sur cet élément (`C-ALTERNATIVE_PERTINENTE` ou `NC` du sous-test, et tag de `1.3.9`) ; `[erreur_connue]` → tag `NC` indiqué dans `siReponse` de l'agent (`NC-LANGUE_OU_INCOMPREHENSIBLE` ou `NC-INCOHERENTE_AVEC_IMAGE`) ; `[nsp]` → `AV-INFORMATION_IMAGE` du sous-test
- **Si « Je ne sais pas »** : `AV-INFORMATION_IMAGE` du sous-test ; transférable à l'auteur du contenu.
- **Pourquoi la machine ne peut pas le trouver** : l'image est affichée (ou exposée hors écran sans fichier lisible), mais vérifier son sens ou la compréhension d'un pictogramme propriétaire, d'un schéma technique ou d'un sigle interne demande un savoir métier absent de la page.
- **Passage officiel** : « Pour une image porteuse d’information, l’alternative textuelle apporte l’information nécessaire à la compréhension du contenu qu’elle véhicule ; »

### Q-1.3-05 — Image qui ne s'est pas affichée pendant l'audit
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`, image non chargée)
- **Information** : `information_image`
- **Pour** : développeur
- **Question** : L'image {élément} (adresse {adresse}, texte de remplacement « {alternative} ») ne s'est pas affichée pendant l'audit ({cause}). Pouvez-vous fournir une adresse accessible ou un accès en recette (`S-11`) pour charger ce fichier, indiquer ce que montre l'image, ou confirmer que le lien est cassé sur le site ?
- **Réponse** : accès ou fichier : `[fichier]` adresse accessible du fichier ou de la page en recette (ou autorisation réseau rétablie) · `[description]` ce que montre l'image, en une ou deux phrases · `[image_cassee]` le lien d'image est effectivement cassé ou obsolète sur le site · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[fichier]` autorisation IP ajoutée sur https://recette.exemple.fr/medias/plan-acces.png » ; « `[description]` plan d'accès : entrée par la rue de la Gare, parking à droite » ; « `[image_cassee]` ancienne image supprimée du serveur média »
- **Ce que ça ferme** : `AV-IMAGE_NON_CHARGEE` du sous-test (y compris `1.3.9-AV-IMAGE_NON_CHARGEE`) et `AV-ETAT_INACCESSIBLE` pour cet élément
- **Effet sur la preuve** : `[fichier]` permet un rejeu `constate` ; `[description]` rend le contenu de l'image `declaratif` ; `[image_cassee]` documente la limite
- **Résolution** : rejeu et rejugement : `[fichier]` → l'outil charge le fichier et l'agent rejuge l'élément (`C` ou `NC` du sous-test et de `1.3.9`, `constate`) ; `[description]` → nouvel appel de l'agent avec la description (`declaratif`) ; `[image_cassee]` ou `[nsp]` → `AV-IMAGE_NON_CHARGEE` du sous-test (et `1.3.9-AV-IMAGE_NON_CHARGEE`)
- **Si « Je ne sais pas »** : `AV-IMAGE_NON_CHARGEE` du sous-test (et `1.3.9-AV-IMAGE_NON_CHARGEE`) ; transférable au contact technique (`S-20`).
- **Pourquoi la machine ne peut pas le trouver** : la collecte a tenté de charger la ressource dans tous les états (cookies, comptes, tailles d'écran) et a échoué (erreur HTTP, blocage, format non rendu) ; sans accès au visuel, l'agent ne peut pas valider l'alternative.
- **Passage officiel** : « Pour chaque image, vérifier que l’alternative textuelle est pertinente ; »

### Q-1.3-06 — Contenu visuel des vues suivantes d'une image animée
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`, image animée sans captures multi-vues)
- **Information** : `contenu_image_animee`
- **Pour** : contenu
- **Question** : Nous avons observé {élément} (capture jointe), une image animée ({type}, durée {durée}) portant le texte de remplacement « {alternative} ». La collecte ne dispose que d'une capture fixe : les vues suivantes de l'animation affichent-elles des textes ou informations supplémentaires ? Si oui, lesquels ?
- **Réponse** : choix multiple : `[meme_info]` aucune information ni texte supplémentaire dans les autres vues · `[autres_infos]` liste factuelle des textes ou informations affichés sur les autres vues · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[meme_info]` simple effet de clignotement du même visuel » ; « `[autres_infos]` vue 2 : Jusqu'à -30 % ; vue 3 : Offre valable jusqu'au 15 mars »
- **Ce que ça ferme** : `AV-IMAGE_ANIMEE_INCOMPLETE` du sous-test pour cet élément
- **Effet sur la preuve** : rend le verdict `declaratif` sur les vues non capturées
- **Résolution** : rejugement : `[meme_info]` → l'agent juge l'alternative sur la seule vue capturée (`declaratif`) ; `[autres_infos]` → l'agent rejuge la pertinence et la concision au regard de toutes les informations listées (`declaratif`) ; `[nsp]` → `AV-IMAGE_ANIMEE_INCOMPLETE` du sous-test
- **Si « Je ne sais pas »** : `AV-IMAGE_ANIMEE_INCOMPLETE` du sous-test.
- **Pourquoi la machine ne peut pas le trouver** : la donnée `CAPTURE` actuelle ne capture qu'une vue fixe ; tant que l'échantillonnage multi-vues de `CAPTURE` n'est pas disponible dans la collecte, les informations apparaissant dans les vues suivantes d'un GIF, APNG, WebP ou SVG animé ne sont pas observables.
- **Passage officiel** : « Pour une image porteuse d’information, l’alternative textuelle apporte l’information nécessaire à la compréhension du contenu qu’elle véhicule ; »

### Q-1.3-07 — Images dans un cadre impossible à lire
- **Quand** : par élément (complément de `E-14` : réponse `[non_rejouable]` ou `[nsp]`)
- **Information** : `nature_contenu_cadre`
- **Pour** : développeur
- **Question** : Le contenu du cadre {élément} (capture jointe) n'a pas pu être lu, et l'accès n'a pas pu être donné (`E-14`). Ce contenu affiche-t-il des images qui apportent une information (graphique, pictogramme d'état, photo de produit, bouton en image) ? Donnez un exemple s'il y en a.
- **Réponse** : choix multiple : `[aucune]` aucune image, ou seulement des images décoratives · `[oui]` oui : lesquelles, avec leur texte de remplacement s'il est connu · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[aucune]` formulaire de paiement sans image hormis un logo décoratif » ; « `[oui]` logos des cartes acceptées, texte de remplacement inconnu » ; « `[oui]` carte interactive affichant des pictogrammes d'agences »
- **Ce que ça ferme** : `1.3.1-AV-FRAME_CONTENT_UNAVAILABLE` pour ce cadre (et `AV-ETAT_INACCESSIBLE` lorsque la réponse est `[aucune]`)
- **Effet sur la preuve** : `[aucune]` rend la fermeture de la branche `declaratif`
- **Résolution** : choix fermé : `[aucune]` → branche fermée pour ce cadre, sans tag 1.3 sur l'élément cadre (si aucun élément graphique n'existe ailleurs dans la page, les tags `NA` de page sur `"document"` peuvent alors être posés en `declaratif`) ; `[oui]` → `1.3.1-AV-FRAME_CONTENT_UNAVAILABLE` conservé avec la description jointe au rapport ; `[nsp]` → `1.3.1-AV-FRAME_CONTENT_UNAVAILABLE`. Une image chargée par ce cadre et observée dans `requetes_reseau` contredit `[aucune]` (`DECLARATION_CONTREDITE`, `E-13`).
- **Si « Je ne sais pas »** : `1.3.1-AV-FRAME_CONTENT_UNAVAILABLE`.
- **Pourquoi la machine ne peut pas le trouver** : le document du cadre est bloqué (en-tête de sécurité, erreur, connexion) et `E-14` n'a pas permis de lever le blocage ; seule l'équipe ou le prestataire sait si ce document affiche des images porteuses d'information.
- **Passage officiel** : « Pour chaque image porteuse d’information ayant une alternative textuelle, cette alternative est-elle pertinente (hors cas particuliers) ? »

## Couverture

| Point à couvrir | Origine | Questions | Si aucune question |
|---|---|---|---|
| I1 — environnement de test (base de référence) retenu pour le site | PROCESS.md section 5 | Q-1.3-01 | — |
| I2 — pages et images de CAPTCHA ou d'image-test | PROCESS.md section 5 et section 1.4 | Q-1.3-02, Q-1.3-03 (`[test]`) | — |
| I3 — intention de l'auteur pour une image ambiguë | PROCESS.md section 5 | Q-1.3-03 | — |
| I4 — information métier, sigle interne ou image hors écran sans fichier lisible | PROCESS.md section 5 | Q-1.3-04 | — |
| I5 — fichier ou contenu d'une image non chargée | PROCESS.md sections 3 et 5 | Q-1.3-05 | — |
| I6 — vues suivantes d'une image animée | PROCESS.md section 5 | Q-1.3-06 | — |
| I7 — présence d'images dans un cadre resté illisible | PROCESS.md section 5 | E-14, puis complément Q-1.3-07 | — |
| I8 — tiers fournisseur d'images, comptes, actions réelles et branches dynamiques | PROCESS.md section 5 | S-11 à S-15 (socle), E-01 à E-16 (exploration.md) | — : socle commun et questions d'exploration (liens dans collecte.json) |
| I9 — restitution réelle par lecteur d'écran (1.3.8, `title` seul) | PROCESS.md section 5 | — | aucune question possible : mesure d'outil (`LECTEUR_ECRAN`) que le client ne peut ni fournir ni remplacer ; tag commun `AV-HORS_OUTIL` tant que le rendu manque |
| `AGENT_INCERTAIN` | collecte.json | Q-1.3-03, Q-1.3-04, Q-1.3-05, Q-1.3-06 | — |
| `INPUT_LISTENERS` | collecte.json | E-01 | — : question d'exploration, lien dans collecte.json |
| `SENSITIVE_CONTROLS` | collecte.json | E-02 | — : question d'exploration, lien dans collecte.json |
| `UNEXPLORED_CONTROLS` | collecte.json | E-03 | — : question d'exploration, lien dans collecte.json |
| `TIMER_PENDING` | collecte.json | E-04 | — : question d'exploration, lien dans collecte.json |
| `INTERVAL_UNOBSERVED` | collecte.json | E-05 | — : question d'exploration, lien dans collecte.json |
| `IO_NOT_INTERSECTED` | collecte.json | E-06 | — : question d'exploration, lien dans collecte.json |
| `UNEXECUTED_CODE` | collecte.json | E-07 | — : question d'exploration, lien dans collecte.json |
| `UNLOADED_CHUNK_CODE` | collecte.json | E-08 | — : question d'exploration, lien dans collecte.json |
| `TEMPLATE_NOT_OBSERVED` | collecte.json | E-09 | — : question d'exploration, lien dans collecte.json |
| `CSP_ORIGIN_NOT_OBSERVED` | collecte.json | E-10 | — : question d'exploration, lien dans collecte.json |
| `VARY_USER_AGENT` | collecte.json | E-11 | — : question d'exploration, lien dans collecte.json |
| `DECLARED_ELEMENT_NOT_FOUND` | collecte.json | E-12 | — : question d'exploration, lien dans collecte.json |
| `DECLARATION_CONTREDITE` | collecte.json | E-13 | — : question d'exploration, lien dans collecte.json |
| `FRAME_CONTENT_UNAVAILABLE` | collecte.json | E-14, complément Q-1.3-07 | — : question d'exploration (lien dans collecte.json) + complément si accès impossible |
| `CROSS_ORIGIN_CONTENT` | collecte.json | E-15 | — : question d'exploration, lien dans collecte.json |
| `INTERACTIVE_CANVAS` | collecte.json | E-16 | — : question d'exploration, lien dans collecte.json |
| `1.3.1-AV-BASE_REFERENCE_NON_DECLAREE`, `1.3.8-AV-BASE_REFERENCE_NON_DECLAREE` | tags.json | Q-1.3-01 | — |
| `1.3.1-AV-NATURE_IMAGE` à `1.3.9-AV-NATURE_IMAGE` | tags.json | Q-1.3-03 (et Q-1.3-02 pour CAPTCHA/image-test) | — |
| `1.3.1-AV-INFORMATION_IMAGE` à `1.3.7-AV-INFORMATION_IMAGE` | tags.json | Q-1.3-04 | — |
| `1.3.1-AV-IMAGE_NON_CHARGEE` à `1.3.6-AV-IMAGE_NON_CHARGEE`, `1.3.9-AV-IMAGE_NON_CHARGEE` | tags.json | Q-1.3-05 | — |
| `1.3.1-AV-IMAGE_ANIMEE_INCOMPLETE` à `1.3.7-AV-IMAGE_ANIMEE_INCOMPLETE` | tags.json | Q-1.3-06 | — |
| `1.3.1-AV-INPUT_LISTENERS` à `1.3.1-AV-DECLARATION_CONTREDITE` (13 tags d'exploration) | tags.json | E-01 à E-13 selon le code | — : question d'exploration |
| `1.3.1-AV-FRAME_CONTENT_UNAVAILABLE` | tags.json | E-14, complément Q-1.3-07 | — |
| `1.3.1-AV-CROSS_ORIGIN_CONTENT` à `1.3.9-AV-CROSS_ORIGIN_CONTENT` | tags.json | E-15 | — : question d'exploration |
| `1.3.7-AV-INTERACTIVE_CANVAS` | tags.json | E-16 | — : question d'exploration |
| `AV-DECLARATION_MANQUANTE` (commun) | tags communs | Q-1.3-01, Q-1.3-02, Q-1.3-03, Q-1.3-04, Q-1.3-06, Q-1.3-07, E-13, E-15 | — |
| `AV-ETAT_INACCESSIBLE` (commun) | tags communs | S-11 à S-15 (socle), E-02, E-14, Q-1.3-05, Q-1.3-07 | — |
| `AV-BRANCHE_NON_EXPLOREE` (commun) | tags communs | E-01, E-03 à E-12, E-16 | — : questions d'exploration |
| `AV-HORS_OUTIL` (commun : 1.3.8 et `title` seul) | tags communs | — | aucune question possible : mesure d'outil (`LECTEUR_ECRAN` absent de la collecte) |
| États `COOKIES_ACCEPTES`, `COOKIES_REFUSES`, `TAILLES_ECRAN`, `ETATS_INTERACTIFS` | collecte.json | — | aucune question nécessaire : la collecte les produit seule |
| État `CHAQUE_COMPTE` | collecte.json | S-13 (socle) | — : comptes de test déjà demandés par le socle commun |
| Rendu `LECTEUR_ECRAN` | collecte.json | — | aucune question possible : rendu absent de la collecte (`AV-HORS_OUTIL`) |
