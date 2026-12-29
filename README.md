# test_lecteur_ecran_agent

PoC de **moteur d'audit RGAA 4.1.2 autonome avec pilote lecteur d'écran** et **escalade humaine prémâchée en dernier recours**, branché directement (en lecture seule) sur les skills, tags et registres produits par la pipeline `rgaa-fabrique-test`.

## Objectif

Maximiser l'autonomie des agents IA sur les critères RGAA exigeant une vérification de restitution lecteur d'écran, **sans jamais sacrifier la rigueur RGAA** (même environnement et même navigateur **Firefox** entre l'extraction et la restitution) :
- **Étage 1 (DOM + `ariaSnapshot` Playwright Firefox, coût ~0)** : traite seul les voies HTML natives sûres (`<img alt>`, `<table><th>`, ornements décoratifs) et les défauts manifestes sans lancer de lecteur d'écran.
- **Étage 2 (Pilote `LECTEUR_ECRAN` ciblé + Agent IA avec `SKILL.md` / `tags.json` de la fabrique)** : exécute un vrai lecteur d'écran (**NVDA FR + Firefox** sur Windows ; Orca FR + Firefox sous Linux pour banc local) uniquement sur les éléments qui le demandent (`<canvas>`, `role="table"`, contenus cachés révélés par action, lecteurs média & zones `aria-live`), produit des relevés structurés conformes au code `ETATS_ARIA` (points 4 à 8 de `registres/donnees.json`), et laisse l'agent trancher en autonomie.
- **Étage 3 (Escalade humaine prémâchée en dernier recours)** : déclenchée uniquement sur les `AV` résiduels (éléments opaques, échecs d'instrumentation, ou restitution hors base de référence RGAA). Génère `FICHES-HUMAIN.md` / `fiches-humain.json` avec capture, protocole pas-à-pas NVDA/VoiceOver, choix fermés `siReponse` (résolution à **0 token**) et option de copier-coller du Visualiseur de parole NVDA.

> **Tu reprends le projet sur ton PC Windows ?** Suis directement **[REPRISE-WINDOWS.md](REPRISE-WINDOWS.md)**.

## Lot de critères testés

4 critères figés de `rgaa-fabrique-test` / `rgaa-fabrique-theme-10` couvrant tous les mécanismes de restitution RGAA 4.1.2 :

| Critère | Aspect lecteur d'écran testé |
|---|---|
| **1.3** | Alternatives d'images / `<canvas>` (dont test 1.3.8 : exposition & restitution du contenu alternatif) |
| **5.6** | Tableaux HTML natifs (Étage 1) vs tableaux WAI-ARIA `role="table"` / `columnheader` (navigation tampon virtuel + axes d'en-têtes AT-SPI2) |
| **10.8** | Contenus cachés (`aria-hidden="true"`, `hidden`) : ignorés au repos puis révélés et restitués après action clavier |
| **4.13** | Lecteur média : nom, rôle, changement d'état (`aria-pressed`), annonce de zone dynamique (`role="status"`/`aria-live`) + objet Flash opaque escaladé à l'humain |

## Pilotes lecteur d'écran inclus

1. **`orca-linux`** *(exécutable immédiatement sous Linux)* : session isolée `xvfb-run` + `dbus-run-session` + **vrai Orca 46.x FR** (`--debug-file` pour capturer les `SPEECH OUTPUT:` horodatées sans audio) + **vrai Firefox** (Playwright) + sonde **AT-SPI2 Python** (`pilotes/atspi_probe.py`) pour le rattachement exact à `ID_ELEMENT` et les interfaces `Table`/`TableCell`.
   - Étiqueté honnêtement `dansBaseReferenceRGAA: false` en mode `rgaa-defaut` (garde-fou actif : empêche un faux `C` sur la base bureau par défaut) et `true` en mode `--base-reference linux-orca` (environnement maîtrisé Linux).
2. **`nvda-at-driver`** *(Windows — base de référence RGAA 4.1.2 officielle)* : client TCP JSON-RPC (`moteur/lib/lecteur-ecran/pilote-nvda-at-driver.mjs`) + **add-on Python NVDA complet** (`pilotes/nvda-addon/`) prêt à copier dans `%APPDATA%\nvda\addons\rgaaAtDriver` sur une VM/runner Windows.
3. **`nvda-replay`** : rejeu d'une trace NVDA enregistrée (`--replay-nvda trace.json`) ou banc Gecko local pour tester la chaîne complète depuis Linux.

## Utilisation rapide

### Sur Windows (ton PC Windows avec vrai NVDA + Firefox — base RGAA officielle)

Le dépôt inclut une copie portable des 4 critères (`fabrique-lot/`) : tu peux cloner directement sur ton PC Windows sans rien recopier depuis Linux.

```powershell
# 1. Cloner le projet
git clone git@github.com:MatthieuAFANE/test_lecteur_ecran_agent.git
cd test_lecteur_ecran_agent

# 2. Installation automatique (npm + Playwright + copie add-on NVDA dans %APPDATA%\nvda\addons\rgaaAtDriver)
.\scripts\windows\installer-windows.ps1

# 3. Redémarrer NVDA (conseil : synthétiseur "Aucune parole" dans Préférences → Parole)

# 4. Lancer les tests réels NVDA + Firefox (sans appel LLM d'abord, puis avec Claude)
.\scripts\windows\tester-nvda.ps1
.\scripts\windows\tester-nvda.ps1 -Ia claude
```

### En mode Serveur Linux + Worker Windows distant (architecture prod)

Sur la machine / VM Windows :
```powershell
$env:WORKER_TOKEN="mon-token-secret"
npm run worker:windows
# Écoute sur http://0.0.0.0:9235 (GET /sante, POST /mesurer, file FIFO 1-job-à-la-fois)
```

Sur le serveur Linux :
```bash
NVDA_WORKER_URL="http://<ip-windows>:9235" WORKER_TOKEN="mon-token-secret" \
  node moteur/audit-lecteur-ecran.mjs https://exemple.fr \
  --pilote nvda-worker --base-reference rgaa-defaut --ia claude
```

### Sur Linux local (Orca FR + AT-SPI2 pour banc d'essai / environnement maîtrisé)

```bash
# 1. Tests unitaires (chargement fabrique + fallback portable + worker HTTP + garde-fous)
npm run test:unit

# 2. Collecte live Orca FR + Firefox + AT-SPI2 sans appel LLM
npm run test:orca

# 3. Audit complet bout-en-bout sur le banc de test avec vrais agents Claude + Orca live
node banc-test/lancer-test.mjs --pilote orca-linux --base-reference linux-orca --ia claude \
  --reponses-humain banc-test/reponses-humain-exemple.json
```

## Arborescence

```
REPRISE-WINDOWS.md                          ← guide complet de reprise sur ton PC Windows (+ prompt agent)
config.json                                 ← chemins vers rgaa-fabrique-* (avec repli auto sur fabrique-lot/)
fabrique-lot/                               ← copie portable des 4 critères (1.3, 4.13, 5.6, 10.8) + registres
docs/ETUDE-RGAA-LECTEUR-ECRAN.md            ← étude complète (pistes retenues/écartées, matrice 13 thèmes DINUM)
moteur/
├── audit-lecteur-ecran.mjs                 ← CLI principal (entonnoir 3 étages + cohérence Firefox + métriques)
└── lib/
    ├── criteres.mjs                        ← charge SKILL.md, tags.json, tri.json, collecte.json, registres
    ├── collecte-etage1.mjs                 ← collecte Playwright Firefox + ariaSnapshot + routeur d'entonnoir
    ├── agent-rgaa.mjs                      ← exécution Claude/Codex + garde-fou anti-hallucination & base RGAA
    ├── escalade-humaine.mjs                ← génération FICHES-HUMAIN.md + fermeture 0 token (siReponse)
    └── lecteur-ecran/
        ├── index.mjs                       ← façade multi-pilotes (auto|nvda-windows|nvda-worker|orca-linux...)
        ├── pilote-nvda-windows.mjs         ← pilote natif Windows Firefox + NVDA (+ parseur nvda.log)
        ├── pilote-nvda-worker.mjs          ← client HTTP distant (collecte unifiée /collecter-et-mesurer)
        ├── pilote-orca-linux.mjs           ← lanceur Linux Xvfb + D-Bus + Orca FR + Firefox + AT-SPI2
        ├── _runner-orca-interne.mjs        ← exécution ciblée des parcours sous Orca
        └── pilote-nvda-at-driver.mjs       ← client bas niveau TCP + mode replay
worker-windows/
└── serveur-worker.mjs                      ← serveur HTTP Windows FIFO (GET /sante, POST /mesurer & /collecter-et-mesurer)
pilotes/
├── atspi_probe.py                          ← sonde AT-SPI2 Python (Linux)
└── nvda-addon/                             ← add-on Python NVDA Windows (pre_speech + treeInterceptor + IA2)
scripts/windows/
├── installer-windows.ps1                   ← installation 1-clic Windows (npm + Firefox + add-on NVDA)
└── tester-nvda.ps1                         ← test 1-clic Windows avec vrai NVDA + Firefox
banc-test/
├── site/index.html                         ← page de test multi-critères (C, NC, AV opaque)
├── attendu.json                            ← vérité terrain (étages & verdicts attendus)
├── reponses-humain-exemple.json            ← exemple de réponse 1 clic refermant l'AV résiduel
└── lancer-test.mjs                         ← serveur local + exécution + scoring + affichage phrases NVDA/Orca
tests/moteur.test.mjs                       ← suite de 8 tests unitaires Node
```
