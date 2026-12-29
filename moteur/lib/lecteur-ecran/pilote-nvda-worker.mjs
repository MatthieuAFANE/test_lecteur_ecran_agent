// Appelle le worker Windows en mode unifié RGAA : Étage 1 (extraction Firefox) + Étage 2 (NVDA + Firefox)
// exécutés sur le MÊME OS et le MÊME navigateur Firefox.
export async function executerCollecteUnifieeWorker({
  url,
  workerUrl = process.env.NVDA_WORKER_URL || 'http://127.0.0.1:9235',
  workerToken = process.env.WORKER_TOKEN || '',
  baseReference = 'rgaa-defaut',
  journal = () => {},
}) {
  const endpoint = `${workerUrl.replace(/\/$/, '')}/collecter-et-mesurer`;
  journal(`Collecte unifiée RGAA (nvda-worker) : Étage 1 Firefox + Étage 2 NVDA/Firefox sur ${endpoint}...`);
  const headers = { 'Content-Type': 'application/json' };
  if (workerToken) headers.Authorization = `Bearer ${workerToken}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ url, baseReference }),
    signal: AbortSignal.timeout(180000),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} : ${txt.slice(0, 300)}`);
  }
  return res.json();
}

// Client HTTP distant appelé depuis le serveur Linux vers `worker-windows/serveur-worker.mjs`.
// Envoie uniquement la liste ciblée des éléments Étage 2 et reçoit le relevé ETATS_ARIA NVDA+Firefox.
export async function executerPiloteNvdaWorker({
  url,
  parcours,
  workerUrl = process.env.NVDA_WORKER_URL || 'http://127.0.0.1:9235',
  workerToken = process.env.WORKER_TOKEN || '',
  baseReference = 'rgaa-defaut',
  journal = () => {},
}) {
  if (!parcours.length) {
    return {
      environnement: {
        os: 'Windows (worker distant)',
        navigateur: 'Firefox',
        apiAccessibilite: 'IAccessible2 / MSAA',
        aideTechnique: 'NVDA',
        langue: 'fr',
        dansBaseReferenceRGAA: true,
        baseReference,
      },
      parElement: {},
      annoncesGlobales: [],
    };
  }

  const endpoint = `${workerUrl.replace(/\/$/, '')}/mesurer`;
  journal(`Étage 2 (nvda-worker) : envoi de ${parcours.length} candidat(s) vers ${endpoint}...`);

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (workerToken) headers.Authorization = `Bearer ${workerToken}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ url, parcours, baseReference }),
      signal: AbortSignal.timeout(120000),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} : ${txt.slice(0, 300)}`);
    }
    const data = await res.json();
    journal(`Étage 2 (nvda-worker) : réponse reçue (${Object.keys(data.parElement || {}).length} élément(s), ${data.annoncesGlobales?.length || 0} annonce(s) NVDA)`);
    return data;
  } catch (err) {
    journal(`Étage 2 (nvda-worker) : worker Windows inaccessible (${err.message}) → statut non_mesure (escalade Étage 3)`);
    const parElement = {};
    for (const item of parcours) {
      parElement[item.element] = {
        element: item.element,
        domId: item.domId,
        selecteur: item.selecteur,
        critere: item.critere,
        typeParcours: item.typeParcours,
        essais: [{
          commande: 'appel_worker_windows',
          statut: 'non_mesure',
          cause: `Worker Windows inaccessible sur ${endpoint} (${err.message})`,
          annoncesBrutes: [],
        }],
      };
    }
    return {
      environnement: {
        os: 'Windows (worker distant injoignable)',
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
