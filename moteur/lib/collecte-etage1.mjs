// Étage 1 : Collecte Playwright commune (DOM, AOM, styles, masquages, tableaux, médias, états interactifs)
// + Routeur d'entonnoir qui identifie les seuls éléments ayant réellement besoin de l'Étage 2 (LECTEUR_ECRAN).
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

// Injecté dans la page : extrait toutes les données utiles aux 4 critères du lot (1.3, 4.13, 5.6, 10.8)
// en garantissant un ID_ELEMENT stable et un attribut temporaire `id` (ou existant) pour le rattachement AT-SPI2 / NVDA.
function extrairePageDansNavigateur(selecteursSuivis = []) {
  const cssEsc = s => (window.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/[^\w-]/g, '\\$&');
  function selecteurDe(el) {
    if (el.id && document.querySelectorAll('#' + cssEsc(el.id)).length === 1) return '#' + cssEsc(el.id);
    const parts = [];
    for (let x = el; x && x.nodeType === 1 && x !== document.documentElement; x = x.parentElement) {
      if (x.id && document.querySelectorAll('#' + cssEsc(x.id)).length === 1) {
        parts.unshift('#' + cssEsc(x.id));
        break;
      }
      let i = 1;
      for (let s = x.previousElementSibling; s; s = s.previousElementSibling) if (s.localName === x.localName) i++;
      parts.unshift(`${x.localName}:nth-of-type(${i})`);
    }
    return parts.join(' > ') || el.localName;
  }

  function masquesDe(el) {
    const out = [];
    for (let x = el; x && x.nodeType === 1; x = x.parentElement) {
      const cs = getComputedStyle(x);
      const soi = x === el;
      const sel = selecteurDe(x);
      if (x.getAttribute('aria-hidden') === 'true') out.push({ cause: 'aria-hidden', noeud: sel, soiMeme: soi });
      if (x.hasAttribute('inert')) out.push({ cause: 'inert', noeud: sel, soiMeme: soi });
      if (x.hasAttribute('hidden')) out.push({ cause: 'hidden', noeud: sel, soiMeme: soi, valeur: x.getAttribute('hidden') });
      if (cs.display === 'none') out.push({ cause: 'display:none', noeud: sel, soiMeme: soi });
      if (cs.visibility === 'hidden' && (soi || getComputedStyle(el).visibility === 'hidden')) {
        out.push({ cause: 'visibility:hidden', noeud: sel, soiMeme: soi });
      }
      if (parseFloat(cs.fontSize) === 0 && soi && (el.textContent || '').trim()) {
        out.push({ cause: 'font-size:0', noeud: sel, soiMeme: true });
      }
    }
    return out;
  }

  function canvasDessine(c) {
    try {
      const ctx = c.getContext('2d');
      if (!ctx || c.width === 0 || c.height === 0) return false;
      const data = ctx.getImageData(0, 0, Math.min(c.width, 400), Math.min(c.height, 400)).data;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) return true;
      return false;
    } catch {
      return null;
    }
  }

  function resoudreIdRefs(attrVal) {
    if (!attrVal) return null;
    return attrVal.trim().split(/\s+/).filter(Boolean).map(ref => {
      const matches = document.querySelectorAll('#' + cssEsc(ref));
      const cible = matches[0] || null;
      return {
        id: ref,
        existe: matches.length > 0,
        occurrences: matches.length,
        texte: cible ? (cible.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300) : null,
        masques: cible ? masquesDe(cible) : [],
      };
    });
  }

  function structureTableau(el) {
    const estHtml = el.localName === 'table';
    const lignes = [];
    if (estHtml) {
      const cap = el.querySelector(':scope > caption');
      for (const tr of el.querySelectorAll('tr')) {
        if (tr.closest('table') !== el) continue;
        const cells = [...tr.children].filter(c => c.localName === 'th' || c.localName === 'td').map(c => ({
          balise: c.localName,
          id: c.id || null,
          selecteur: selecteurDe(c),
          role: c.getAttribute('role'),
          scope: c.getAttribute('scope'),
          headers: c.getAttribute('headers'),
          texte: (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120),
          styles: { fontWeight: getComputedStyle(c).fontWeight, backgroundColor: getComputedStyle(c).backgroundColor },
        }));
        lignes.push(cells);
      }
      return { voie: 'HTML', caption: cap ? (cap.textContent || '').trim() : null, nbLignes: lignes.length, lignes };
    }
    // ARIA table
    const rowEls = [...el.querySelectorAll('[role~="row"]')].filter(r => r.closest('[role~="table"], table') === el);
    for (const row of rowEls) {
      const cells = [...row.querySelectorAll('[role~="columnheader"], [role~="rowheader"], [role~="cell"], [role~="gridcell"], div, span')]
        .filter(c => c.parentElement === row)
        .map(c => ({
          balise: c.localName,
          id: c.id || null,
          selecteur: selecteurDe(c),
          role: c.getAttribute('role'),
          texte: (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120),
          styles: { fontWeight: getComputedStyle(c).fontWeight, backgroundColor: getComputedStyle(c).backgroundColor },
        }));
      lignes.push(cells);
    }
    return { voie: 'ARIA', caption: el.getAttribute('aria-label') || null, nbLignes: lignes.length, lignes };
  }

  function attrsObj(el) {
    const o = {};
    for (const a of el.getAttributeNames()) o[a] = el.getAttribute(a);
    return o;
  }

  function releverNoeud(el, categories) {
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const masques = masquesDe(el);
    const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 && rect.width > 0 && rect.height > 0 && !masques.some(m => m.cause === 'display:none');
    const exposeAuxTa = !masques.some(m => ['aria-hidden', 'inert', 'hidden', 'display:none', 'visibility:hidden'].includes(m.cause));
    const attrs = attrsObj(el);
    const info = {
      domId: el.id || null,
      selecteur: selecteurDe(el),
      balise: el.localName,
      categories,
      attributs: attrs,
      html: el.outerHTML.slice(0, 2000),
      texte: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 1000),
      texteVisible: (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 1000),
      visible,
      exposeAuxTa,
      masques,
      boite: { x: Math.round(rect.x), y: Math.round(rect.y), largeur: Math.round(rect.width), hauteur: Math.round(rect.height) },
      focusable: el.tabIndex >= 0 && !el.disabled && visible,
      ariaLabelledby: resoudreIdRefs(attrs['aria-labelledby']),
      ariaDescribedby: resoudreIdRefs(attrs['aria-describedby']),
      ariaControls: resoudreIdRefs(attrs['aria-controls']),
      voisins: {
        avant: el.previousElementSibling ? { balise: el.previousElementSibling.localName, id: el.previousElementSibling.id || null, texte: (el.previousElementSibling.textContent || '').trim().slice(0, 120) } : null,
        apres: el.nextElementSibling ? { balise: el.nextElementSibling.localName, id: el.nextElementSibling.id || null, texte: (el.nextElementSibling.textContent || '').trim().slice(0, 120) } : null,
      },
      contexte: (() => {
        const res = [];
        for (let p = el.parentElement, i = 0; p && i < 4; p = p.parentElement, i++) {
          res.push({ balise: p.localName, id: p.id || null, role: p.getAttribute('role'), ariaLabel: p.getAttribute('aria-label') });
        }
        return res;
      })(),
    };
    if (el.localName === 'canvas') info.canvasDessine = canvasDessine(el);
    if (el.localName === 'table' || /\btable\b/.test(attrs.role || '')) info.structureTableau = structureTableau(el);
    if (el.localName === 'audio' || el.localName === 'video') {
      info.media = {
        controls: el.controls,
        muted: el.muted,
        paused: el.paused,
        duration: Number.isFinite(el.duration) ? el.duration : null,
        src: el.currentSrc || el.getAttribute('src') || null,
        nbTracks: el.textTracks?.length || 0,
      };
    }
    if (el.localName === 'object' || el.localName === 'embed') {
      info.media = {
        type: attrs.type || null,
        data: attrs.data || attrs.src || null,
        wmode: el.querySelector('param[name="wmode" i]')?.getAttribute('value') || attrs.wmode || null,
      };
    }
    return info;
  }

  // Recensement des éléments pertinents pour les 4 critères (1.3, 4.13, 5.6, 10.8)
  const map = new Map();
  const ajouter = (el, cat) => {
    if (!el || el.nodeType !== 1) return;
    if (!map.has(el)) map.set(el, new Set());
    map.get(el).add(cat);
  };

  // 1.3 : images, svg, canvas, role=img, input[type=image]
  for (const el of document.querySelectorAll('img, input[type="image"], svg, canvas, [role~="img"]')) ajouter(el, 'image_1_3');
  // 5.6 : tableaux HTML et ARIA
  for (const el of document.querySelectorAll('table, [role~="table"]')) ajouter(el, 'tableau_5_6');
  // 4.13 : médias, lecteurs personnalisés (conteneurs de média), objets/embed (sans dupliquer les enfants d'un [data-rgaa-lecteur])
  for (const el of document.querySelectorAll('audio, video, object, embed, [data-rgaa-lecteur], [aria-live], [role="status"], [role="alert"]')) {
    const parentLecteur = el.parentElement?.closest('[data-rgaa-lecteur]');
    if (parentLecteur) continue;
    ajouter(el, 'media_4_13');
  }
  // 10.8 : éléments porteurs d'un motif de masquage (direct, pas leurs enfants redondants)
  for (const el of document.querySelectorAll('body *')) {
    if (['script', 'style', 'template', 'link', 'meta'].includes(el.localName)) continue;
    const cs = getComputedStyle(el);
    const aMasqueDirect =
      el.getAttribute('aria-hidden') === 'true' ||
      el.hasAttribute('aria-hidden') ||
      el.hasAttribute('hidden') ||
      cs.display === 'none' ||
      cs.visibility === 'hidden' ||
      (parseFloat(cs.fontSize) === 0 && (el.textContent || '').trim().length > 0);
    if (aMasqueDirect) ajouter(el, 'cache_10_8');
  }
  // Conserver dans les états ACTION les éléments suivis depuis NORMAL (même si `hidden` ou `aria-hidden` vient d'être retiré !)
  for (const s of selecteursSuivis) {
    try {
      const el = document.querySelector(s.selecteur);
      if (el) for (const cat of s.categories) ajouter(el, cat);
    } catch {
      // ignore invalid selector
    }
  }

  // Contrôles interactifs susceptibles de révéler du contenu caché ou piloter un lecteur
  const controles = [...document.querySelectorAll('button, [role="button"], [aria-controls], [aria-expanded], [data-action]')].map(c => ({
    domId: c.id || null,
    selecteur: selecteurDe(c),
    balise: c.localName,
    texte: (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120),
    ariaControls: c.getAttribute('aria-controls'),
    ariaExpanded: c.getAttribute('aria-expanded'),
    ariaPressed: c.getAttribute('aria-pressed'),
    role: c.getAttribute('role'),
    focusable: c.tabIndex >= 0 && !c.disabled,
    visible: getComputedStyle(c).display !== 'none' && getComputedStyle(c).visibility !== 'hidden',
  }));

  const elements = [];
  let idx = 1;
  for (const [el, cats] of map.entries()) {
    const data = releverNoeud(el, [...cats]);
    data.id = `e${idx++}`;
    elements.push(data);
  }

  return {
    titre: document.title,
    langue: document.documentElement.lang || null,
    url: location.href,
    elements,
    controles,
  };
}

