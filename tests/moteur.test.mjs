import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerConfig, chargerCritere, chargerRegistres } from '../moteur/lib/criteres.mjs';
import { planifierParcoursLecteurEcran } from '../moteur/lib/collecte-etage1.mjs';
import { validerEtSecuriserSortieAgent } from '../moteur/lib/agent-rgaa.mjs';
import { genererFichesEscalade, appliquerReponsesFermees } from '../moteur/lib/escalade-humaine.mjs';
import { creerServeurWorker } from '../worker-windows/serveur-worker.mjs';
import { executerPiloteNvdaWorker } from '../moteur/lib/lecteur-ecran/pilote-nvda-worker.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Charge les 4 critères figés (1.3, 4.13, 5.6, 10.8) depuis rgaa-fabrique-*', async () => {
  const config = await chargerConfig(RACINE);
  const registres = await chargerRegistres(config);
  assert.ok(registres.rendus.rendus.some(r => r.code === 'LECTEUR_ECRAN'));

  for (const id of ['1.3', '4.13', '5.6', '10.8']) {
    const c = await chargerCritere(config, id);
    assert.equal(c.critere, id);
    assert.equal(c.demandeLecteurEcran, true, `Le critère ${id} doit déclarer LECTEUR_ECRAN`);
    assert.ok(c.skill.length > 500, `SKILL.md vide pour ${id}`);
    assert.ok(c.tags.tags.length > 10, `tags.json vide pour ${id}`);
  }
});

test('Entonnoir : sépare natif (Étage 1), ARIA/canvas/live (Étage 2) et opaque (Étage 3)', () => {
  const collecteSimulee = {
    etats: [{
      etat: 'NORMAL',
      elements: [
        { id: 'e1', domId: 'img-ok', selecteur: '#img-ok', balise: 'img', categories: ['image_1_3'], attributs: { alt: 'Logo' }, visible: true, exposeAuxTa: true, texte: '' },
        { id: 'e2', domId: 'canvas-ok', selecteur: '#canvas-ok', balise: 'canvas', categories: ['image_1_3'], attributs: { role: 'img', 'aria-label': 'CA 2026' }, visible: true, exposeAuxTa: true, texte: 'CA 2026' },
        { id: 'e3', domId: 'tab-natif', selecteur: '#tab-natif', balise: 'table', categories: ['tableau_5_6'], attributs: {}, structureTableau: { voie: 'HTML' } },
        { id: 'e4', domId: 'tab-aria', selecteur: '#tab-aria', balise: 'div', categories: ['tableau_5_6'], attributs: { role: 'table' }, structureTableau: { voie: 'ARIA' } },
        { id: 'e5', domId: 'swf', selecteur: '#swf', balise: 'object', categories: ['media_4_13'], attributs: { type: 'application/x-shockwave-flash', data: 'a.swf' } },
      ],
      controles: [],
    }],
  };

  const plan = planifierParcoursLecteurEcran(collecteSimulee);
  assert.deepEqual(plan.etage1Suffisant.map(x => x.element).sort(), ['e1', 'e3']);
  assert.deepEqual(plan.parcoursEtage2.map(x => x.element).sort(), ['e2', 'e4']);
  assert.deepEqual(plan.opaquesEtage3.map(x => x.element), ['e5']);
});

test('Garde-fou anti-hallucination et base de référence RGAA', async () => {
  const config = await chargerConfig(RACINE);
  const registres = await chargerRegistres(config);
  const c56 = await chargerCritere(config, '5.6');

  const elementsCibles = [
    { element: 'e4', selecteur: '#tab-aria', etageEntonnoir: 'ETAGE_2_LECTEUR_ECRAN' },
  ];

  // 1) Tag inventé -> remplacé par AV-CAS_NON_PREVU
  const resTagFaux = validerEtSecuriserSortieAgent({
    critere: c56,
    registres,
    elementsCibles,
    sortieAgent: { elements: [{ element: 'e4', sousTest: '5.6.1', tag: '5.6.1-C-TAG_INVENTE' }] },
    resultatLecteurEcran: { environnement: { dansBaseReferenceRGAA: true } },
  });
  assert.equal(resTagFaux.elements[0].tag, '5.6.1-AV-CAS_NON_PREVU');
  assert.equal(resTagFaux.anomalies.length, 1);

  // 2) C sur restitution hors base RGAA -> déclassé prudemment en AV-HORS_OUTIL
  const resHorsBase = validerEtSecuriserSortieAgent({
    critere: c56,
    registres,
    elementsCibles,
    sortieAgent: { elements: [{ element: 'e4', sousTest: '5.6.1', tag: '5.6.1-C-COLUMNHEADER' }] },
    resultatLecteurEcran: { environnement: { aideTechnique: 'Orca', dansBaseReferenceRGAA: false } },
  });
  assert.equal(resHorsBase.elements[0].tag, '5.6.1-AV-HORS_OUTIL');
  assert.equal(resHorsBase.elements[0].statut, 'AV');
});

