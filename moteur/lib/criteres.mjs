// Charge les fichiers produits par la fabrique (rgaa-fabrique-test / rgaa-fabrique-theme-*) sans jamais les modifier.
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';

const lireJson = async p => JSON.parse(await readFile(p, 'utf8'));
const existe = async p => access(p).then(() => true, () => false);

export async function chargerConfig(racine) {
  return lireJson(path.join(racine, 'config.json'));
}

export function depotDuCritere(config, critere, fabriqueOverride = null) {
  if (fabriqueOverride) return fabriqueOverride;
  return config.fabriques.parCritere?.[critere] || config.fabriques.defaut;
}

export async function chargerCritere(config, critere, { fabriqueOverride = null } = {}) {
  const depot = depotDuCritere(config, critere, fabriqueOverride);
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
  const depot = fabriqueOverride || config.fabriques.defaut;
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