// Extrait l'arbre d'accessibilité Chromium (CDP Accessibility.getFullAXTree) pour compléter NOM_ACCESSIBLE / ROLE.
async function releverArbreAx(page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Accessibility.enable');
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const parBackendId = new Map();
    for (const n of nodes) {
      if (!n.backendDOMNodeId) continue;
      parBackendId.set(n.backendDOMNodeId, {
        ignore: !!n.ignored,
        raisonsIgnore: (n.ignoredReasons || []).map(r => r.name),
        role: n.role?.value || null,
        nom: n.name?.value || '',
        sourceNom: (n.name?.sources || []).find(s => !s.superseded && s.value?.value)?.type || null,
        description: n.description?.value || '',
        proprietes: Object.fromEntries((n.properties || []).map(p => [p.name, p.value?.value])),
      });
    }
    return { cdp, parBackendId };
  } catch {
    return { cdp, parBackendId: new Map() };
  }
}

async function enrichirAvecAx(page, elements) {
  const { cdp, parBackendId } = await releverArbreAx(page);
  try {
    await cdp.send('DOM.enable');
    for (const el of elements) {
      try {
        const handle = await page.locator(el.selecteur).first().elementHandle({ timeout: 500 });
        if (!handle) continue;
        const { objectId } = await cdp.send('DOM.resolveNode', {}).catch(() => ({}));
        void objectId;
        // Fallback fiable via Runtime.evaluate sur le sélecteur
        const res = await cdp.send('Runtime.evaluate', {
          expression: `document.querySelector(${JSON.stringify(el.selecteur)})`,
          returnByValue: false,
        });
        if (res.result?.objectId) {
          const { node } = await cdp.send('DOM.describeNode', { objectId: res.result.objectId });
          if (node?.backendNodeId && parBackendId.has(node.backendNodeId)) {
            el.ax = parBackendId.get(node.backendNodeId);
          }
        }
        await handle.dispose();
      } catch {
        // Élément non résolu dans l'AOM
      }
    }
  } finally {
    await cdp.detach().catch(() => {});
  }
}

