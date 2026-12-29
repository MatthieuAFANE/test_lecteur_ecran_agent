#!/usr/bin/env node
// Serveur Worker Windows à déployer sur une VM Windows (ou un PC Windows) pour servir l'Étage 2 LECTEUR_ECRAN
// au serveur principal Linux.
//
// Sécurités intégrées :
//  - File d'attente FIFO stricte (1 seul job à la fois : évite toute collision de focus clavier NVDA)
//  - Authentification optionnelle par Bearer token (WORKER_TOKEN)
//  - Contexte Firefox neuf détruit après chaque job (isolation RGPD entre clients)
//  - Endpoint GET /sante vérifiant l'état de NVDA + add-on rgaaAtDriver
//
// Lancement sur Windows :
//   node worker-windows/serveur-worker.mjs [--port 9235] [--host 0.0.0.0]
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { executerCollecteEtage1 } from '../moteur/lib/collecte-etage1.mjs';
import { executerPiloteNvdaWindows, verifierSanteNvda } from '../moteur/lib/lecteur-ecran/pilote-nvda-windows.mjs';

export function creerServeurWorker({
  token = process.env.WORKER_TOKEN || '',
  nvdaHost = process.env.NVDA_DRIVER_HOST || '127.0.0.1',
  nvdaPort = Number(process.env.NVDA_DRIVER_PORT || 9234),
  executerCollecte = executerCollecteEtage1,
  executerMesure = executerPiloteNvdaWindows,
  verifierSante = verifierSanteNvda,
  journal = m => console.log(`[worker-windows] ${m}`),
} = {}) {
  // File FIFO 1 job à la fois
  let chaine = Promise.resolve();
  let enAttente = 0;

  const enfiler = tache => {
    enAttente++;
    const p = chaine.then(
      () => tache(),
      () => tache()
    );
    chaine = p.finally(() => { enAttente--; });
    return p;
  };

  const lireJson = req => new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString('utf8');
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error('Charge JSON trop volumineuse'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });

  const repondre = (res, status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };

  return http.createServer(async (req, res) => {
    if (token) {
      const auth = req.headers.authorization || '';
      if (auth !== `Bearer ${token}`) {
        return repondre(res, 401, { erreur: 'Non autorisé (token manquant ou invalide)' });
      }
    }

    if (req.method === 'GET' && req.url === '/sante') {
      const nvda = await verifierSante({ host: nvdaHost, port: nvdaPort });
      return repondre(res, 200, {
        ok: true,
        plateforme: process.platform,
        fileEnAttente: enAttente,
        nvda,
      });
    }

    if (req.method === 'POST' && req.url === '/mesurer') {
      let payload;
      try {
        payload = await lireJson(req);
      } catch (e) {
        return repondre(res, 400, { erreur: `JSON invalide : ${e.message}` });
      }
      if (!payload.url || !Array.isArray(payload.parcours)) {
        return repondre(res, 400, { erreur: 'Champs requis : url (string) et parcours (array)' });
      }
      try {
        const resultat = await enfiler(async () => {
          journal(`Job démarré : ${payload.url} (${payload.parcours.length} candidat(s), en file=${enAttente})`);
          return executerMesure({
            url: payload.url,
            parcours: payload.parcours,
            host: nvdaHost,
            port: nvdaPort,
            baseReference: payload.baseReference || 'rgaa-defaut',
            journal,
          });
        });
        return repondre(res, 200, resultat);
      } catch (e) {
        journal(`Erreur job : ${e.message}`);
        return repondre(res, 500, { erreur: e.message });
      }
    }

    // Route unifiée RGAA : exécute Étage 1 (extraction Firefox) ET Étage 2 (NVDA + Firefox)
    // dans le MÊME environnement Windows + Firefox (cohérence totale de la base de référence RGAA).
    if (req.method === 'POST' && req.url === '/collecter-et-mesurer') {
      let payload;
      try {
        payload = await lireJson(req);
      } catch (e) {
        return repondre(res, 400, { erreur: `JSON invalide : ${e.message}` });
      }
      if (!payload.url) {
        return repondre(res, 400, { erreur: 'Champ requis : url (string)' });
      }
      try {
        const resultat = await enfiler(async () => {
          journal(`Job unifié (Étage 1 + Étage 2) démarré : ${payload.url}`);
          const collecte = await executerCollecte(payload.url, { journal });
          const renduLecteurEcran = await executerMesure({
            url: payload.url,
            parcours: collecte.planEntonnoir.parcoursEtage2,
            host: nvdaHost,
            port: nvdaPort,
            baseReference: payload.baseReference || 'rgaa-defaut',
            journal,
          });
          collecte.renduLecteurEcran = renduLecteurEcran;
          return collecte;
        });
        return repondre(res, 200, resultat);
      } catch (e) {
        journal(`Erreur job unifié : ${e.message}`);
        return repondre(res, 500, { erreur: e.message });
      }
    }

    repondre(res, 404, { erreur: 'Route inconnue (utilisez GET /sante, POST /mesurer ou POST /collecter-et-mesurer)' });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
  const port = Number(opt('--port', process.env.WORKER_PORT || 9235));
  const host = opt('--host', process.env.WORKER_HOST || '0.0.0.0');
  const serveur = creerServeurWorker();
  serveur.listen(port, host, () => {
    console.log(`[worker-windows] En écoute sur http://${host}:${port} (GET /sante, POST /mesurer)`);
    console.log(`[worker-windows] Sécurité : file FIFO 1-job-à-la-fois active${process.env.WORKER_TOKEN ? ', auth Bearer active' : ', sans token (définir WORKER_TOKEN en prod)'}`);
  });
}
