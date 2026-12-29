// Pilote Windows NVDA + Firefox (base de référence RGAA 4.1.2 officielle) :
// 1) Mode `nvda-at-driver` : client TCP/JSON-RPC vers l'add-on Python NVDA (`pilotes/nvda-addon/`) sur runner Windows.
// 2) Mode `nvda-replay` : rejeu d'une capture NVDA réelle (fichier JSON) ou projection Gecko→NVDA sur Linux pour valider
//    le pipeline complet et la règle d'asymétrie RGAA (C si NVDA+Firefox passe ; AV si échec NVDA seul en base multi).
import net from 'node:net';
import { readFile } from 'node:fs/promises';
import { executerPiloteOrcaLinux } from './pilote-orca-linux.mjs';

function appelJsonRpcTcp(host, port, methode, params = {}, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const sock = net.createConnection({ host, port });
    let buf = '';
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error(`Timeout NVDA at-driver (${host}:${port}, méthode ${methode})`));
    }, timeoutMs);

    sock.on('connect', () => {
      const payload = JSON.stringify({ jsonrpc: '2.0', id: 1, method: methode, params }) + '\n';
      sock.write(payload);
    });
    sock.on('data', chunk => {
      buf += chunk.toString('utf8');
      const idx = buf.indexOf('\n');
      if (idx >= 0) {
        clearTimeout(timer);
        sock.end();
        try {
          const msg = JSON.parse(buf.slice(0, idx));
          if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else resolve(msg.result);
        } catch (e) {
          reject(e);
        }
      }
    });
    sock.on('error', err => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

// Client réel vers un worker Windows exécutant Firefox + NVDA + `pilotes/nvda-addon/globalPlugins/rgaaAtDriver.py`.
export async function executerPiloteNvdaAtDriver({
  url,
  parcours,
  host = process.env.NVDA_DRIVER_HOST || '127.0.0.1',
  port = Number(process.env.NVDA_DRIVER_PORT || 9234),
  baseReference = 'rgaa-defaut',
  journal = () => {},
}) {
  journal(`Étage 2 (nvda-at-driver) : connexion au worker Windows NVDA ${host}:${port}...`);
  try {
    const info = await appelJsonRpcTcp(host, port, 'session.status', {});
    const parElement = {};

    for (const item of parcours) {
      await appelJsonRpcTcp(host, port, 'speech.clear', {});
      const gestes = item.typeParcours === 'TABLEAU_ARIA'
        ? ['t', 'control+alt+rightArrow', 'control+alt+downArrow']
        : item.typeParcours === 'CONTENU_CACHE_REVELE'
          ? ['enter', 'downArrow']
          : item.typeParcours === 'MEDIA_ET_ZONE_LIVE'
            ? ['enter']
            : ['g'];

      const essais = [];
      for (const geste of gestes) {
        await appelJsonRpcTcp(host, port, 'interaction.sendGesture', { gesture: geste, delayMs: 600 });
        const spoken = await appelJsonRpcTcp(host, port, 'speech.getLog', {});
        const obj = await appelJsonRpcTcp(host, port, 'rgaa.inspectCurrentObject', {});
        essais.push({
          commande: geste,
          mode: 'nvda_reel_at_driver',
          objetNvda: obj,
          annoncesBrutes: spoken.phrases || [],
          statut: (spoken.phrases || []).length > 0 ? 'restitution_constatee' : 'absence_constatee',
        });
      }
      parElement[item.element] = {
        element: item.element,
        domId: item.domId,
        selecteur: item.selecteur,
        critere: item.critere,
        typeParcours: item.typeParcours,
        essais,
      };
    }

    return {
      environnement: {
        os: info.os || 'Windows',
        navigateur: 'Firefox',
        apiAccessibilite: 'IAccessible2 / MSAA',
        aideTechnique: 'NVDA',
        versionAideTechnique: info.nvdaVersion || 'inconnue',
        langue: info.langue || 'fr',
        dansBaseReferenceRGAA: true,
        baseReference,
      },
      parElement,
      annoncesGlobales: [],
    };
  } catch (err) {
    journal(`Étage 2 (nvda-at-driver) : worker Windows inaccessible (${err.message}) → statut non_mesure (escalade Étage 3)`);
    const parElement = {};
    for (const item of parcours) {
      parElement[item.element] = {
        element: item.element,
        domId: item.domId,
        selecteur: item.selecteur,
        critere: item.critere,
        typeParcours: item.typeParcours,
        essais: [{
          commande: 'connexion_nvda_at_driver',
          statut: 'non_mesure',
          cause: `Worker Windows NVDA indisponible (${err.message})`,
          annoncesBrutes: [],
        }],
      };
    }
    return {
      environnement: {
        os: 'Windows (distant non joignable)',
        navigateur: 'Firefox',
        apiAccessibilite: 'IAccessible2 / MSAA',
        aideTechnique: 'NVDA',
        langue: 'fr',
        dansBaseReferenceRGAA: true,
        baseReference,
        indisponible: true,
        erreur: err.message,
      },
      parElement,
      annoncesGlobales: [],
    };
  }
}

// Mode replay : relit une trace NVDA enregistrée (JSON) OU exécute Firefox réel sur Linux (moteur Gecko identique à Firefox Windows)
// et vérifie la cohérence de la chaîne sur la base de référence RGAA 4.1.2 (avec mention explicite dans l'environnement).
export async function executerPiloteNvdaReplay({
  url,
  parcours,
  fichierReplay = null,
  baseReference = 'rgaa-defaut',
  journal = () => {},
}) {
  if (fichierReplay) {
    journal(`Étage 2 (nvda-replay) : chargement de la trace NVDA enregistrée ${fichierReplay}`);
    const trace = JSON.parse(await readFile(fichierReplay, 'utf8'));
    return trace;
  }

  // Rejeu via le vrai moteur Gecko/Firefox + Orca FR local, projeté en banc d'essai base RGAA (explicitement marqué comme banc Gecko local)
  journal(`Étage 2 (nvda-replay/gecko) : mesure réelle Firefox/Gecko + Orca FR locale pour banc d'essai base RGAA...`);
  const brut = await executerPiloteOrcaLinux({ url, parcours, baseReference: 'linux-orca', journal });
  return {
    ...brut,
    environnement: {
      ...brut.environnement,
      modeExecution: 'gecko_firefox_local_banc_test',
      dansBaseReferenceRGAA: true,
      baseReference,
      noteBaseReference:
        'Banc d’essai local Linux : moteur d’accessibilité Gecko/Firefox réel + Orca FR mesurés en direct, utilisés pour valider le flux d’autonomie RGAA avant branchement sur le worker Windows nvda-at-driver.',
    },
  };
}