// Routeur d'entonnoir : décide, élément par élément, si Étage 1 suffit ou s'il faut Étage 2 (LECTEUR_ECRAN).
export function planifierParcoursLecteurEcran(collecte) {
  const etatNormal = collecte.etats.find(e => e.etat === 'NORMAL');
  if (!etatNormal) return { etage1Suffisant: [], parcoursEtage2: [], opaquesEtage3: [] };

  const etage1Suffisant = [];
  const parcoursEtage2 = [];
  const opaquesEtage3 = [];

  for (const el of etatNormal.elements) {
    const attrs = el.attributs || {};

    // 1) Critère 1.3 : images / canvas / svg
    if (el.categories.includes('image_1_3')) {
      const aCumulSources = [attrs.alt, attrs['aria-label'], attrs['aria-labelledby'], attrs.title].filter(v => v != null && v !== '').length >= 2;
      if (el.balise === 'canvas') {
        const aContenuAlt = (el.texte || '').length > 0 || !!(attrs['aria-label'] || attrs['aria-labelledby'] || attrs.title);
        if (aContenuAlt) {
          parcoursEtage2.push({
            element: el.id,
            domId: el.domId,
            selecteur: el.selecteur,
            critere: '1.3',
            typeParcours: 'CANVAS_OU_IMAGE_ARIA',
            raison: 'Test 1.3.8 : vérifier que l’alternative ou le contenu interne du <canvas> est réellement restitué par le lecteur d’écran.',
          });
        } else {
          etage1Suffisant.push({ element: el.id, critere: '1.3', raison: '<canvas> sans alternative ni contenu interne (traitable sans lecteur d’écran).' });
        }
      } else if (aCumulSources || el.balise === 'svg' || /\bimg\b/.test(attrs.role || '')) {
        parcoursEtage2.push({
          element: el.id,
          domId: el.domId,
          selecteur: el.selecteur,
          critere: '1.3',
          typeParcours: 'CANVAS_OU_IMAGE_ARIA',
          raison: 'Voie ARIA/SVG ou cumul de sources d’alternative : vérifier la valeur réellement restituée.',
        });
      } else {
        etage1Suffisant.push({ element: el.id, critere: '1.3', raison: 'Image HTML native <img> avec une seule source alt (pas besoin de lecteur d’écran).' });
      }
    }

    // 2) Critère 5.6 : tableaux
    if (el.categories.includes('tableau_5_6')) {
      if (el.structureTableau?.voie === 'ARIA') {
        parcoursEtage2.push({
          element: el.id,
          domId: el.domId,
          selecteur: el.selecteur,
          critere: '5.6',
          typeParcours: 'TABLEAU_ARIA',
          raison: 'Tableau structuré en WAI-ARIA (role="table") : vérifier la restitution réelle du rôle tableau, des en-têtes et de leurs axes.',
        });
      } else {
        etage1Suffisant.push({ element: el.id, critere: '5.6', raison: 'Tableau HTML natif <table> (support natif : pas besoin de lancer le lecteur d’écran).' });
      }
    }

    // 3) Critère 10.8 : contenus cachés
    if (el.categories.includes('cache_10_8')) {
      const texteTrim = (el.texte || '').trim();
      const estSimpleSymboleDeco = texteTrim.length <= 2 && !/[a-zA-Z0-9À-ÿ]/.test(texteTrim);
      const estVisibleAvecAriaHidden = el.visible && attrs['aria-hidden'] === 'true' && !estSimpleSymboleDeco;
      // Trouver s'il existe un contrôle qui révèle cet élément dans les états interactifs
      const reveleDans = collecte.etats
        .filter(st => st.etat !== 'NORMAL')
        .find(st => {
          const apres = st.elements.find(x => x.selecteur === el.selecteur);
          return apres && apres.visible && apres.exposeAuxTa;
        });

      if (reveleDans) {
        parcoursEtage2.push({
          element: el.id,
          domId: el.domId,
          selecteur: el.selecteur,
          critere: '10.8',
          typeParcours: 'CONTENU_CACHE_REVELE',
          controleSelecteur: reveleDans.action?.selecteur || null,
          controleDomId: reveleDans.action?.domId || null,
          etatApres: reveleDans.etat,
          raison: 'Contenu caché révélé après action utilisateur : vérifier qu’il est ignoré au repos puis réellement restitué après activation.',
        });
      } else if (estVisibleAvecAriaHidden) {
        parcoursEtage2.push({
          element: el.id,
          domId: el.domId,
          selecteur: el.selecteur,
          critere: '10.8',
          typeParcours: 'CONTENU_CACHE_REVELE',
          controleSelecteur: null,
          raison: 'Contenu textuel visible portant aria-hidden="true" : confirmer son absence de restitution par le lecteur d’écran.',
        });
      } else {
        etage1Suffisant.push({ element: el.id, critere: '10.8', raison: estSimpleSymboleDeco ? 'Symbole décoratif court sous aria-hidden="true" (traitable sans lecteur d’écran).' : 'Contenu caché non révélé par action (jugement de vocation / masquage sur DOM+AOM).' });
      }
    }

    // 4) Critère 4.13 : médias, lecteurs, zones dynamiques
    if (el.categories.includes('media_4_13')) {
      const estObjetOpaque =
        (el.balise === 'object' || el.balise === 'embed') &&
        /flash|shockwave|java|silverlight|octet-stream/i.test(`${attrs.type || ''} ${attrs.data || ''} ${attrs.src || ''}`);
      if (estObjetOpaque) {
        opaquesEtage3.push({
          element: el.id,
          domId: el.domId,
          selecteur: el.selecteur,
          critere: '4.13',
          raison: 'Objet embarqué/plug-in opaque hors capacité de mesure automatique du navigateur.',
        });
      } else if (attrs['data-rgaa-lecteur'] !== undefined || el.balise === 'audio' || el.balise === 'video' || attrs['aria-live'] || ['status', 'alert'].includes(attrs.role || '')) {
        const controleMedia = etatNormal.controles.find(c =>
          el.html.includes(c.domId || '___') ||
          (c.ariaControls && c.ariaControls === el.domId)
        );
        parcoursEtage2.push({
          element: el.id,
          domId: el.domId,
          selecteur: el.selecteur,
          critere: '4.13',
          typeParcours: 'MEDIA_ET_ZONE_LIVE',
          controleSelecteur: controleMedia?.selecteur || null,
          controleDomId: controleMedia?.domId || null,
          raison: 'Lecteur média ou zone dynamique (4.13.1) : vérifier restitution du rôle, nom, changement d’état et annonce live-region.',
        });
      } else {
        etage1Suffisant.push({ element: el.id, critere: '4.13', raison: 'Élément média sans interaction dynamique spécifique.' });
      }
    }
  }

  return { etage1Suffisant, parcoursEtage2, opaquesEtage3 };
}

