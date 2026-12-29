import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerConfig, chargerCritere, chargerRegistres } from '../moteur/lib/criteres.mjs';
import { planifierParcoursLecteurEcran } from '../moteur/lib/collecte-etage1.mjs';
import { validerEtSecuriserSortieAgent } from '../moteur/lib/agent-rgaa.mjs';
import { genererFichesEscalade, appliquerReponsesFermees } from '../moteur/lib/escalade-humaine.mjs';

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
