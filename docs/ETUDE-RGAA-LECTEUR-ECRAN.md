# Étude — Tests lecteur d'écran autonomes par agent IA pour le RGAA 4.1.2

## 1. Synthèse décisionnelle

- **Automatisation possible ?** **Oui à ~75–85 %** (et jusqu'à ~95 % sur des pages sans plug-ins/widgets opaques) grâce à un entonnoir à 3 étages combinant pré-filtrage DOM/AOM, pilote lecteur d'écran réel ciblé et jugement par agent IA muni des skills de `rgaa-fabrique-test`.
- **100 % sans humain possible ?** **Non.** Un résiduel incompressible (~10–25 %) demeure : échec sur NVDA seul nécessitant un test croisé VoiceOver/JAWS, contenus opaques/plug-ins, composants JS hautement personnalisés où le pilotage peut échouer, ou faits métier/juridiques.
- **Principe directeur retenu** : l'humain n'intervient qu'en **dernier recours**, sur une **fiche prémâchée** (capture, protocole clavier exact, observations déjà faites par la machine, réponse fermée en 1 clic `siReponse` à 0 token ou copier-coller du Visualiseur de parole NVDA).

## 2. Pistes écartées vs retenues

### Pistes écartées (pour la preuve de restitution RGAA)
1. **Arbre d'accessibilité Playwright/CDP seul** : insuffisant pour valider un `C` RGAA (un attribut dans l'AOM Chromium peut ne pas être restitué sous NVDA/Firefox). **Conservé uniquement en Étage 1** comme pré-filtre (voies HTML natives sûres et défauts manifestes).
2. **Lecteur d'écran virtuel (`@guidepup/virtual-screen-reader`)** : simule des règles théoriques sans API plateforme (MSAA/IAccessible2) ni tampon virtuel réel → aucune valeur probante RGAA.
3. **NVDA sous Wine** : non fonctionnel (Wine n'implémente pas les couches MSAA/UIA/hooks Windows requis par NVDA).
4. **Orca Linux seul pour la base bureau par défaut** : Orca ne fait pas partie de la base de référence bureau par défaut du RGAA 4.1.2 (sauf environnement maîtrisé Linux). Utilisé ici comme **pilote live de validation de chaîne sur Linux**, avec garde-fou explicite `dansBaseReferenceRGAA`.
5. **Capture audio + Speech-to-Text (Whisper)** : lent, fragile, inutile alors que NVDA et Orca produisent directement du texte exact avant synthèse vocale.
6. **Parsing brut de `nvda.log` sans pilote structuré** : bruit Windows non corrélé à `ID_ELEMENT`, pas de synchronisation action → annonce. L'idée d'intercepter le flux texte avant synthèse est bonne, mais doit passer par un protocole structuré (`at-driver` / add-on NVDA).

### Pistes retenues (architecture en entonnoir à 3 étages)
1. **Étage 1 — Filtrage statique & AOM Playwright (`NORMAL` + `ETATS_INTERACTIFS`)** : élimine la majorité des cas sans lancer le lecteur d'écran.
2. **Étage 2 — Pilote réel ciblé (`nvda-at-driver` Windows pour la base RGAA officielle ; `orca-linux` pour banc local / environnement maîtrisé Linux)** : produit `ETATS_ARIA` (points 4 à 8 de `registres/donnees.json`) rattaché par `ID_ELEMENT`, jugé par les agents sans outil munis de `SKILL.md` + `tags.json`.
3. **Étage 3 — Escalade humaine prémâchée (`FICHES-HUMAIN.md`) + fermeture `siReponse` (0 token) / collage Speech Viewer**.

## 3. Cartographie des 13 thèmes RGAA 4.1.2 (DINUM × Fabrique)

- **6 critères cœur** (test de restitution / compatibilité AT direct dans la DINUM) : **`1.3`** (1.3.8), **`1.6`** (1.6.6/8/9), **`4.13`** (4.13.1), **`7.1`** (7.1.2), **`7.5`**, **`10.8`** (10.8.1).
- **11–12 critères conditionnels** (uniquement si ARIA ou conflit d'attributs) : **`1.1`, `1.4`**, **`5.1`, `5.2`, `5.4`, `5.5`, `5.6`, `5.7`**, **`6.1`/`6.2`**, **`12.6`/`12.7`** (liens d'évitement : reprise de lecture).
- **~88 critères sur 106** n'ont jamais besoin d'un lecteur d'écran (thèmes 2, 3, 8, 9, 11, 13 notamment).

## 4. Enseignements des premiers tests réels (lot `1.3`, `4.13`, `5.6`, `10.8`)

Les essais bout-en-bout avec **vrai Orca 46.1 FR + vrai Firefox + AT-SPI2 + vrais agents Claude (skills de `rgaa-fabrique-test`)** ont démontré 3 comportements remarquables :
1. **Détection de défauts RGAA subtils** : l'agent `5.6` a distingué un tableau ARIA conforme 1 axe (`5.6.1-C-COLUMNHEADER`) d'un tableau 2 axes qui viole `5.6.4` (`<td>`/`<th>` requis dès 2 en-têtes) ; l'agent `1.3` a repéré qu'un `<canvas role="img">` masque son contenu alternatif interne au test `1.3.8` (`children presentational`).
2. **Prudence face aux échecs d'instrumentation** : lorsque Orca a intercepté la première touche `Enter` pour basculer en « Mode focus » sur le bouton d'accordéon `10.8`, l'agent a diagnostiqué lui-même que le panneau n'avait pas été ouvert pendant l'essai et a escaladé proprement en `AV-HORS_OUTIL` au lieu d'inventer un faux `C`.
3. **Haute autonomie + escalade ciblée** : sur 11 éléments couvrant les 4 critères, **11/11** ont été correctement routés dans l'entonnoir (3 en Étage 1 natif, 7 en Étage 2 lecteur d'écran, 1 opaque en Étage 3), atteignant **~97 % de verdicts tranchés sans humain**, et le seul élément opaque (`#objet-flash-opaque-av`) a été refermé à **0 token** par la réponse fermée `siReponse`.