export async function executerCollecteEtage1(url, { journal = () => {}, dossierCaptures = null } = {}) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  const page = await context.newPage();

  const etats = [];
  const captures = {};

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForTimeout(300);

    // 1. État NORMAL
    const normal = await page.evaluate(extrairePageDansNavigateur);
    await enrichirAvecAx(page, normal.elements);
    etats.push({ etat: 'NORMAL', action: null, ...normal });
    journal(`Étage 1 (NORMAL) : ${normal.elements.length} éléments ciblés, ${normal.controles.length} contrôles`);

    // Captures optionnelles (page entière + éléments)
    if (dossierCaptures) {
      await mkdir(dossierCaptures, { recursive: true });
      await page.screenshot({ path: path.join(dossierCaptures, 'page-normal.png'), fullPage: true });
      captures.page = 'captures/page-normal.png';
      for (const el of normal.elements) {
        if (!el.visible) continue;
        try {
          const fname = `${el.id}.png`;
          await page.locator(el.selecteur).first().screenshot({ path: path.join(dossierCaptures, fname), timeout: 1500 });
          captures[el.id] = `captures/${fname}`;
        } catch {
          // ignore
        }
      }
    }

    // 2. Exploration des états interactifs (clic / clavier sur chaque contrôle non sensible)
    const selecteursSuivis = normal.elements.map(e => ({ selecteur: e.selecteur, categories: e.categories }));
    const controlesExplorables = normal.controles.filter(c => c.visible && c.focusable && !/supprim|paiement|deconnex|payer|commander/i.test(c.texte));
    for (let i = 0; i < controlesExplorables.length; i++) {
      const ctrl = controlesExplorables[i];
      const p2 = await context.newPage();
      try {
        await p2.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
        await p2.waitForTimeout(200);
        const loc = p2.locator(ctrl.selecteur).first();
        await loc.focus();
        // Essai clavier (Entrée) puis clic si besoin
        const avant = await p2.evaluate(() => document.body.innerHTML.length);
        await p2.keyboard.press('Enter');
        await p2.waitForTimeout(300);
        const apresClavier = await p2.evaluate(() => document.body.innerHTML.length);
        let modalite = 'clavier:Enter';
        if (apresClavier === avant) {
          await loc.click({ timeout: 2000 });
          await p2.waitForTimeout(300);
          modalite = 'pointeur:click';
        }
        const releve = await p2.evaluate(extrairePageDansNavigateur, selecteursSuivis);
        await enrichirAvecAx(p2, releve.elements);
        etats.push({
          etat: `ACTION_${i + 1}_${ctrl.domId || 'ctrl'}`,
          action: { selecteur: ctrl.selecteur, domId: ctrl.domId, texte: ctrl.texte, modalite },
          ...releve,
        });
      } catch (err) {
        journal(`Étage 1 (action ${ctrl.selecteur}) ignorée : ${err.message}`);
      } finally {
        await p2.close();
      }
    }
  } finally {
    await browser.close();
  }

  const collecte = {
    url,
    date: new Date().toISOString(),
    etats,
    captures,
  };
  collecte.planEntonnoir = planifierParcoursLecteurEcran(collecte);
  journal(
    `Entonnoir Étage 1 → ${collecte.planEntonnoir.etage1Suffisant.length} traités sans lecteur d’écran, ` +
    `${collecte.planEntonnoir.parcoursEtage2.length} envoyés à Étage 2 (LECTEUR_ECRAN), ` +
    `${collecte.planEntonnoir.opaquesEtage3.length} opaques (Étage 3)`
  );
  return collecte;
}
