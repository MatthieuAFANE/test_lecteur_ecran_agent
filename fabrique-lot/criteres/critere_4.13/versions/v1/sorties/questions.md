# Critère 4.13 — questions avant audit

> Chaque média temporel et non temporel est-il compatible avec les technologies d’assistance (hors cas particuliers) ?

## Ce que l’audit fait sans le client

Inventaire des supports, lecteurs et alternatives, vérification de l’API et de la restitution disponible, essais des fonctions et des destinations, contrôle de l’adjacence et du remplacement. Les réponses déjà obtenues au cadrage et les scénarios d’exploration sont réutilisés.

## Ce qui demande le client

Les faits résiduels et leurs tags figurent sous chaque question. Un suffixe `AV-…` désigne le tag du sous-test où ce fait est décisif. `AV-NATURE_MEDIA_INDETERMINEE` existe pour les deux sous-tests. `AV-MECANISME_NON_VERIFIE` est propre à 4.13.2. Pour l’exploration, voir la couverture.

## Questions

### Q-4.13-01 — Rôle du média
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), si l’usage décoratif reste plausible et décisif après observation.
- **Information** : `fonction_editoriale_media_temporel`
- **Pour** : contenu
- **Question** : Quel message, signal ou usage {élément} apporte-t-il dans {état} ? S’il sert d’habillage ou reprend un passage déjà présenté, indiquez son rôle et le passage concerné.
- **Réponse** : `[habillage]` habillage seul, avec contexte · `[reprise]` information reprise, emplacement et éventuelle fonction propre · `[usage]` information, signal ou fonction utile · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[usage]` le signal indique la fin d’un tour ».
- **Ce que ça ferme** : `AV-USAGE_DECORATIF`.
- **Effet sur la preuve** : comparaison vérifiée `constate`, fait éditorial seulement établi par réponse `declaratif`.
- **Résolution** : rejugement. `[habillage]` → vérifier l’usage exclusif avant `NA-DECORATIF`. `[reprise]` → comparer les informations et fonctions avant d’appliquer le cas particulier. `[usage]` → juger le média applicable. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-USAGE_DECORATIF`.
- **Pourquoi la machine ne peut pas le trouver** : le contexte, les contenus et les interactions ont été examinés. La signification éditoriale du signal ou de la scène demeure absente des contenus et de l’aide.
- **Passage officiel** : « utilisé à des fins décoratives (c’est-à-dire qu’il n’apporte aucune information) »

### Q-4.13-02 — Procédé du contenu animé
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), si le classement reste décisif après lecture du code et des rendus, puis E-16 si applicable.
- **Information** : `mode_diffusion_media_temporel` (volet production)
- **Pour** : développeur
- **Question** : Comment le contenu animé {élément} est-il produit ? Donnez le procédé et un repère de la version observée.
- **Réponse** : `[sequence]` séquence préparée ou vidéo rejouée · `[animation]` animation d’images générée, avec mécanisme · `[application]` contenu consulté ou manipulé, avec les fonctions qui le montrent · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[sequence]` dessin animé exporté puis joué à partir d’un fichier versionné ».
- **Ce que ça ferme** : `AV-NATURE_MEDIA_INDETERMINEE`.
- **Effet sur la preuve** : procédé vérifié `constate`, procédé établi par déclaration seule `declaratif`.
- **Résolution** : rejugement. `[sequence]` → vérifier le média temporel. `[animation]` → écarter la simple animation de l’inventaire des médias temporels et examiner séparément tout contenu non temporel établi. `[application]` → classer selon l’usage et le support documentés. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-NATURE_MEDIA_INDETERMINEE`.
- **Pourquoi la machine ne peut pas le trouver** : le rendu et le code accessible ne distinguent pas le procédé de production, par exemple quand les deux empruntent la même bibliothèque opaque.
- **Passage officiel** : « les gif animés, les animations d’images réalisées par JavaScript ou CSS ne sont pas considérés comme étant des médias temporels. »