test('Escalade humaine prémâchée et fermeture 0 token via siReponse', () => {
  const rapport = {
    url: 'http://localhost:9999/',
    pilote: 'nvda-replay',
    baseReference: 'rgaa-defaut',
    metriquesAutonomie: { tauxAutonomiePct: 90, tranchesAutonomes: 9, totalVerdicts: 10 },
    criteres: {
      '4.13': {
        verdict: 'AV',
        elements: [{
          element: 'e11',
          selecteur: '#objet-flash-opaque-av',
          sousTest: '4.13.1',
          tag: '4.13.1-AV-HORS_OUTIL',
          statut: 'AV',
          etageEntonnoir: 'ETAGE_3_OPAQUE',
          justificationCourte: 'Objet plug-in opaque.',
        }],
      },
    },
  };
  const fiches = genererFichesEscalade({
    url: rapport.url,
    rapport,
    collecte: { captures: { e11: 'captures/e11.png' } },
    elementsParCritere: { '4.13': [{ element: 'e11', domId: 'objet-flash-opaque-av', selecteur: '#objet-flash-opaque-av', balise: 'object', html: '<object></object>' }] },
  });
  assert.equal(fiches.length, 1);
  assert.equal(fiches[0].ficheId, 'H-01');
  assert.ok(fiches[0].siReponse.incompatible);

  const { resolusSansLlm } = appliquerReponsesFermees({
    rapport,
    fiches,
    reponsesHumain: { fiches: [{ ficheId: 'H-01', code: 'incompatible' }] },
  });
  assert.equal(resolusSansLlm.length, 1);
  assert.equal(rapport.criteres['4.13'].elements[0].statut, 'NC');
  assert.equal(rapport.criteres['4.13'].elements[0].resolutionHumaine.tokensUtilises, 0);
});

test('Fallback portable fabrique-lot (simule un clone sur Windows sans /home/matthieuafane)', async () => {
  const configWindows = {
    _racine: RACINE,
    fabriques: {
      defaut: 'Z:\\chemin\\inexistant\\rgaa-fabrique-test',
      fallbackPortable: './fabrique-lot',
      parCritere: { '10.8': 'Z:\\chemin\\inexistant\\rgaa-fabrique-theme-10' },
    },
  };
  const reg = await chargerRegistres(configWindows);
  assert.ok(reg.donnees.donnees.length > 5);
  for (const id of ['1.3', '4.13', '5.6', '10.8']) {
    const c = await chargerCritere(configWindows, id);
    assert.ok(c.depot.endsWith('fabrique-lot'), `Attendu fabrique-lot pour ${id}, reçu ${c.depot}`);
    assert.ok(c.skill.length > 500);
  }
});

