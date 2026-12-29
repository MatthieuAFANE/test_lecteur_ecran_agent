// Façade unifiée des pilotes LECTEUR_ECRAN (Étage 2).
import { executerPiloteOrcaLinux } from './pilote-orca-linux.mjs';
import { executerPiloteNvdaAtDriver, executerPiloteNvdaReplay } from './pilote-nvda-at-driver.mjs';

export async function executerCollecteLecteurEcran({
  pilote = 'orca-linux',
  url,
  parcours,
  baseReference = 'rgaa-defaut',
  fichierReplay = null,
  nvdaHost,
  nvdaPort,
  journal = () => {},
}) {
  if (pilote === 'aucun') {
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

  if (pilote === 'orca-linux') {
    return executerPiloteOrcaLinux({ url, parcours, baseReference, journal });
  }
  if (pilote === 'nvda-at-driver') {
    return executerPiloteNvdaAtDriver({ url, parcours, host: nvdaHost, port: nvdaPort, baseReference, journal });
  }
  if (pilote === 'nvda-replay') {
    return executerPiloteNvdaReplay({ url, parcours, fichierReplay, baseReference, journal });
  }
  throw new Error(`Pilote lecteur d'écran inconnu : ${pilote} (attendu : orca-linux | nvda-at-driver | nvda-replay | aucun)`);
}
