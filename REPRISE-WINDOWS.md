# Guide de reprise sur PC Windows (tests réels NVDA + Firefox)

Ce document résume l'état exact du projet `test_lecteur_ecran_agent` pour reprendre immédiatement les tests sur ton PC Windows chez toi (seul ou avec un agent IA).

---

## 1. Objectif du projet

Vérifier en conditions réelles si des **agents IA munis des fichiers de la fabrique `rgaa-fabrique-test`** (`SKILL.md`, `tags.json`, `collecte.json`, `tri.json`, `registres/*.json`) peuvent **auditer de façon autonome** les critères RGAA 4.1.2 nécessitant un lecteur d'écran (**base de référence officielle : Windows + Firefox + NVDA FR**), en n'appelant un humain **qu'en dernier recours** avec une fiche prémâchée (`FICHES-HUMAIN.md`).

### Architecture déjà implémentée (entonnoir à 3 étages unifié sous Firefox)
- **Étage 1 ([collecte-etage1.mjs](moteur/lib/collecte-etage1.mjs))** : Playwright **Firefox** + `locator.ariaSnapshot()` (même moteur Gecko que NVDA+Firefox) + routeur d'entonnoir qui traite sans lecteur d'écran les voies HTML natives sûres (`<img alt>`, `<table><th>`, symbole décoratif).
- **Étage 2 ([pilote-nvda-windows.mjs](moteur/lib/lecteur-ecran/pilote-nvda-windows.mjs) + [rgaaAtDriver.py](pilotes/nvda-addon/globalPlugins/rgaaAtDriver.py))** : pilote le vrai **Firefox + NVDA FR** uniquement sur les éléments qui en ont besoin (`<canvas>`, `role="table"`, contenus cachés révélés, lecteurs média / `aria-live`), déplace le vrai curseur du tampon virtuel NVDA (`treeInterceptor`), capture ce que NVDA dit via `speech.extensions.pre_speech` (+ repli `speech.speech.speak` + miroir `%TEMP%\rgaa-nvda-speech.jsonl` + parseur `nvda.log`), puis fait juger l'agent IA avec `SKILL.md` / `tags.json` et un garde-fou anti-hallucination ([agent-rgaa.mjs](moteur/lib/agent-rgaa.mjs)).
- **Étage 3 ([escalade-humaine.mjs](moteur/lib/escalade-humaine.mjs))** : génère `FICHES-HUMAIN.md` / `fiches-humain.json` **uniquement pour les `AV` résiduels**, avec protocole pas-à-pas NVDA/VoiceOver, réponses fermées `siReponse` (fermeture à **0 token** via `--reponses-humain`) et option de copier-coller du Visualiseur de parole NVDA.
- **Mode serveur prod ([serveur-worker.mjs](worker-windows/serveur-worker.mjs))** : serveur HTTP Windows avec auth Bearer (`WORKER_TOKEN`), file FIFO **1 job à la fois**, et route unifiée `POST /collecter-et-mesurer` (exécute Étage 1 Firefox + Étage 2 NVDA/Firefox sur le même OS et le même Firefox).
- **Portabilité Windows (`fabrique-lot/`)** : copie embarquée des 4 critères figés (`1.3`, `4.13`, `5.6`, `10.8`) + registres, chargée automatiquement quand les chemins Linux `/home/matthieuafane/...` n'existent pas.

---

## 2. Ce qui a déjà été validé sur Linux (avant ton passage sur Windows)

- **8/8 tests unitaires** (`npm run test:unit`) : chargement fabrique, fallback portable `fabrique-lot`, routage entonnoir, garde-fou anti-hallucination & base RGAA, fermeture humaine 0 token, worker HTTP FIFO + route unifiée `/collecter-et-mesurer`, parseur `nvda.log`.
- **Test bout-en-bout live sous Linux** (vrai Orca 46.1 FR + vrai Firefox 157 + AT-SPI2 + vrais agents Claude sur [banc-test/site/index.html](banc-test/site/index.html)) :
  - **11/11** routages d'entonnoir exacts (`3` Étage 1, `7` Étage 2, `1` Étage 3 opaque) ;
  - **11/11** verdicts conformes à [banc-test/attendu.json](banc-test/attendu.json) ;
  - `coherenceEnvironnement.memeNavigateur = true` (`Firefox 157.0` pour Étage 1 et Étage 2).
- **Ce qui reste à valider sur ton PC Windows** : l'exécution réelle sur **Windows + Firefox + NVDA (FR)** (non testable sur Linux), puis un benchmark sur de vraies pages web.

---

## 3. Étapes exactes pour reprendre sur ton PC Windows