### Q-4.13-03 — Média desservi par une voie
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), si la voie lue reste ambiguë après comparaison.
- **Information** : `association_alternative_media_temporel`
- **Pour** : contenu
- **Question** : À quel média et à quelle édition {voie candidate} est-elle destinée ? Indiquez un repère qui la relie au média, ou son autre usage.
- **Réponse** : `[dedie]` une édition, avec repère · `[commun]` plusieurs médias ou éditions, avec leurs repères · `[distinct]` autre média ou usage indépendant · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[commun]` le tableau dessert les cartes des trois régions, repérées dans son en-tête ».
- **Ce que ça ferme** : `AV-ASSOCIATION_ALTERNATIVE`.
- **Effet sur la preuve** : le rattachement uniquement déclaré est `declaratif`. Les fonctions et le parcours restent à vérifier.
- **Résolution** : rejugement. `[dedie]` et `[commun]` → comparer pour chaque média établi. `[distinct]` → écarter cette candidate et juger les autres voies. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-ASSOCIATION_ALTERNATIVE`.
- **Pourquoi la machine ne peut pas le trouver** : la destination a été suivie et l’offre comparée. Les libellés, contenus et repères accessibles ne suffisent pas à relier la bonne édition.
- **Passage officiel** : « Une alternative compatible avec une API d’accessibilité permet d’accéder aux mêmes fonctionnalités. »

### Q-4.13-04 — Exemplaire ou preuve technique ciblée
- **Quand** : par élément (déclencheur : `MEDIA_EXTERNAL` ou `AGENT_INCERTAIN`), après les essais ciblés et les questions d’accès plus précises.
- **Information** : `acces_media_temporel_et_alternatives`
- **Pour** : développeur
- **Question** : L’essai de {fonction ou configuration} sur {élément} s’est arrêté à {obstacle}. Quelle pièce de la version publiée montre le fait demandé, ou quel accès de test permet de l’observer sur cet exemplaire exact ?
- **Réponse** : `[acces]` accès ciblé et étapes fictives · `[temoin]` pièce de la version avec repères · `[indisponible]` retrait ou blocage public, état et cause · `[impossible]` preuve et accès impossibles, avec raison · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[temoin]` configuration Flash déployée avec version et valeur appliquée de `wmode` », « `[temoin]` trace d’API du changement de piste sur la combinaison indiquée ».
- **Ce que ça ferme** : `AV-MEDIA_EXTERNAL` ou `AV-MEDIA_NON_VERIFIABLE` selon le support.
- **Effet sur la preuve** : rejeu ou pièce mesurée `constate`. Un inventaire des fonctions seulement déclaré peut renseigner la comparaison avec une voie observée.
- **Résolution** : rejeu ou rejugement selon la pièce fournie. `[acces]` → rejouer. `[temoin]` → juger le seul fait établi. `[indisponible]` → vérifier le retrait ou l’obstacle public et recenser les voies restantes. `[impossible]` et `[nsp]` → garder le tag AV prévu si décisif.
- **Si « Je ne sais pas »** : `AV-MEDIA_EXTERNAL` pour un support externe ou trop long avec lien vérifié, `AV-MEDIA_NON_VERIFIABLE` pour l’opacité propre à l’exemplaire.
- **Pourquoi la machine ne peut pas le trouver** : le support, ses commandes ou sa configuration effective restent illisibles après les tentatives sur l’exemplaire, avec les accès et états déjà disponibles.
- **Passage officiel** : « Le nom, le rôle, la valeur, le paramétrage et les changements d’états des composants d’interfaces sont accessibles aux technologies d’assistance via une API d’accessibilité »

### Q-4.13-05 — Contenu d’une destination illisible
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), après activation obtenue et essais sur la cible adaptée au même public, hors cadre relevant de E-14.
- **Information** : `version_alternative_media`
- **Pour** : développeur
- **Question** : À {destination}, atteinte par {élément}, quel contenu reçoit le public de ce média ? Donnez un témoin de la version servie ou un accès fictif ciblé en précisant {obstacle}.
- **Réponse** : `[acces]` accès à la même destination et étapes · `[temoin]` contenu, commandes et version · `[autre]` autre contenu, lequel · `[indisponible]` destination également indisponible au public, avec cause · `[impossible]` preuve indisponible, avec raison · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[temoin]` le bouton ouvre un tableau filtrable, dont voici la version publiée avec données fictives ».
- **Ce que ça ferme** : `AV-CIBLE_ALTERNATIVE_ILLISIBLE`.
- **Effet sur la preuve** : accès rejoué `constate`. Fait suffisant seulement déclaré `declaratif`.
- **Résolution** : rejeu ou rejugement selon la pièce fournie. `[acces]` → rejouer la destination. `[temoin]` → juger dans les limites de la pièce. `[autre]` et `[indisponible]` → vérifier le fait et réévaluer les voies, dont toute alternative compatible établie indépendamment. `[impossible]` et `[nsp]` → garder le tag AV prévu si décisif.
- **Si « Je ne sais pas »** : `AV-CIBLE_ALTERNATIVE_ILLISIBLE`.
- **Pourquoi la machine ne peut pas le trouver** : l’activation et le suivi de la destination ont réussi jusqu’à un obstacle dont les essais n’établissent pas s’il affecte le public et qui empêche de lire le contenu.
- **Passage officiel** : « L’alternative est accessible via un lien ou bouton adjacent »