test('Worker Windows HTTP : auth Bearer + file FIFO 1-job-à-la-fois + client distant Linux', async () => {
  let actifs = 0;
  let maxActifs = 0;
  const serveur = creerServeurWorker({
    token: 'secret-test',
    verifierSante: async () => ({ ok: true, os: 'Windows 11', nvdaVersion: '2025.1', langue: 'fr' }),
    executerMesure: async ({ url, parcours }) => {
      actifs++;
      maxActifs = Math.max(maxActifs, actifs);
      await new Promise(r => setTimeout(r, 80));
      actifs--;
      return {
        environnement: { os: 'Windows 11', navigateur: 'Firefox', aideTechnique: 'NVDA', langue: 'fr', dansBaseReferenceRGAA: true },
        parElement: Object.fromEntries(parcours.map(p => [p.element, { element: p.element, essais: [{ statut: 'restitution_constatee', annoncesBrutes: [{ texte: `OK ${url}` }] }] }])),
        annoncesGlobales: [{ texte: `OK ${url}` }],
      };
    },
    journal: () => {},
  });

  await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
  const { port } = serveur.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1) Refus sans token
    const r401 = await fetch(`${baseUrl}/sante`);
    assert.equal(r401.status, 401);

    // 2) Santé OK avec token
    const r200 = await fetch(`${baseUrl}/sante`, { headers: { Authorization: 'Bearer secret-test' } });
    assert.equal(r200.status, 200);
    const sante = await r200.json();
    assert.equal(sante.nvda.nvdaVersion, '2025.1');

    // 3) Deux jobs simultanés sérialisés strictement (maxActifs === 1)
    const [j1, j2] = await Promise.all([
      executerPiloteNvdaWorker({ url: 'http://a.test/', parcours: [{ element: 'e1' }], workerUrl: baseUrl, workerToken: 'secret-test' }),
      executerPiloteNvdaWorker({ url: 'http://b.test/', parcours: [{ element: 'e2' }], workerUrl: baseUrl, workerToken: 'secret-test' }),
    ]);
    assert.equal(maxActifs, 1, 'Le worker Windows ne doit jamais lancer 2 jobs NVDA simultanément');
    assert.equal(j1.environnement.dansBaseReferenceRGAA, true);
    assert.equal(j2.parElement.e2.essais[0].statut, 'restitution_constatee');
  } finally {
    serveur.close();
  }
});

test('Parseur de secours nvda.log extrait proprement les phrases prononcées par NVDA', async () => {
  const { parserLogNvda } = await import('../moteur/lib/lecteur-ecran/pilote-nvda-windows.mjs');
  const extraitLog = [
    "INFO - core.main (17:12:01.000): NVDA initialized",
    "IO - speech.speech.speak (17:12:04.123) - MainThread (1234): Speaking ['Tarifs des abonnements', 'tableau', 'avec 3 lignes et 2 colonnes']",
    "IO - speech.speech.speak (17:12:05.456) - MainThread (1234): Speaking ['Tarif mensuel', 'colonne 2', '12 euros']",
  ].join('\n');
  const phrases = parserLogNvda(extraitLog);
  assert.equal(phrases.length, 2);
  assert.equal(phrases[0].texte, 'Tarifs des abonnements tableau avec 3 lignes et 2 colonnes');
  assert.equal(phrases[1].texte, 'Tarif mensuel colonne 2 12 euros');
});

test('Worker Windows unifié (POST /collecter-et-mesurer) : Étage 1 et Étage 2 sur même OS + même Firefox', async () => {
  const { executerCollecteUnifieeWorker } = await import('../moteur/lib/lecteur-ecran/pilote-nvda-worker.mjs');
  const serveur = creerServeurWorker({
    token: 'tok-unifie',
    executerCollecte: async url => ({
      url,
      environnementCollecte: { os: 'win32 10.0', navigateur: 'Firefox', versionNavigateur: '140.0' },
      etats: [],
      planEntonnoir: { etage1Suffisant: [], parcoursEtage2: [{ element: 'e2', critere: '1.3' }], opaquesEtage3: [] },
    }),
    executerMesure: async ({ parcours }) => ({
      environnement: { os: 'Windows 11', navigateur: 'Firefox', versionNavigateur: '140.0', aideTechnique: 'NVDA', dansBaseReferenceRGAA: true },
      parElement: Object.fromEntries(parcours.map(p => [p.element, { element: p.element, essais: [{ statut: 'restitution_constatee', annoncesBrutes: [] }] }])),
      annoncesGlobales: [],
    }),
    journal: () => {},
  });
  await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
  const { port } = serveur.address();
  try {
    const res = await executerCollecteUnifieeWorker({
      url: 'http://exemple.test/',
      workerUrl: `http://127.0.0.1:${port}`,
      workerToken: 'tok-unifie',
    });
    assert.equal(res.environnementCollecte.navigateur, 'Firefox');
    assert.equal(res.renduLecteurEcran.environnement.navigateur, 'Firefox');
    assert.equal(res.environnementCollecte.versionNavigateur, res.renduLecteurEcran.environnement.versionNavigateur);
  } finally {
    serveur.close();
  }
});
