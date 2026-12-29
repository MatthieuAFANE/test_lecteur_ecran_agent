#!/usr/bin/env node
// Lance le banc de test RGAA (serveur HTTP local + moteur d'audit + comparaison avec attendu.json).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executerAudit } from '../moteur/audit-lecteur-ecran.mjs';
import { statutDe } from '../moteur/lib/criteres.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };

const pilote = opt('--pilote', 'auto');
const baseReference = opt('--base-reference', pilote === 'orca-linux' ? 'linux-orca' : 'rgaa-defaut');
const ia = opt('--ia', 'claude');
const workerUrl = opt('--worker-url', process.env.NVDA_WORKER_URL || null);
const workerToken = opt('--worker-token', process.env.WORKER_TOKEN || '');
const reponsesHumainPath = opt('--reponses-humain');
const sortieDir = opt('--sortie', path.join(RACINE, 'resultats', `banc-${pilote}-${ia}`));

const html = await readFile(path.join(RACINE, 'banc-test', 'site', 'index.html'), 'utf8');
const attendu = JSON.parse(await readFile(path.join(RACINE, 'banc-test', 'attendu.json'), 'utf8'));

const serveur = http.createServer((req, res) => {
  if (req.url === '/' || req.url.startsWith('/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
const { port } = serveur.address();
const url = `http://127.0.0.1:${port}/`;

try {
  const { rapport, fiches, collecte } = await executerAudit({
    url,
    criteresIds: ['1.3', '4.13', '5.6', '10.8'],
    pilote,
    baseReference,
    ia,
    workerUrl,
    workerToken,
    reponsesHumainPath,
    sortieDir,
  });

  // Comparaison détaillée avec banc-test/attendu.json
  const etatNormal = collecte.etats.find(e => e.etat === 'NORMAL');
  console.log('\n==================== RÉSULTATS DU BANC DE TEST ====================');
  let okEtage = 0;
  let okVerdict = 0;

  for (const cas of attendu.elements) {
    const elDom = etatNormal.elements.find(e => e.domId === cas.domId);
    const critRes = rapport.criteres[cas.critere];
    const items = (critRes?.elements || []).filter(e => e.element === elDom?.id || e.selecteur === `#${cas.domId}`);
    const statuts = [...new Set(items.map(i => statutDe(i.tag)))];
    const statutPrincipal = ['NC', 'AV', 'C', 'NA'].find(s => statuts.includes(s)) || 'ABSENT';
    const etageObtenu = items[0]?.etageEntonnoir || 'INCONNU';

    const matchEtage = etageObtenu === cas.etageAttendu;
    const matchVerdict = cas.statutsAcceptes.includes(statutPrincipal);
    if (matchEtage) okEtage++;
    if (matchVerdict) okVerdict++;

    console.log(
      `[${matchVerdict ? 'OK' : 'KO'}] ${cas.critere.padEnd(4)} #${cas.domId.padEnd(26)} ` +
      `étage=${etageObtenu.padEnd(22)} (${matchEtage ? 'ok' : 'attendu ' + cas.etageAttendu}) ` +
      `verdict=${statutPrincipal.padEnd(3)} (attendu ${cas.statutsAcceptes.join('/')}) ` +
      `tags=${items.map(i => i.tag).join(', ')}`
    );
    const atEl = elDom ? collecte.renduLecteurEcran?.parElement?.[elDom.id] : null;
    const phrases = (atEl?.essais || []).flatMap(e => (e.annoncesBrutes || []).map(a => a.texte)).filter(Boolean);
    if (phrases.length) {
      console.log(`       ↳ Dit par ${collecte.renduLecteurEcran?.environnement?.aideTechnique || 'AT'} : ${phrases.slice(0, 4).map(p => `« ${p} »`).join(' | ')}`);
    }
  }

  const m = rapport.metriquesAutonomie;
  console.log('-------------------------------------------------------------------');
  console.log(`Routage entonnoir : ${okEtage}/${attendu.elements.length}`);
  if (ia !== 'aucune') console.log(`Verdicts IA RGAA  : ${okVerdict}/${attendu.elements.length}`);
  console.log(`Autonomie globale : ${m.tauxAutonomiePct}% (${m.tranchesAutonomes}/${m.totalVerdicts} sans humain : Étage 1=${m.autonomeEtage1}, Étage 2=${m.autonomeEtage2}, Escalades AV=${m.escaladesRestantes}, Résolus humain=${m.resolusHumain})`);
  console.log(`Fiches humaines   : ${fiches.length} -> ${path.join(sortieDir, 'FICHES-HUMAIN.md')}`);
  console.log('===================================================================\n');
} finally {
  serveur.close();
}