### Q-4.13-06 — Sens d’une commande ou d’un résultat
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), après essais et lecture de l’aide.
- **Information** : `sens_information_media_temporel`
- **Pour** : développeur
- **Question** : Pour {élément}, que signifie {repère} pour le public ? Si ce repère commande une opération, donnez la règle et un exemple fictif d’entrée et de résultat.
- **Réponse** : `[donnee]` définition, unité ou relation · `[operation]` règle, entrée fictive et résultat · `[habillage]` rôle exclusivement visuel ou sonore · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[operation]` le secteur de test A filtre les lignes et recalcule le total ».
- **Ce que ça ferme** : `AV-FONCTION_MEDIA`.
- **Effet sur la preuve** : fait métier seulement expliqué `declaratif`. Essai vérifié `constate`.
- **Résolution** : rejugement. `[donnee]` → comparer la valeur exposée à la donnée attendue. `[operation]` → essayer l’entrée si possible et comparer les résultats. `[habillage]` → écarter le repère de la comparaison si le contexte le confirme. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-FONCTION_MEDIA`.
- **Pourquoi la machine ne peut pas le trouver** : elle a obtenu le comportement et lu les traces disponibles. La règle métier ou l’unité qui donne son sens au résultat n’y figure pas.
- **Passage officiel** : « permet d’accéder aux mêmes fonctionnalités. »