### Prérequis sur Windows
- **Node.js >= 22** (`node -v`)
- **NVDA** en français (si pas encore installé : `winget install NVAccess.NVDA`)
- **Claude CLI** ou **Codex CLI** connecté (si tu veux lancer les vrais agents IA en plus du pilote NVDA)

### Étape 1 — Cloner et installer (1 clic)
```powershell
git clone https://github.com/MatthieuAFANE/test_lecteur_ecran_agent.git
cd test_lecteur_ecran_agent
.\scripts\windows\installer-windows.ps1
```
Ce script installe `npm`, **Playwright Firefox** et copie automatiquement `pilotes/nvda-addon` dans `%APPDATA%\nvda\addons\rgaaAtDriver`.

### Étape 2 — Configurer et redémarrer NVDA
1. **Redémarre NVDA** pour charger l'add-on `rgaaAtDriver`.
2. *(Optionnel recommandé)* Dans **NVDA → Préférences → Paramètres → Parole**, mets le synthétiseur sur **« Aucune parole »** pour ne pas avoir la voix qui parle dans tes haut-parleurs pendant les tests (la capture `pre_speech` continue de tout enregistrer en texte exact).
3. Vérifie que NVDA répond bien sur `127.0.0.1:9234` :
```powershell
node -e "import('./moteur/lib/lecteur-ecran/pilote-nvda-windows.mjs').then(async m => console.log(await m.verifierSanteNvda()))"
```
Tu dois voir `ok: true`, `nvdaVersion`, `captureMode: "speech.extensions.pre_speech"`.

### Étape 3 — Premier test sur le banc RGAA (sans IA d'abord, puis avec IA)
```powershell
# A. Vérifie d'abord la capture brute NVDA + Firefox (0 token LLM)
.\scripts\windows\tester-nvda.ps1

# B. Lance ensuite l'audit complet avec les vrais agents IA (Claude ou Codex)
.\scripts\windows\tester-nvda.ps1 -Ia claude
# ou :
.\scripts\windows\tester-nvda.ps1 -Ia codex
```
Regarde dans la console les lignes `↳ Dit par NVDA : « ... »` et compare avec `resultats/banc-nvda-windows-claude/rapport.json` et `FICHES-HUMAIN.md`.
En cas de souci de capture parole, inspecte directement `%TEMP%\rgaa-nvda-speech.jsonl` et le journal NVDA (`NVDA+F1` ou `%TEMP%\nvda.log`).

### Étape 4 — Tester sur de vrais sites (pour mesurer les vrais chiffres !)
```powershell
node moteur/audit-lecteur-ecran.mjs https://www.service-public.fr/ `
  --criteres 1.3,4.13,5.6,10.8 `
  --pilote nvda-windows `
  --base-reference rgaa-defaut `
  --ia claude
```
À contrôler manuellement sur 3 à 5 vraies pages variées :
1. **Est-ce que NVDA capture bien les annonces** (`collecte.json` → `renduLecteurEcran.parElement`) sur des tableaux ARIA, `<canvas>`, accordéons et lecteurs vidéo réels ?
2. **Qualité des verdicts IA** : vérifier à la main les `C` et `NC` pour mesurer les éventuels faux `C` / faux `NC`.
3. **Utilité de `FICHES-HUMAIN.md`** : vérifier que les `AV` résiduels sont bien les vrais cas limites et faciles à trancher en quelques secondes.

### Étape 5 *(optionnelle)* — Tester le mode Worker Windows distant
```powershell
# Sur Windows :
$env:WORKER_TOKEN="test123"
npm run worker:windows
```
Depuis une autre machine Linux sur le même réseau :
```bash
NVDA_WORKER_URL="http://<IP-WINDOWS>:9235" WORKER_TOKEN="test123" \
  node moteur/audit-lecteur-ecran.mjs https://exemple.fr \
  --pilote nvda-worker --base-reference rgaa-defaut --ia claude
```

---

## 4. Prompt prêt à copier si tu reprends avec un agent IA sur ton PC Windows

> Lis `REPRISE-WINDOWS.md` et `README.md`. On est maintenant sur mon PC Windows avec NVDA installé. Vérifie que `npm run test:unit` passe et que l'add-on NVDA (`rgaaAtDriver` sur `127.0.0.1:9234`) répond bien via `verifierSanteNvda()`. Ensuite lance `.\scripts\windows\tester-nvda.ps1 -Ia claude`, analyse les phrases réellement capturées par NVDA (`collecte.json` + `%TEMP%\rgaa-nvda-speech.jsonl`), corrige les éventuels ajustements de timing / `treeInterceptor` / `IA2Attributes` sur Firefox Windows jusqu'à avoir 11/11 sur le banc de test, puis fais un test sur 2 vraies pages web pour mesurer l'autonomie réelle et les cas qui nécessitent encore un humain.
