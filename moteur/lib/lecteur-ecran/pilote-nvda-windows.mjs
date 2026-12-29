// Pilote Windows réel : Firefox (Playwright, headless: false) + NVDA (FR) + add-on `rgaaAtDriver` (127.0.0.1:9234).
// Utilisable directement sur un PC Windows (tests locaux) ou hébergé dans `worker-windows/serveur-worker.mjs` (serveur prod).
// Produit des relevés conformes à ETATS_ARIA (points 4 à 8) sur la base de référence RGAA 4.1.2 officielle !
import net from 'node:net';
import { firefox } from 'playwright';

// Canal de secours : extrait les phrases prononcées depuis un fichier `nvda.log` (niveau Input/Output)
// ou un collage du Visualiseur de parole NVDA.
export function parserLogNvda(contenuBrut) {
  const phrases = [];
  for (const ligne of String(contenuBrut || '').split(/\r?\n/)) {
    // Format standard nvda.log : "IO - speech.speech.speak (17:12:04.123) - MainThread: Speaking ['Tarifs', 'tableau']"
    const m = ligne.match(/speech(?:\.speech)?\.speak\s*\(([\d:.]+)\)[^:]*:\s*(?:Speaking\s+)?(\[.*\])$/);
    if (m) {
      const horodatage = m[1];
      const morceaux = [...m[2].matchAll(/'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)"/g)]
        .map(x => (x[1] ?? x[2] ?? '').replace(/\\'/g, "'").replace(/\\"/g, '"').trim())
        .filter(Boolean);
      if (morceaux.length) phrases.push({ horodatage, texte: morceaux.join(' ') });
    }
  }
  return phrases;
}

export function appelNvdaRpc(host, port, method, params = {}, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const sock = net.createConnection({ host, port });
    let buf = '';
    const timer = setTimeout(() => {
      sock.destroy();
      reject(new Error(`Timeout NVDA rgaaAtDriver (${host}:${port}, méthode ${method})`));
    }, timeoutMs);

    sock.on('connect', () => {
      sock.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) + '\n');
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

export async function verifierSanteNvda({ host = '127.0.0.1', port = 9234 } = {}) {
  try {
    const status = await appelNvdaRpc(host, port, 'session.status', {}, 3000);
    return { ok: true, ...status };
  } catch (err) {
    return { ok: false, erreur: err.message };
  }
}

export async function executerPiloteNvdaWindows({
  url,
  parcours,
  host = process.env.NVDA_DRIVER_HOST || '127.0.0.1',
  port = Number(process.env.NVDA_DRIVER_PORT || 9234),
  baseReference = 'rgaa-defaut',
  journal = () => {},
}) {
  if (!parcours.length) {
    return {
      environnement: {
        os: 'Windows',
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

  // 1. Vérifier que NVDA + add-on `rgaaAtDriver` répondent avant de lancer Firefox
  const sante = await verifierSanteNvda({ host, port });
  if (!sante.ok) {
    journal(`Étage 2 (nvda-windows) : NVDA rgaaAtDriver injoignable sur ${host}:${port} (${sante.erreur}) → escalade Étage 3`);
    const parElement = {};
    for (const item of parcours) {
      parElement[item.element] = {
        element: item.element,
        domId: item.domId,
        selecteur: item.selecteur,
        critere: item.critere,
        typeParcours: item.typeParcours,
        essais: [{
          commande: 'connexion_nvda',
          statut: 'non_mesure',
          cause: `NVDA ou l'add-on rgaaAtDriver ne répond pas sur ${host}:${port} (${sante.erreur})`,
          annoncesBrutes: [],
        }],
      };
    }
    return {
      environnement: {
        os: 'Windows',
        navigateur: 'Firefox',
        apiAccessibilite: 'IAccessible2 / MSAA',
        aideTechnique: 'NVDA',
        langue: 'fr',
        dansBaseReferenceRGAA: true,
        baseReference,
        indisponible: true,
        erreur: sante.erreur,
      },
      parElement,
      annoncesGlobales: [],
    };
  }

  journal(`Étage 2 (nvda-windows) : connecté à NVDA ${sante.nvdaVersion} (${sante.os}, langue=${sante.langue}), lancement Firefox...`);

  const browser = await firefox.launch({ headless: false });
  const versionFirefox = browser.version();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  const page = await context.newPage();

  const parElement = {};
  const annoncesGlobales = [];

  try {
    await appelNvdaRpc(host, port, 'speech.clear', {});
    await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 });
    await page.bringToFront();
    await page.waitForTimeout(1500);

    // Garantir un `id` DOM unique sur chaque candidat pour le rattachement IAccessible2
    const domIdParElement = {};
    for (const item of parcours) {
      const domId = await page.evaluate(({ sel, fallbackId }) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        if (!el.id) el.id = fallbackId;
        return el.id;
      }, { sel: item.selecteur, fallbackId: `rgaa-nvda-${item.element}` });
      domIdParElement[item.element] = domId;
    }

    await page.waitForTimeout(500);
    const tousDomIds = Object.values(domIdParElement).filter(Boolean);
    const ia2Initial = await appelNvdaRpc(host, port, 'rgaa.inspectByDomIds', { domIds: tousDomIds }).catch(() => ({ parDomId: {} }));
    journal(`Étage 2 (nvda-windows) : IAccessible2 initial → ${Object.keys(ia2Initial.parDomId || {}).length}/${tousDomIds.length} cible(s) trouvée(s)`);

    for (const item of parcours) {
      const domId = domIdParElement[item.element];
      const noeudInit = domId ? (ia2Initial.parDomId?.[domId] || null) : null;
      await appelNvdaRpc(host, port, 'speech.clear', {});
      const essais = [];

      if (item.typeParcours === 'CANVAS_OU_IMAGE_ARIA') {
        // 1) Lecture réelle en tampon virtuel NVDA via treeInterceptor (même si non focusable au clavier !)
        const lectureVirtuelle = domId
          ? await appelNvdaRpc(host, port, 'rgaa.readByDomId', { domId, delayMs: 700 }).catch(() => null)
          : null;
        // 2) Complément focus si le tampon virtuel n'a rien vocalisé
        let { phrases } = await appelNvdaRpc(host, port, 'speech.getLog', {});
        if (!(phrases || []).length) {
          await page.evaluate(sel => {
            const el = document.querySelector(sel);
            if (!el) return;
            el.scrollIntoView({ block: 'center' });
            if (el.tabIndex < 0) el.setAttribute('tabindex', '-1');
            el.focus();
          }, item.selecteur);
          await page.waitForTimeout(700);
          ({ phrases } = await appelNvdaRpc(host, port, 'speech.getLog', {}));
        }
        const objCourant = lectureVirtuelle?.objet || await appelNvdaRpc(host, port, 'rgaa.inspectCurrentObject', {}).catch(() => null);
        annoncesGlobales.push(...(phrases || []));

        const texteRestitue = (phrases || []).map(p => p.texte).join(' ').trim();
        const estRestitue = Boolean(texteRestitue || noeudInit?.nom || objCourant?.nom);
        essais.push({
          commande: lectureVirtuelle?.methode || 'focus_element + lecture NVDA',
          mode: 'tampon_virtuel_nvda',
          roleRestitue: objCourant?.role || noeudInit?.role || null,
          nomRestitue: objCourant?.nom || noeudInit?.nom || null,
          nbEnfantsApi: noeudInit?.nbEnfants ?? null,
          annoncesBrutes: phrases || [],
          statut: estRestitue ? 'restitution_constatee' : 'absence_constatee',
        });
      } else if (item.typeParcours === 'TABLEAU_ARIA') {
        await appelNvdaRpc(host, port, 'rgaa.setBrowseMode', { passThrough: false }).catch(() => {});
        if (domId) await appelNvdaRpc(host, port, 'rgaa.readByDomId', { domId, delayMs: 600 }).catch(() => {});
        await page.evaluate(sel => {
          const el = document.querySelector(sel);
          if (!el) return;
          el.scrollIntoView({ block: 'center' });
          const firstCell = el.querySelector('[role="columnheader"], [role="rowheader"], [role="cell"], th, td') || el;
          if (firstCell.tabIndex < 0) firstCell.setAttribute('tabindex', '-1');
          firstCell.focus();
        }, item.selecteur);
        await page.waitForTimeout(500);
        await appelNvdaRpc(host, port, 'rgaa.setBrowseMode', { passThrough: false }).catch(() => {});
        // Déplacements tableau natifs NVDA : Ctrl+Alt+Flèche droite puis Ctrl+Alt+Flèche bas
        await appelNvdaRpc(host, port, 'interaction.sendGesture', { gesture: 'control+alt+rightArrow', delayMs: 650 }).catch(() => {});
        await appelNvdaRpc(host, port, 'interaction.sendGesture', { gesture: 'control+alt+downArrow', delayMs: 650 }).catch(() => {});
        const { phrases } = await appelNvdaRpc(host, port, 'speech.getLog', {});
        const objCourant = await appelNvdaRpc(host, port, 'rgaa.inspectCurrentObject', {}).catch(() => null);
        annoncesGlobales.push(...(phrases || []));

        const cellules = noeudInit?.cellules || [];
        const nbColHeaders = cellules.filter(c => /COLUMNHEADER/i.test(c?.role || '')).length;
        const nbRowHeaders = cellules.filter(c => /ROWHEADER/i.test(c?.role || '')).length;

        essais.push({
          commande: 'focus_tableau + Ctrl+Alt+Right + Ctrl+Alt+Down (NVDA)',
          mode: 'tampon_virtuel_tableau_nvda',
          roleRestitue: noeudInit?.role || null,
          nomRestitue: noeudInit?.nom || null,
          celluleFinaleNvda: objCourant,
          structureRestituee: noeudInit ? {
            tableInfo: noeudInit.tableInfo,
            nbColumnHeadersExposes: nbColHeaders,
            nbRowHeadersExposes: nbRowHeaders,
            cellules,
          } : null,
          annoncesBrutes: phrases || [],
          statut: (/TABLE/i.test(noeudInit?.role || '') || (phrases || []).some(p => /tableau|colonne|ligne/i.test(p.texte)))
            ? 'restitution_constatee'
            : 'absence_constatee',
        });
      } else if (item.typeParcours === 'CONTENU_CACHE_REVELE') {
        const presentAvant = Boolean(noeudInit);
        let noeudApres = noeudInit;
        if (item.controleSelecteur) {
          const loc = page.locator(item.controleSelecteur).first();
          await loc.scrollIntoViewIfNeeded();
          await loc.focus();
          await page.waitForTimeout(400);
          await appelNvdaRpc(host, port, 'interaction.sendGesture', { gesture: 'enter', delayMs: 500 }).catch(() => {});
          const estEncoreCache = () => page.evaluate(sel => {
            const el = document.querySelector(sel);
            if (!el) return true;
            return el.hasAttribute('hidden') || getComputedStyle(el).display === 'none' || el.getAttribute('aria-hidden') === 'true';
          }, item.selecteur);
          if (await estEncoreCache()) {
            await loc.click({ timeout: 2000 });
            await page.waitForTimeout(500);
          }
          await page.waitForTimeout(400);
          const ia2Apres = await appelNvdaRpc(host, port, 'rgaa.inspectByDomIds', { domIds: [domId] }).catch(() => ({ parDomId: {} }));
          noeudApres = domId ? (ia2Apres.parDomId?.[domId] || null) : null;
          if (noeudApres && domId) {
            await appelNvdaRpc(host, port, 'rgaa.readByDomId', { domId, delayMs: 700 }).catch(() => {});
          }
        }
        const { phrases } = await appelNvdaRpc(host, port, 'speech.getLog', {});
        annoncesGlobales.push(...(phrases || []));
        const presentApres = Boolean(noeudApres);

        essais.push({
          commande: item.controleSelecteur ? `Enter sur ${item.controleSelecteur} + lecture NVDA` : 'inspection_IA2_repos',
          mode: 'tampon_virtuel_nvda',
          presentDansApiAvantAction: presentAvant,
          presentDansApiApresAction: presentApres,
          roleApres: noeudApres?.role || null,
          annoncesBrutes: phrases || [],
          statut: item.controleSelecteur
            ? (!presentAvant && presentApres ? 'restitution_constatee' : 'absence_constatee')
            : (!presentAvant ? 'absence_constatee' : 'restitution_constatee'),
        });
      } else if (item.typeParcours === 'MEDIA_ET_ZONE_LIVE') {
        let etatCtrlAvant = null;
        let etatCtrlApres = null;
        if (item.controleSelecteur) {
          const ctrlDomId = item.controleDomId || await page.evaluate(sel => document.querySelector(sel)?.id || null, item.controleSelecteur);
          if (ctrlDomId) {
            const rAv = await appelNvdaRpc(host, port, 'rgaa.inspectByDomIds', { domIds: [ctrlDomId] }).catch(() => ({ parDomId: {} }));
            etatCtrlAvant = rAv.parDomId?.[ctrlDomId] || null;
          }
          const loc = page.locator(item.controleSelecteur).first();
          await loc.scrollIntoViewIfNeeded();
          await loc.focus();
          await page.waitForTimeout(400);
          await loc.click({ timeout: 2000 });
          await page.waitForTimeout(900);
          if (ctrlDomId) {
            const rAp = await appelNvdaRpc(host, port, 'rgaa.inspectByDomIds', { domIds: [ctrlDomId] }).catch(() => ({ parDomId: {} }));
            etatCtrlApres = rAp.parDomId?.[ctrlDomId] || null;
          }
        }
        const { phrases } = await appelNvdaRpc(host, port, 'speech.getLog', {});
        annoncesGlobales.push(...(phrases || []));
        const aChangementEtat = Boolean(
          etatCtrlAvant && etatCtrlApres &&
          JSON.stringify(etatCtrlAvant.etats) !== JSON.stringify(etatCtrlApres.etats)
        );
        const aAnnonceZoneLive = (phrases || []).some(p => /lecture|pause|son|coupé|rétabli|volume|piste|en cours|pressé/i.test(p.texte));

        essais.push({
          commande: item.controleSelecteur ? `focus + activation ${item.controleSelecteur} + écoute live NVDA` : 'inspection_IA2',
          mode: 'interaction_composant_et_live_region_nvda',
          roleRestitue: noeudInit?.role || null,
          nomRestitue: noeudInit?.nom || null,
          controleAvant: etatCtrlAvant,
          controleApres: etatCtrlApres,
          changementEtatApiObserve: aChangementEtat,
          annonceZoneLiveObservee: aAnnonceZoneLive,
          annoncesBrutes: phrases || [],
          statut: (aChangementEtat || aAnnonceZoneLive || noeudInit?.nom) ? 'restitution_constatee' : 'absence_constatee',
        });
      }

      parElement[item.element] = {
        element: item.element,
        domId,
        selecteur: item.selecteur,
        critere: item.critere,
        typeParcours: item.typeParcours,
        noeudApiInitial: noeudInit,
        essais,
      };
    }

    journal(`Étage 2 (nvda-windows) : terminé, ${Object.keys(parElement).length} élément(s), ${annoncesGlobales.length} annonce(s) NVDA capturée(s)`);
    return {
      environnement: {
        os: sante.os || 'Windows',
        navigateur: 'Firefox',
        versionNavigateur: versionFirefox,
        apiAccessibilite: 'IAccessible2 / MSAA',
        aideTechnique: 'NVDA',
        versionAideTechnique: sante.nvdaVersion,
        langue: sante.langue || 'fr',
        dansBaseReferenceRGAA: true,
        baseReference,
      },
      parElement,
      annoncesGlobales,
    };
  } finally {
    await browser.close();
  }
}