### Q-4.13-07 — Substitution à effet différé
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), après activation et essais des effets différés connus, si l’effet déployé reste décisif.
- **Information** : `mecanisme_remplacement_image_texte`
- **Pour** : développeur
- **Question** : Après l’activation observée de {élément}, quelle version est réellement présentée à la place de {média}, pour quel état de compte ou de session ? Si l’effet diffère, indiquez ce qui est présenté, avec un témoin de la version déployée si disponible.
- **Réponse** : `[remplace]` version substituée et condition vérifiable · `[autre]` autre effet, lequel · `[production_seule]` effet propre à la production, avec version, condition et témoin si possible · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[remplace]` la préférence enregistrée sert la version texte au prochain chargement, voir le témoin joint ».
- **Ce que ça ferme** : `4.13.2-AV-MECANISME_NON_VERIFIE`.
- **Effet sur la preuve** : remplacement vérifié `constate`. Une réponse seule peut préciser la condition d’usage avec preuve `declaratif`.
- **Résolution** : rejugement, puis rejeu si un repère nouveau le permet. `[remplace]` et `[production_seule]` → vérifier le remplacement effectif et la compatibilité de la voie. Garder AV si l’un des faits décisifs manque. `[autre]` → évaluer l’effet attesté et les voies restantes. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `4.13.2-AV-MECANISME_NON_VERIFIE`.
- **Pourquoi la machine ne peut pas le trouver** : l’activation est attestée. Les rechargements et sessions disponibles ne révèlent pas l’effet de la préférence persistante sur le public concerné.
- **Passage officiel** : « Un mécanisme permet de remplacer le média temporel ou non temporel par son alternative. »

### Q-4.13-08 — Différence dans une variante inaccessible
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), pour une variante attestée, y compris un écart de production, après réutilisation du socle, des réponses sur les écarts et des scénarios applicables.
- **Information** : `medias_synchronises_non_observables`
- **Pour** : chef de projet
- **Question** : Pour {élément} dans {variante attestée}, quelle différence subsiste sur {média, interface, fonction ou accès précis} par rapport à la capture jointe ? Donnez un repère de version ou une pièce ciblée.
- **Réponse** : `[identique]` fait visé inchangé, avec repère de version · `[difference]` fait ajouté, retiré ou modifié, avec témoin ou accès ciblé si disponible · `[non_rejouable]` variante inaccessible, avec éléments connus et raison · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[difference]` le lecteur de production a un sélecteur supplémentaire, visible sur cette capture de la version publiée ».
- **Ce que ça ferme** : `AV-VARIANTE_NON_OBSERVABLE`.
- **Effet sur la preuve** : rejeu vérifié `constate`, identité ou écart seulement déclaré `declaratif` si suffisamment précis.
- **Résolution** : rejugement. `[identique]` → étendre les constats aux seuls faits identiques établis. `[difference]` → juger la pièce ou rejouer l’accès. `[non_rejouable]` → retenir les faits suffisants et garder AV sur les autres faits décisifs. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-VARIANTE_NON_OBSERVABLE`.
- **Pourquoi la machine ne peut pas le trouver** : la variante est connue. Les accès et rejeux disponibles n’exposent pas la configuration, les fonctions ou la voie propre à cette variante.
- **Passage officiel** : « Retrouver dans le document les médias temporels et non temporels »

### Q-4.13-09 — Fait précis dans un état non rejouable
- **Quand** : par élément (complément de E-01 à E-12 ou E-16 : état lié identifié, toujours non rejouable et fait propre à 4.13 encore décisif après lecture de la réponse).
- **Information** : `medias_synchronises_branche_inaccessible`
- **Pour** : développeur
- **Question** : Dans {état non rejouable}, quel changement affecte {propriété, commande, résultat restitué ou voie alternative précise} par rapport au relevé joint ? Précisez le composant ou le résultat concerné, avec une pièce de cet état si possible.
- **Réponse** : `[rien_de_plus]` fait demandé inchangé, avec repère · `[description]` différence et côté concerné, avec témoin si disponible · `[sans_media]` aucun média concerné, avec résultat réel · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[description]` une commande ouvre le tableau équivalent, voir l’état et le relevé d’API joints ».
- **Ce que ça ferme** : `AV-ETAT_MEDIA_NON_REJOUABLE` sur le fait visé.
- **Effet sur la preuve** : partie mesurée `constate`, fait suffisant seulement décrit `declaratif`.
- **Résolution** : rejugement. `[rien_de_plus]` → reporter les seuls faits établis comme identiques. `[description]` → juger la différence, y compris une preuve d’exposition si nécessaire. `[sans_media]` → fermer la piste si le fait suffit et concorde. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-ETAT_MEDIA_NON_REJOUABLE`.
- **Pourquoi la machine ne peut pas le trouver** : le scénario a déjà été traité. L’état demeure inaccessible et la première réponse ne donne pas la propriété d’interface ou de voie demandée.
- **Passage officiel** : « Vérifier le nom, le rôle, le paramétrage et les changements d’états des composants d’interface »

### Q-4.13-10 — Média ou alternative dans un cadre illisible
- **Quand** : par élément (complément de E-14 : document toujours inaccessible après traitement de l’accès, contenu précis décisif).
- **Information** : `nature_contenu_cadre`
- **Pour** : développeur
- **Question** : Le cadre {élément} présente-t-il {média ou alternative soupçonnés} ? Si oui, précisez la version et {commande, résultat ou voie} avec une pièce ciblée si elle existe.
- **Réponse** : `[media]` média et interface, avec repères · `[alternative]` alternative du média identifié, avec commandes et accès · `[aucun]` autre contenu, lequel · `[impossible]` contenu connu en partie, avec raison · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[alternative]` le cadre contient le tableau de la carte, avec le même filtre ».
- **Ce que ça ferme** : `AV-CONTENU_CADRE_ILLISIBLE`.
- **Effet sur la preuve** : pièce vérifiée `constate`, fait suffisant seulement déclaré `declaratif`.
- **Résolution** : rejugement. `[media]` et `[alternative]` → inventorier et vérifier les preuves disponibles. `[aucun]` → fermer la piste ciblée si le contenu déclaré concorde. `[impossible]` et `[nsp]` → garder le tag AV prévu sur le fait décisif.
- **Si « Je ne sais pas »** : `AV-CONTENU_CADRE_ILLISIBLE`.
- **Pourquoi la machine ne peut pas le trouver** : E-14 a traité l’accès. Le document interne reste illisible et les éléments externes ne donnent pas son contenu précis.
- **Passage officiel** : « Retrouver dans le document les médias temporels et non temporels »

