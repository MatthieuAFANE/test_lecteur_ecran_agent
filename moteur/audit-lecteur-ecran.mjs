#!/usr/bin/env node
// Moteur d'audit RGAA 4.1.2 avec pilote lecteur d'écran (entonnoir à 3 étages) branché sur rgaa-fabrique-test.
//
// Usage :
//   node moteur/audit-lecteur-ecran.mjs <url> \
//     [--criteres 1.3,4.13,5.6,10.8] \
//     [--pilote orca-linux|nvda-at-driver|nvda-replay|aucun] \
//     [--base-reference rgaa-defaut|linux-orca] \
//     [--ia claude|codex|aucune] \
//     [--reponses-humain fichier.json] \
//     [--replay-nvda trace.json] \
//     [--sortie dossier]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerConfig, chargerCritere, chargerRegistres, statutDe } from './lib/criteres.mjs';
import { executerCollecteEtage1 } from './lib/collecte-etage1.mjs';
import { executerCollecteLecteurEcran, resoudrePiloteAuto } from './lib/lecteur-ecran/index.mjs';
import { executerCollecteUnifieeWorker } from './lib/lecteur-ecran/pilote-nvda-worker.mjs';
import { preparerElementsCritere, construirePromptCritere, appelerAgentIa, validerEtSecuriserSortieAgent } from './lib/agent-rgaa.mjs';
import { genererFichesEscalade, formaterFichesMarkdown, appliquerReponsesFermees } from './lib/escalade-humaine.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function calculerVerdict(elements) {
  const statuts = new Set(elements.map(e => statutDe(e.tag)));
  return ['NC', 'AV', 'C', 'NA'].find(s => statuts.has(s)) || 'NA';
}

function calculerMetriques(rapport) {
  let totalVerdicts = 0;
  let autonomeEtage1 = 0;
  let autonomeEtage2 = 0;
  let resolusHumain = 0;
  let escaladesRestantes = 0;

  for (const res of Object.values(rapport.criteres)) {
    for (const el of res.elements) {
      totalVerdicts++;
      if (el.resolutionHumaine) {
        resolusHumain++;
      } else if (statutDe(el.tag) === 'AV') {
        escaladesRestantes++;
      } else if (el.etageEntonnoir === 'ETAGE_2_LECTEUR_ECRAN') {
        autonomeEtage2++;
      } else {
        autonomeEtage1++;
      }
    }
  }
  const tranchesAutonomes = autonomeEtage1 + autonomeEtage2;
  const tauxAutonomiePct = totalVerdicts ? Math.round((tranchesAutonomes / totalVerdicts) * 100) : 100;
  return {
    totalVerdicts,
    tranchesAutonomes,
    autonomeEtage1,
    autonomeEtage2,
    resolusHumain,
    escaladesRestantes,
    tauxAutonomiePct,
  };
}

