// Charge les fichiers produits par la fabrique (rgaa-fabrique-test / rgaa-fabrique-theme-*) sans jamais les modifier.
// Si ces chemins locaux n'existent pas (ex. sur un autre PC Windows ou en CI), bascule automatiquement sur ./fabrique-lot/.
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const lireJson = async p => JSON.parse(await readFile(p, 'utf8'));
const existe = async p => access(p).then(() => true, () => false);

export async function chargerConfig(racine = RACINE) {
  const cfg = await lireJson(path.join(racine, 'config.json'));
  cfg._racine = racine;
  return cfg;
}

export async function resoudreDepot(config, critere = null, fabriqueOverride = null) {
  const racine = config._racine || RACINE;
  const fallback = path.resolve(racine, config.fabriques.fallbackPortable || './fabrique-lot');
  const candidats = [
    fabriqueOverride,
    process.env.RGAA_FABRIQUE_DIR || null,
    critere ? config.fabriques.parCritere?.[critere] : null,
    config.fabriques.defaut,
    fallback,
  ].filter(Boolean);

  for (const dep of candidats) {
    const cible = critere
      ? path.join(dep, 'criteres', `critere_${critere}`, 'version.json')
      : path.join(dep, 'registres', 'donnees.json');
    if (await existe(cible)) return dep;
  }
  throw new Error(`Impossible de trouver la fabrique${critere ? ` pour le critère ${critere}` : ''} (candidats : ${candidats.join(', ')})`);
}

export async function chargerCritere(config, critere, { fabriqueOverride = null } = {}) {
  const depot = await resoudreDepot(config, critere, fabriqueOverride);
  const dc = path.join(depot, 'criteres', `critere_${critere}`);
  const version = (await lireJson(path.join(dc, 'version.json'))).version;
  const so = path.join(dc, 'versions', version, 'sorties');
  const qc = path.join(depot, 'questions-client', `${critere}.md`);
  const collecte = await lireJson(path.join(so, 'collecte.json'));
  const tri = await lireJson(path.join(so, 'tri.json'));
  const tags = await lireJson(path.join(so, 'tags.json'));
  const skill = await readFile(path.join(so, 'SKILL.md'), 'utf8');
  const questions = (await existe(qc))
    ? await readFile(qc, 'utf8')
    : await readFile(path.join(so, 'questions.md'), 'utf8');

  const demandeLecteurEcran = (collecte.rendus || []).some(
    r => (typeof r === 'string' ? r : r.code) === 'LECTEUR_ECRAN'
  );

  return {
    critere,
    version,
    depot,
    demandeLecteurEcran,
    collecte,
    tri,
    tags,
    skill,
    questions,
  };
}

export async function chargerRegistres(config, { fabriqueOverride = null } = {}) {
  const depot = await resoudreDepot(config, null, fabriqueOverride);
  const r = {};
  for (const n of ['donnees', 'rendus', 'declencheurs', 'informations']) {
    r[n] = await lireJson(path.join(depot, 'registres', `${n}.json`));
  }
  r.tagsCommuns = await lireJson(path.join(depot, 'fabrique', 'tags-communs.json'));
  return r;
}

export const statutDe = tag => {
  if (!tag) return null;
  if (/^AV-/.test(tag)) return 'AV';
  return (tag.match(/-(NC|AV|C|NA)-/) || [])[1] || null;
};

export function tagsValidesDuCritere(critere, registres) {
  const ids = new Set((critere.tags?.tags || []).map(t => t.id));
  const communs = (registres.tagsCommuns?.tags || []).map(t => t.id);
  const sousTests = [...new Set((critere.tags?.tags || []).map(t => t.sousTest).filter(Boolean))];
  for (const c of communs) {
    ids.add(c);
    for (const st of sousTests) ids.add(`${st}-${c}`);
  }
  return ids;
}