### Q-4.13-11 — Responsabilité sur le contenu d’un domaine tiers
- **Quand** : par élément (complément de E-15 : la réponse sur le domaine, déjà reçue ou mutualisée, ne suffit pas pour l’occurrence et la règle générale applicable est décisive).
- **Information** : `relation_domaine_tiers` (volet contenu)
- **Pour** : juridique
- **Question** : Pour {occurrence et version} livrée par {domaine}, qui a produit, commandé ou financé le contenu ou le lecteur visé, et qui peut en demander la modification ?
- **Réponse** : `[organisme]` produit, commandé ou financé par l’organisme ou son prestataire · `[controle]` droit de modification ou de paramétrage, avec précision · `[aucun]` ni financé, ni développé, ni contrôlé, avec les faits · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[organisme]` notre organisme a commandé ce lecteur, hébergé par le prestataire ».
- **Ce que ça ferme** : `AV-ORIGINE_CONTENU_TIERS`.
- **Effet sur la preuve** : fixe le périmètre selon le dossier, avec preuve `declaratif` pour les seuls faits déclarés.
- **Résolution** : rejugement. `[organisme]` et `[controle]` → appliquer la règle au fait établi et juger les occurrences incluses. `[aucun]` → appliquer l’exclusion commune si la règle et les faits la justifient pour cette occurrence. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-ORIGINE_CONTENU_TIERS`.
- **Pourquoi la machine ne peut pas le trouver** : l’origine et le rôle du fournisseur au niveau du domaine ne révèlent pas les droits et responsabilités sur cette version.
- **Passage officiel** : « Retrouver dans le document les médias temporels et non temporels » pour l’inventaire. L’exclusion éventuelle vient du dossier d’audit.