export async function executerAudit({
  url,
  criteresIds = ['1.3', '4.13', '5.6', '10.8'],
  pilote = 'auto',
  baseReference = 'rgaa-defaut',
  ia = 'claude',
  reponsesHumainPath = null,
  replayNvdaPath = null,
  workerUrl = process.env.NVDA_WORKER_URL || null,
  workerToken = process.env.WORKER_TOKEN || '',
  sortieDir = null,
  journal = m => console.log(m),
}) {
  const piloteEffectif = resoudrePiloteAuto(pilote);
  const t0 = Date.now();
  const log = m => journal(`${String(Math.round((Date.now() - t0) / 1000)).padStart(3)} s  ${m}`);
  const config = await chargerConfig(RACINE);
  const registres = await chargerRegistres(config);

  const sortie = path.resolve(
    sortieDir || path.join(RACINE, 'resultats', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19))
  );
  await mkdir(sortie, { recursive: true });

  const reponsesHumain = reponsesHumainPath ? JSON.parse(await readFile(reponsesHumainPath, 'utf8')) : {};

  // 1. Chargement des vrais critères produits par la fabrique
  const criteres = [];
  for (const id of criteresIds) criteres.push(await chargerCritere(config, id));
  log(`Critères chargés depuis la fabrique : ${criteres.map(c => `${c.critere} (${c.version})`).join(', ')}`);

  // 2 & 3. Collecte Étage 1 + Étage 2 dans le MÊME environnement et le MÊME navigateur (Firefox)
  // En mode `nvda-worker`, on délègue Étage 1 + Étage 2 ensemble au worker Windows pour garantir
  // 100 % d'identité OS (Windows) + navigateur (Firefox) + lecteur d'écran (NVDA).
  let collecte;
  let resultatLecteurEcran;

  if (piloteEffectif === 'nvda-worker') {
    try {
      collecte = await executerCollecteUnifieeWorker({
        url,
        workerUrl: workerUrl || undefined,
        workerToken,
        baseReference,
        journal: log,
      });
      resultatLecteurEcran = collecte.renduLecteurEcran;
    } catch (err) {
      log(`Collecte unifiée worker impossible (${err.message}) → repli collecte locale Firefox + escalade Étage 3`);
      collecte = await executerCollecteEtage1(url, { journal: log, dossierCaptures: path.join(sortie, 'captures') });
      resultatLecteurEcran = await executerCollecteLecteurEcran({
        pilote: 'nvda-worker',
        url,
        parcours: collecte.planEntonnoir.parcoursEtage2,
        baseReference,
        workerUrl: workerUrl || undefined,
        workerToken,
        journal: log,
      });
      collecte.renduLecteurEcran = resultatLecteurEcran;
    }
  } else {
    collecte = await executerCollecteEtage1(url, {
      journal: log,
      dossierCaptures: path.join(sortie, 'captures'),
    });
    resultatLecteurEcran = await executerCollecteLecteurEcran({
      pilote: piloteEffectif,
      url,
      parcours: collecte.planEntonnoir.parcoursEtage2,
      baseReference,
      fichierReplay: replayNvdaPath,
      workerUrl: workerUrl || undefined,
      workerToken,
      journal: log,
    });
    collecte.renduLecteurEcran = resultatLecteurEcran;
  }

  await writeFile(path.join(sortie, 'collecte.json'), JSON.stringify(collecte, null, 2), 'utf8');

  // 4. Appel des agents IA par critère (en parallèle pour la rapidité !)
  const elementsParCritere = {};
  const rapport = {
    url,
    date: new Date().toISOString(),
    pilote: piloteEffectif,
    baseReference,
    environnementCollecte: collecte.environnementCollecte || null,
    environnementLecteurEcran: resultatLecteurEcran.environnement,
    coherenceEnvironnement: {
      memeNavigateur: (collecte.environnementCollecte?.navigateur || '') === (resultatLecteurEcran.environnement?.navigateur || ''),
      navigateurCollecte: collecte.environnementCollecte?.navigateur || null,
      versionCollecte: collecte.environnementCollecte?.versionNavigateur || null,
      navigateurAt: resultatLecteurEcran.environnement?.navigateur || null,
      versionAt: resultatLecteurEcran.environnement?.versionNavigateur || null,
    },
    ia,
    planEntonnoir: collecte.planEntonnoir,
    criteres: {},
  };

  await Promise.all(criteres.map(async critere => {
    const elements = preparerElementsCritere(critere, collecte, resultatLecteurEcran, reponsesHumain);
    elementsParCritere[critere.critere] = elements;

    const prompt = construirePromptCritere({
      critere,
      registres,
      elements,
      environnementAt: resultatLecteurEcran.environnement,
      baseReference,
    });
    await writeFile(path.join(sortie, `prompt-agent-${critere.critere}.md`), prompt, 'utf8');

    if (ia === 'aucune') {
      rapport.criteres[critere.critere] = {
        version: critere.version,
        depotSource: critere.depot,
        verdict: 'AV',
        elements: elements.map(e => ({
          element: e.element,
          selecteur: e.selecteur,
          sousTest: `${critere.critere}.1`,
          tag: `${critere.critere}.1-AV-INCERTAIN`,
          statut: 'AV',
          preuve: 'constate',
          etageEntonnoir: e.etageEntonnoir,
          justificationCourte: 'Agent IA non appelé (--ia aucune).',
        })),
        anomalies: [],
        agent: { ia: null, ok: false, raison: 'mode --ia aucune' },
      };
      return;
    }

    log(`Critère ${critere.critere} : appel agent ${ia} (${elements.length} élément(s), ${Math.round(prompt.length / 1024)} Ko de prompt)...`);
    const rep = await appelerAgentIa(prompt, ia, { journal: log });
    await writeFile(path.join(sortie, `reponse-agent-${critere.critere}.txt`), rep.texte || rep.erreurs || '', 'utf8');

    const securise = validerEtSecuriserSortieAgent({
      critere,
      registres,
      elementsCibles: elements,
      sortieAgent: rep.json,
      resultatLecteurEcran,
    });

    const verdict = calculerVerdict(securise.elements);
    rapport.criteres[critere.critere] = {
      version: critere.version,
      depotSource: critere.depot,
      verdict,
      elements: securise.elements,
      anomalies: securise.anomalies,
      agent: {
        ia,
        ok: rep.ok,
        modele: rep.modele,
        dureeMs: rep.dureeMs,
        usage: rep.usage,
      },
    };
    log(`Critère ${critere.critere} : verdict=${verdict} (${securise.elements.map(e => `${e.element}:${e.statut}`).join(', ')})`);
  }));

  // 5. Étage 3 : Génération des fiches d'escalade humaine prémâchées (uniquement pour les AV résiduels)
  rapport.metriquesAutonomie = calculerMetriques(rapport);
  let fiches = genererFichesEscalade({ url, rapport, collecte, elementsParCritere });

  // Si des réponses humaines ont été fournies, résoudre les choix fermés (0 token) ou rejuger un collage Speech Viewer
  if (reponsesHumainPath && fiches.length) {
    const { resolusSansLlm, aRejugerAvecSpeechViewer } = appliquerReponsesFermees({ rapport, fiches, reponsesHumain });
    if (resolusSansLlm.length) {
      log(`Étage 3 (reprise humaine 0 token) : ${resolusSansLlm.length} AV résolu(s) via siReponse`);
    }
    for (const rj of aRejugerAvecSpeechViewer) {
      if (ia === 'aucune') continue;
      const critere = criteres.find(c => c.critere === rj.fiche.critere);
      const el = elementsParCritere[rj.fiche.critere].find(e => e.element === rj.fiche.element);
      if (!critere || !el) continue;
      el.retourHumain = {
        mode: 'collage_speech_viewer',
        combinaison: rj.combinaison,
        speechViewer: rj.speechViewer,
      };
      const promptRej = construirePromptCritere({
        critere,
        registres,
        elements: [el],
        environnementAt: { combinaison: rj.combinaison, dansBaseReferenceRGAA: true, source: 'speech_viewer_humain' },
        baseReference,
      });
      log(`Étage 3 (rejugement Speech Viewer) : ${critere.critere} / ${el.element}...`);
      const repRej = await appelerAgentIa(promptRej, ia, { journal: log });
      const secRej = validerEtSecuriserSortieAgent({
        critere,
        registres,
        elementsCibles: [el],
        sortieAgent: repRej.json,
        resultatLecteurEcran: { environnement: { dansBaseReferenceRGAA: true } },
      });
      const nouveau = secRej.elements[0];
      if (nouveau) {
        const target = rapport.criteres[critere.critere].elements.find(
          e => e.element === el.element && e.sousTest === rj.fiche.sousTest
        );
        if (target) {
          target.tagPrecedent = target.tag;
          target.tag = nouveau.tag;
          target.statut = nouveau.statut;
          target.justificationCourte = nouveau.justificationCourte;
          target.resolutionHumaine = { ficheId: rj.fiche.ficheId, mode: 'rejugement_speech_viewer', combinaison: rj.combinaison };
        }
      }
    }
    // Recalcul des verdicts et fiches restantes
    for (const res of Object.values(rapport.criteres)) res.verdict = calculerVerdict(res.elements);
    rapport.metriquesAutonomie = calculerMetriques(rapport);
    fiches = genererFichesEscalade({ url, rapport, collecte, elementsParCritere });
  }

  await writeFile(path.join(sortie, 'rapport.json'), JSON.stringify(rapport, null, 2), 'utf8');
  await writeFile(path.join(sortie, 'fiches-humain.json'), JSON.stringify(fiches, null, 2), 'utf8');
  await writeFile(path.join(sortie, 'FICHES-HUMAIN.md'), formaterFichesMarkdown(fiches, rapport), 'utf8');

  log(`Terminé — Autonomie : ${rapport.metriquesAutonomie.tauxAutonomiePct}% (${rapport.metriquesAutonomie.tranchesAutonomes}/${rapport.metriquesAutonomie.totalVerdicts}), fiches humaines : ${fiches.length}`);
  log(`Rapport : ${path.join(sortie, 'rapport.json')}`);
  return { sortie, rapport, fiches, collecte };
}

// Exécution directe en CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
  const url = args.find(a => /^https?:/.test(a));
  if (!url) {
    console.error('Usage : node moteur/audit-lecteur-ecran.mjs <url> [--criteres 1.3,4.13,5.6,10.8] [--pilote auto|nvda-windows|nvda-worker|orca-linux|nvda-at-driver|nvda-replay|aucun] [--base-reference rgaa-defaut|linux-orca] [--ia claude|codex|aucune] [--worker-url http://ip:9235] [--reponses-humain f.json] [--sortie dir]');
    process.exit(2);
  }
  const criteresIds = opt('--criteres', '1.3,4.13,5.6,10.8').split(',').map(s => s.trim()).filter(Boolean);
  await executerAudit({
    url,
    criteresIds,
    pilote: opt('--pilote', 'auto'),
    baseReference: opt('--base-reference', 'rgaa-defaut'),
    ia: opt('--ia', 'claude'),
    reponsesHumainPath: opt('--reponses-humain'),
    replayNvdaPath: opt('--replay-nvda'),
    workerUrl: opt('--worker-url', process.env.NVDA_WORKER_URL || null),
    workerToken: opt('--worker-token', process.env.WORKER_TOKEN || ''),
    sortieDir: opt('--sortie'),
  });
}
