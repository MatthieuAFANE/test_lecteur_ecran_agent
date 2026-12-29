// Runner exécuté à l'intérieur de la session xvfb-run + dbus-run-session + Orca.
// Pilote le vrai Firefox (Playwright), interroge la vraie sonde AT-SPI2 (Python) et découpe les SPEECH OUTPUT d'Orca.
import { firefox } from 'playwright';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';

const planPath = process.argv[2];
const plan = JSON.parse(await readFile(planPath, 'utf8'));

function lireAnnoncesOrca(logPath) {
  try {
    const raw = execFileSync('cat', [logPath], { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    const out = [];
    for (const ligne of raw.split('\n')) {
      const m = ligne.match(/^(\d{2}:\d{2}:\d{2}\.\d+)\s+-\s+SPEECH OUTPUT:\s+'(.*?)'(?:\s+\{|$)/);
      if (m) out.push({ heure: m[1], texte: m[2] });
    }
    return out;
  } catch {
    return [];
  }
}

function sonderAtspi(sondePath, domIds) {
  try {
    const out = execFileSync('python3', [sondePath, ...domIds.filter(Boolean)], {
      encoding: 'utf8',
      timeout: 10000,
    });
    return JSON.parse(out);
  } catch (e) {
    return { erreur: e.message, documentsTrouves: 0, parDomId: {}, tousNoeuds: [] };
  }
}

async function main() {
  const browser = await firefox.launch({
    headless: false,
    env: {
      ...process.env,
      GNOME_ACCESSIBILITY: '1',
      GTK_MODULES: 'gail:atk-bridge',
      ACCESSIBILITY_ENABLED: '1',
      MOZ_FORCE_ACCESSIBILITY: '1',
    },
  });

  const versionFirefox = browser.version();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  const page = await context.newPage();

  const parElement = {};

  try {
    await page.goto(plan.url, { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForTimeout(1500);

    // Garantir un `id` DOM unique sur chaque élément ciblé (sans modifier ceux existants) pour le rattachement AT-SPI2
    const domIdParElement = {};
    for (const item of plan.parcours) {
      const domId = await page.evaluate(({ sel, fallbackId }) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        if (!el.id) el.id = fallbackId;
        return el.id;
      }, { sel: item.selecteur, fallbackId: `rgaa-at-${item.element}` });
      domIdParElement[item.element] = domId;
    }

    await page.waitForTimeout(600);
    const tousDomIds = Object.values(domIdParElement).filter(Boolean);
    const atspiAvant = sonderAtspi(plan.sondeAtspi, tousDomIds);
    console.log(`AT-SPI2 initial : ${atspiAvant.documentsTrouves} document(s), ${Object.keys(atspiAvant.parDomId || {}).length} cible(s) trouvée(s)`);

    for (const item of plan.parcours) {
      const domId = domIdParElement[item.element];
      const noeudInitial = domId ? (atspiAvant.parDomId?.[domId] || null) : null;
      const idxDebut = lireAnnoncesOrca(plan.orcaLog).length;
      const essais = [];

      if (item.typeParcours === 'CANVAS_OU_IMAGE_ARIA') {
        // Focus ou navigation clavier/tampon virtuel vers l'élément graphique
        const aFocus = await page.evaluate(sel => {
          const el = document.querySelector(sel);
          if (!el) return false;
          if (el.tabIndex < 0) el.setAttribute('tabindex', '-1');
          el.focus();
          return document.activeElement === el;
        }, item.selecteur);
        await page.waitForTimeout(800);
        const annonces = lireAnnoncesOrca(plan.orcaLog).slice(idxDebut);
        const texteExpose = noeudInitial
          ? [noeudInitial.nomAtspi, noeudInitial.descriptionAtspi, noeudInitial.texteSousArbre].filter(Boolean).join(' | ')
          : '';
        const estRestitue = Boolean(
          noeudInitial &&
          (texteExpose.length > 0 || annonces.some(a => a.texte && !/Chargement|frame|Lecteur/i.test(a.texte)))
        );
        essais.push({
          commande: aFocus ? 'focus+lecture_AT_SPI2_Orca' : 'inspection_AT_SPI2',
          mode: 'navigation_virtuelle',
          roleRestitue: noeudInitial?.roleAtspi || null,
          nomRestitue: noeudInitial?.nomAtspi || null,
          texteSousArbreAtspi: noeudInitial?.texteSousArbre || null,
          annoncesBrutes: annonces,
          statut: !noeudInitial ? 'absence_constatee' : (estRestitue ? 'restitution_constatee' : 'absence_constatee'),
        });
      } else if (item.typeParcours === 'TABLEAU_ARIA') {
        // Navigation tableau réelle (raccourci Orca `t` ou focus dans la première cellule + déplacements Alt+Shift+Flèches)
        const tableInfo = noeudInitial?.tableauAtspi || null;
        await page.evaluate(sel => {
          const el = document.querySelector(sel);
          if (!el) return;
          const firstCell = el.querySelector('[role="columnheader"], [role="rowheader"], [role="cell"], th, td') || el;
          if (firstCell.tabIndex < 0) firstCell.setAttribute('tabindex', '-1');
          firstCell.focus();
        }, item.selecteur);
        await page.waitForTimeout(700);
        // Déplacements de cellule à cellule en mode Orca (Alt+Shift+ArrowRight / ArrowDown)
        await page.keyboard.press('Alt+Shift+ArrowRight');
        await page.waitForTimeout(500);
        await page.keyboard.press('Alt+Shift+ArrowDown');
        await page.waitForTimeout(500);
        const annonces = lireAnnoncesOrca(plan.orcaLog).slice(idxDebut);

        const nbColHeaders = (tableInfo?.cellules || []).filter(c => c.roleAtspi === 'column header').length;
        const nbRowHeaders = (tableInfo?.cellules || []).filter(c => c.roleAtspi === 'row header').length;
        const cellulesAvecEnTeteCol = (tableInfo?.cellules || []).filter(c => (c.enTetesColonneExposes || []).length > 0).length;
        const cellulesAvecEnTeteLig = (tableInfo?.cellules || []).filter(c => (c.enTetesLigneExposes || []).length > 0).length;

        essais.push({
          commande: 'focus_tableau + Alt+Shift+ArrowRight + Alt+Shift+ArrowDown',
          mode: 'tampon_virtuel_tableau',
          roleRestitue: noeudInitial?.roleAtspi || null,
          nomRestitue: noeudInitial?.nomAtspi || tableInfo?.captionAtspi || null,
          structureRestituee: tableInfo ? {
            nbLignes: tableInfo.nbLignes,
            nbColonnes: tableInfo.nbColonnes,
            nbColumnHeadersExposes: nbColHeaders,
            nbRowHeadersExposes: nbRowHeaders,
            cellulesAvecEnTeteColonne: cellulesAvecEnTeteCol,
            cellulesAvecEnTeteLigne: cellulesAvecEnTeteLig,
            cellules: tableInfo.cellules,
          } : null,
          annoncesBrutes: annonces,
          statut: tableInfo && noeudInitial?.roleAtspi === 'table' ? 'restitution_constatee' : 'absence_constatee',
        });
      } else if (item.typeParcours === 'CONTENU_CACHE_REVELE') {
        const presentAvant = Boolean(noeudInitial && !(noeudInitial.etatsAtspi || []).includes('defunct'));
        let noeudApres = noeudInitial;
        let annonces = [];
        if (item.controleSelecteur) {
          const loc = page.locator(item.controleSelecteur).first();
          await loc.scrollIntoViewIfNeeded();
          await loc.focus();
          await page.waitForTimeout(400);
          await page.keyboard.press('Enter');
          await page.waitForTimeout(400);
          const estEncoreCache = () => page.evaluate(sel => {
            const el = document.querySelector(sel);
            if (!el) return true;
            return el.hasAttribute('hidden') || getComputedStyle(el).display === 'none' || el.getAttribute('aria-hidden') === 'true';
          }, item.selecteur);
          if (await estEncoreCache()) {
            await page.keyboard.press('Space');
            await page.waitForTimeout(400);
          }
          if (await estEncoreCache()) {
            await loc.click({ timeout: 2000 });
            await page.waitForTimeout(500);
          }
          // Attendre que Gecko mette à jour l'arbre AT-SPI2 après retrait de `hidden`
          await page.waitForTimeout(500);
          const atspiApres = sonderAtspi(plan.sondeAtspi, [domId]);
          noeudApres = domId ? (atspiApres.parDomId?.[domId] || null) : null;
          if (noeudApres) {
            await page.evaluate(sel => {
              const el = document.querySelector(sel);
              if (el) {
                const cible = el.querySelector('p, a, button, h2, h3, span') || el;
                if (cible.tabIndex < 0) cible.setAttribute('tabindex', '-1');
                cible.focus();
              }
            }, item.selecteur);
            await page.waitForTimeout(800);
          }
          annonces = lireAnnoncesOrca(plan.orcaLog).slice(idxDebut);
        } else {
          annonces = lireAnnoncesOrca(plan.orcaLog).slice(idxDebut);
        }
        const presentApres = Boolean(noeudApres && ((noeudApres.etatsAtspi || []).includes('showing') || (noeudApres.texteSousArbre || '').length > 0));
        essais.push({
          commande: item.controleSelecteur ? `Enter sur ${item.controleSelecteur} + lecture cible` : 'inspection_AT_SPI2_repos',
          mode: 'tampon_virtuel',
          presentDansApiAvantAction: presentAvant,
          presentDansApiApresAction: presentApres,
          roleApres: noeudApres?.roleAtspi || null,
          texteExposeApres: noeudApres?.texteSousArbre || null,
          annoncesBrutes: annonces,
          statut: item.controleSelecteur
            ? (!presentAvant && presentApres ? 'restitution_constatee' : 'absence_constatee')
            : (!presentAvant ? 'absence_constatee' : 'restitution_constatee'),
        });
      } else if (item.typeParcours === 'MEDIA_ET_ZONE_LIVE') {
        let noeudApres = noeudInitial;
        let etatCtrlAvant = null;
        let etatCtrlApres = null;
        if (item.controleSelecteur) {
          const ctrlDomId = item.controleDomId || await page.evaluate(sel => document.querySelector(sel)?.id || null, item.controleSelecteur);
          if (ctrlDomId) {
            etatCtrlAvant = sonderAtspi(plan.sondeAtspi, [ctrlDomId]).parDomId?.[ctrlDomId] || null;
          }
          const loc = page.locator(item.controleSelecteur).first();
          await loc.focus();
          await page.waitForTimeout(500);
          await page.keyboard.press('Enter');
          await page.waitForTimeout(900);
          const idsToCheck = [domId, ctrlDomId].filter(Boolean);
          const atspiApres = sonderAtspi(plan.sondeAtspi, idsToCheck);
          noeudApres = domId ? (atspiApres.parDomId?.[domId] || null) : null;
          etatCtrlApres = ctrlDomId ? (atspiApres.parDomId?.[ctrlDomId] || null) : null;
        }
        const annonces = lireAnnoncesOrca(plan.orcaLog).slice(idxDebut);
        const aChangementEtat = Boolean(
          etatCtrlAvant && etatCtrlApres &&
          JSON.stringify(etatCtrlAvant.etatsAtspi) !== JSON.stringify(etatCtrlApres.etatsAtspi)
        );
        const aAnnonceZoneLive = annonces.some(a => /lecture|pause|son|coupé|rétabli|volume|piste|en cours/i.test(a.texte));
        essais.push({
          commande: item.controleSelecteur ? `focus + Enter sur ${item.controleSelecteur}` : 'inspection_AT_SPI2',
          mode: 'interaction_composant_et_live_region',
          roleRestitue: noeudApres?.roleAtspi || noeudInitial?.roleAtspi || null,
          nomRestitue: noeudApres?.nomAtspi || noeudInitial?.nomAtspi || null,
          controleAvant: etatCtrlAvant ? { role: etatCtrlAvant.roleAtspi, nom: etatCtrlAvant.nomAtspi, etats: etatCtrlAvant.etatsAtspi } : null,
          controleApres: etatCtrlApres ? { role: etatCtrlApres.roleAtspi, nom: etatCtrlApres.nomAtspi, etats: etatCtrlApres.etatsAtspi } : null,
          changementEtatApiObserve: aChangementEtat,
          annonceZoneLiveObservee: aAnnonceZoneLive,
          texteExposeApres: noeudApres?.texteSousArbre || null,
          annoncesBrutes: annonces,
          statut: (aChangementEtat || aAnnonceZoneLive || (noeudApres && noeudApres.nomAtspi)) ? 'restitution_constatee' : 'absence_constatee',
        });
      }

      parElement[item.element] = {
        element: item.element,
        domId,
        selecteur: item.selecteur,
        critere: item.critere,
        typeParcours: item.typeParcours,
        noeudAtspiInitial: noeudInitial,
        essais,
      };
    }

    const resultat = {
      environnement: {
        os: 'Linux (Ubuntu 24.04)',
        navigateur: 'Firefox',
        versionNavigateur: versionFirefox,
        apiAccessibilite: 'AT-SPI2',
        aideTechnique: 'Orca',
        versionAideTechnique: '46.1',
        langue: 'fr',
        dansBaseReferenceRGAA: plan.baseReference === 'linux-orca',
        baseReference: plan.baseReference,
        noteBaseReference: plan.baseReference === 'linux-orca'
          ? 'Environnement maîtrisé Linux (Firefox + Orca FR) déclaré comme base de référence applicable.'
          : 'ATTENTION RGAA 4.1.2 : Orca/Linux ne fait pas partie de la base de référence bureau par défaut (NVDA+Firefox, JAWS+Firefox, VoiceOver+Safari). Utiliser le pilote nvda-at-driver sous Windows pour une preuve opposable sur la base par défaut.',
      },
      parElement,
      annoncesGlobales: lireAnnoncesOrca(plan.orcaLog),
    };

    await writeFile(plan.outPath, JSON.stringify(resultat, null, 2), 'utf8');
  } finally {
    await browser.close();
  }
}

await main();