### Q-4.13-12 — Responsabilité sur un contenu tiers servi par le site
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), provenance tierce étayée malgré une adresse de même origine, avec règle générale décisive et faits de contenu manquants.
- **Information** : `relation_domaine_tiers` (volet contenu)
- **Pour** : juridique
- **Question** : {Occurrence et version} est servie par le site et {indice} indique une provenance tierce. Qui l’a produite, commandée ou financée et qui peut en demander la modification ?
- **Réponse** : `[organisme]` produit, commandé ou financé par l’organisme ou son prestataire · `[controle]` pouvoir de modification ou de paramétrage, avec précision · `[aucun]` ni financé, ni développé, ni contrôlé, avec les faits · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[controle]` le contrat permet de faire modifier les commandes du lecteur partenaire hébergé chez nous ».
- **Ce que ça ferme** : `AV-ORIGINE_CONTENU_TIERS`.
- **Effet sur la preuve** : fixe le périmètre selon le dossier, avec preuve `declaratif` pour les faits seulement déclarés.
- **Résolution** : rejugement. `[organisme]` et `[controle]` → appliquer la règle et juger les occurrences incluses. `[aucun]` → appliquer l’exclusion commune si la règle et les faits la justifient pour cette occurrence. `[nsp]` → garder le tag AV prévu.
- **Si « Je ne sais pas »** : `AV-ORIGINE_CONTENU_TIERS`.
- **Pourquoi la machine ne peut pas le trouver** : l’hébergement et l’indice de provenance ne documentent ni la commande du contenu, ni son financement, ni les droits de modification.
- **Passage officiel** : « Retrouver dans le document les médias temporels et non temporels » pour l’inventaire. L’exclusion éventuelle vient du dossier d’audit.

### Q-4.13-13 — Combinaison spécifique de référence
- **Quand** : par élément (déclencheur : `AGENT_INCERTAIN`), configuration spécifique invoquée, détail mutualisé manquant et essai décisif réalisable après précision.
- **Information** : `base_reference_ta`
- **Pour** : développeur
- **Question** : Quelle combinaison spécifique évoquée dans {référence} a servi à tester {élément ou voie} ? Indiquez système, navigateur, aide technique, versions, langue et périmètre de cet essai.
- **Réponse** : `[defaut]` base RGAA 4.1.2 · `[specifique]` combinaison et périmètre exacts, avec référence · `[nsp]` je ne sais pas
- **Exemples proposés** : « `[specifique]` la fiche du lecteur en français indique le système, le navigateur et le lecteur d’écran, avec leurs versions ».
- **Ce que ça ferme** : `AV-BASE_REFERENCE_TA`.
- **Effet sur la preuve** : précise la portée de l’essai. Un essai effectué donne un constat.
- **Résolution** : rejeu. `[defaut]` → utiliser la base RGAA. `[specifique]` → vérifier la référence et essayer la combinaison applicable. `[nsp]` → garder le tag AV prévu si cette combinaison reste décisive.
- **Si « Je ne sais pas »** : `AV-BASE_REFERENCE_TA` quand cette configuration préalable demeure décisive.
- **Pourquoi la machine ne peut pas le trouver** : les documents et réponses mutualisées indiquent qu’une combinaison particulière existe, sans donner les versions ni la langue retenues pour cet usage.
- **Passage officiel** : « la façon dont la technologie est utilisée a été testée dans une perspective d’interopérabilité avec des utilisateurs des technologies d’assistance dans la ou les langues du contenu »

## Couverture

| Point à couvrir | Origine | Questions | Si aucune question |
|---|---|---|---|
| Usage décoratif et nature du média (`4.13.1-AV-USAGE_DECORATIF`, `4.13.2-AV-USAGE_DECORATIF`, `4.13.1-AV-NATURE_MEDIA_INDETERMINEE`, `4.13.2-AV-NATURE_MEDIA_INDETERMINEE`) | PROCESS.md §2A1 | Q-4.13-01, Q-4.13-02 | Constater d’abord l’usage et le procédé. |
| Association de la voie, sens métier (`4.13.1-AV-ASSOCIATION_ALTERNATIVE`, `4.13.2-AV-ASSOCIATION_ALTERNATIVE`, `4.13.1-AV-FONCTION_MEDIA`, `4.13.2-AV-FONCTION_MEDIA`) | PROCESS.md §2A4–A5 | Q-4.13-03, Q-4.13-06 | Lire l’aide, les cibles et les états atteints. |
| Support, interface, `wmode` effectif (`4.13.1-AV-MEDIA_NON_VERIFIABLE`, `4.13.2-AV-MEDIA_NON_VERIFIABLE`) | PROCESS.md §2A2–A4 | Q-4.13-04, `MEDIA_EXTERNAL` ou `AGENT_INCERTAIN` | Essais et configuration observable d’abord. |
| Cible activée et illisible, effet différé (`4.13.1-AV-CIBLE_ALTERNATIVE_ILLISIBLE`, `4.13.2-AV-CIBLE_ALTERNATIVE_ILLISIBLE`, `4.13.2-AV-MECANISME_NON_VERIFIE`) | PROCESS.md §2B1–B4 | Q-4.13-05, Q-4.13-07 (`mecanisme_remplacement_image_texte`) | Suivi, rechargement et états autorisés d’abord. |
| Variante et écart de production attestés (`4.13.1-AV-VARIANTE_NON_OBSERVABLE`, `4.13.2-AV-VARIANTE_NON_OBSERVABLE`) | PROCESS.md §2C | Q-4.13-08 | Réutiliser S-05, S-10 à S-15, les faits d’écart et les rejeux disponibles. |
| Fait dans un état identifié non rejouable (`4.13.1-AV-ETAT_MEDIA_NON_REJOUABLE`, `4.13.2-AV-ETAT_MEDIA_NON_REJOUABLE`) | PROCESS.md §2C | Q-4.13-09 | Seulement en complément d’un scénario traité. |
| Contenu d’un cadre resté illisible (`4.13.1-AV-CONTENU_CADRE_ILLISIBLE`, `4.13.2-AV-CONTENU_CADRE_ILLISIBLE`) | PROCESS.md §2C | E-14, puis Q-4.13-10 | Le complément porte sur le contenu. |
| Relation à un domaine ou à un contenu précis (`4.13.1-AV-ORIGINE_CONTENU_TIERS`, `4.13.2-AV-ORIGINE_CONTENU_TIERS`) | Dossier d’audit, PROCESS.md §2A1 | E-15 ou réponse mutualisée, puis Q-4.13-11 ou Q-4.13-12 selon l’origine | Réutiliser tout fait de périmètre établi. |
| Configuration spécifique décisive (`4.13.1-AV-BASE_REFERENCE_TA`, `4.13.2-AV-BASE_REFERENCE_TA`) | PROCESS.md §5 | Réponse mutualisée `base_reference_ta`, puis Q-4.13-13 | Base RGAA en l’absence de configuration spécifique invoquée. |
| `AGENT_INCERTAIN` | collecte.json | Q-4.13-01 à Q-4.13-08, Q-4.13-12 ou Q-4.13-13 selon le fait | Pas de question pour une seule incertitude de jugement. |
| `INPUT_LISTENERS` | collecte.json | E-01 | Tag `<sous-test>-AV-INPUT_LISTENERS` si lié et décisif. |
| `SENSITIVE_CONTROLS` | collecte.json | E-02 | Tag `<sous-test>-AV-SENSITIVE_CONTROLS` si lié et décisif. |
| `UNEXPLORED_CONTROLS` | collecte.json | E-03 | Tag `<sous-test>-AV-UNEXPLORED_CONTROLS` si lié et décisif. |
| `TIMER_PENDING` | collecte.json | E-04 | Tag `<sous-test>-AV-TIMER_PENDING` si lié et décisif. |
| `INTERVAL_UNOBSERVED` | collecte.json | E-05 | Tag `<sous-test>-AV-INTERVAL_UNOBSERVED` si lié et décisif. |
| `IO_NOT_INTERSECTED` | collecte.json | E-06 | Tag `<sous-test>-AV-IO_NOT_INTERSECTED` si lié et décisif. |
| `UNEXECUTED_CODE` | collecte.json | E-07 | Tag `<sous-test>-AV-UNEXECUTED_CODE` si lié et décisif. |
| `UNLOADED_CHUNK_CODE` | collecte.json | E-08 | Tag `<sous-test>-AV-UNLOADED_CHUNK_CODE` si lié et décisif. |
| `TEMPLATE_NOT_OBSERVED` | collecte.json | E-09 | Tag `<sous-test>-AV-TEMPLATE_NOT_OBSERVED` si lié et décisif. |
| `CSP_ORIGIN_NOT_OBSERVED` | collecte.json | E-10 | Tag `<sous-test>-AV-CSP_ORIGIN_NOT_OBSERVED` si lié et décisif. |
| `VARY_USER_AGENT` | collecte.json | E-11 | Tag `<sous-test>-AV-VARY_USER_AGENT` si lié et décisif. |
| `DECLARED_ELEMENT_NOT_FOUND` | collecte.json | E-12 | Tag `<sous-test>-AV-DECLARED_ELEMENT_NOT_FOUND` si lié et décisif. |
| `DECLARATION_CONTREDITE` | collecte.json | E-13 | Tag `<sous-test>-AV-DECLARATION_CONTREDITE` si lié et décisif. |
| `FRAME_CONTENT_UNAVAILABLE` | collecte.json | E-14 | Tag `<sous-test>-AV-FRAME_CONTENT_UNAVAILABLE` pour le blocage lié et décisif. |
| `CROSS_ORIGIN_CONTENT` | collecte.json | E-15 | Tag `<sous-test>-AV-CROSS_ORIGIN_CONTENT` pour le volet domaine lié et décisif. |
| `INTERACTIVE_CANVAS` | collecte.json | E-16 | Tag `<sous-test>-AV-INTERACTIVE_CANVAS` si lié et décisif. |
| Mesure impossible, dont restitution réelle | PROCESS.md §2A4 et §6 | — | `AV-HORS_OUTIL` sur le fait décisif non mesuré, sauf tag plus précis. |
| État inaccessible, branche non explorée ou déclaration manquante | Tags communs | Question E ou Q liée lorsque disponible | `AV-ETAT_INACCESSIBLE`, `AV-BRANCHE_NON_EXPLOREE` ou `AV-DECLARATION_MANQUANTE` en l’absence de tag propre plus précis. |
