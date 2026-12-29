// Façade unifiée des pilotes LECTEUR_ECRAN (Étage 2) — compatible Linux & Windows.
import { executerPiloteOrcaLinux } from './pilote-orca-linux.mjs';
import { executerPiloteNvdaAtDriver, executerPiloteNvdaReplay } from './pilote-nvda-at-driver.mjs';
import { executerPiloteNvdaWindows } from './pilote-nvda-windows.mjs';
import { executerPiloteNvdaWorker } from './pilote-nvda-worker.mjs';

export function resoudrePiloteAuto(pilote) {
  if (pilote && pilote !== 'auto') return pilote;
  if (process.platform === 'win32') return 'nvda-windows';
  if (process.env.NVDA_WORKER_URL) return 'nvda-worker';
  return 'orca-linux';
}

export async function executerCollecteLecteurEcran({
  pilote = 'auto',
  url,
  parcours,
  baseReference = 'rgaa-defaut',
  fichierReplay = null,
  nvdaHost,
  nvdaPort,
  workerUrl,
  workerToken,
  journal = () => {},
}) {
  const effectif = resoudrePiloteAuto(pilote);

  if (effectif === 'aucun') {
    const parElement = {};
    for (const item of parcours) {
      parElement[item.element] = {
        element: item.element,
        domId: item.domId,
        selecteur: item.selecteur,
        critere: item.critere,
        typeParcours: item.typeParcours,
        essais: [{ commande: 'aucune', statut: 'non_mesure', cause: 'Rendu LECTEUR_ECRAN désactivé (--pilote aucun)', annoncesBrutes: [] }],
      };
    }
    return {
      environnement: { disponible: false, aideTechnique: null, baseReference, dansBaseReferenceRGAA: false },
      parElement,
      annoncesGlobales: [],
    };
  }

  if (effectif === 'nvda-windows') {
    return executerPiloteNvdaWindows({ url, parcours, host: nvdaHost, port: nvdaPort, baseReference, journal });
  }
  if (effectif === 'nvda-worker') {
    return executerPiloteNvdaWorker({ url, parcours, workerUrl, workerToken, baseReference, journal });
  }
  if (effectif === 'orca-linux') {
    return executerPiloteOrcaLinux({ url, parcours, baseReference, journal });
  }
  if (effectif === 'nvda-at-driver') {
    return executerPiloteNvdaAtDriver({ url, parcours, host: nvdaHost, port: nvdaPort, baseReference, journal });
  }
  if (effectif === 'nvda-replay') {
    return executerPiloteNvdaReplay({ url, parcours, fichierReplay, baseReference, journal });
  }
  throw new Error(`Pilote lecteur d'écran inconnu : ${effectif} (attendu : auto | nvda-windows | nvda-worker | orca-linux | nvda-at-driver | nvda-replay | aucun)`);
}
