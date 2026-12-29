// Étage 3 : Escalade humaine prémâchée en dernier recours + résolution automatique des réponses humaines.
// Principe : l'humain n'est appelé QUE sur les AV résiduels, avec un protocole pas-à-pas exact, des réponses fermées
// (`siReponse`, 0 token pour conclure) et une option de copier-coller du Visualiseur de parole NVDA/VoiceOver.
import { statutDe } from './criteres.mjs';

function protocolePour(critereId, elData, tagObj) {
  const sel = elData?.selecteur || tagObj.selecteur;
  const domId = elData?.domId;
  const ctrl = elData?.restitutionLecteurEcran?.essais?.[0]?.commande || null;

  if (critereId === '1.3') {
    return {
      objectif: 'Vérifier si l’alternative ou le contenu alternatif de l’image/<canvas> est effectivement vocalisé et pertinent.',
      combinaisonsRecommandees: ['Windows + Firefox + NVDA (FR)', 'macOS + Safari + VoiceOver (FR)'],
      etapesPasAPas: [
        `Ouvrir la page dans Firefox avec NVDA activé (et ouvrir Outils → Visualiseur de parole si souhaité).`,
        `Se positionner sur l’élément ${sel}${domId ? ` (id="${domId}")` : ''} avec la touche G (graphique suivant) ou les flèches haut/bas en mode navigation.`,
        `Noter exactement ce que NVDA vocalise pour cet élément (rôle + texte annoncé).`,
      ],
      questionFactuelle: `Quelle restitution le lecteur d’écran produit-il sur ${sel} ?`,
      optionsReponse: [
        { code: 'restitue_pertinent', libelle: 'Alternative vocalisée et fidèle à l’information visuelle', tagFinal: tagObj.sousTest === '1.3.8' ? '1.3.8-C-CONTENU_ALTERNATIF_RESTITUE' : '1.3.7-C-ALTERNATIVE_PERTINENTE' },
        { code: 'non_restitue', libelle: 'Rien n’est vocalisé (élément ignoré ou muet)', tagFinal: tagObj.sousTest === '1.3.8' ? '1.3.8-NC-CONTENU_ALTERNATIF_NON_RESTITUE' : '1.3.7-NC-CONTENU_ALTERNATIF_NON_PERTINENT' },
        { code: 'non_pertinent', libelle: 'Texte vocalisé mais non pertinent / nom de fichier', tagFinal: '1.3.7-NC-INCOHERENTE_AVEC_IMAGE' },
        { code: 'decoratif', libelle: 'Image purement décorative (aucune information)', tagFinal: '1.3.7-NA-DECORATION' },
      ],
    };
  }

  if (critereId === '5.6') {
    return {
      objectif: 'Vérifier que le tableau ARIA est reconnu comme tableau et que chaque en-tête est annoncé sur le bon axe lors des déplacements.',
      combinaisonsRecommandees: ['Windows + Firefox + NVDA (FR)', 'macOS + Safari + VoiceOver (FR)'],
      etapesPasAPas: [
        `Ouvrir la page dans Firefox avec NVDA activé.`,
        `Appuyer sur T pour sauter jusqu’au tableau ${sel}. Vérifier que NVDA annonce « tableau » + dimensions.`,
        `Utiliser Ctrl+Alt+Flèche droite pour changer de colonne et Ctrl+Alt+Flèche bas pour changer de ligne.`,
        `Vérifier si NVDA annonce automatiquement l’intitulé de colonne au changement de colonne et l’intitulé de ligne au changement de ligne.`,
      ],
      questionFactuelle: `Lors des déplacements Ctrl+Alt+Flèches dans ${sel}, les en-têtes sont-ils annoncés sur le bon axe ?`,
      optionsReponse: [
        { code: 'entetes_restitues', libelle: 'Oui : rôle tableau + en-têtes annoncés sur le bon axe', tagFinal: '5.6.1-C-COLUMNHEADER' },
        { code: 'entetes_absents', libelle: 'Non : cellules lues sans en-têtes ou tableau non reconnu', tagFinal: '5.6.1-NC-ENTETE_NON_DECLARE' },
        { code: 'tableau_mise_en_forme', libelle: 'Ce tableau ne présente pas de données tabulaires (mise en forme)', tagFinal: '5.6.1-NA-SANS_TABLEAU_DONNEES' },
      ],
    };
  }

  if (critereId === '10.8') {
    return {
      objectif: 'Vérifier que le contenu caché est ignoré au repos puis effectivement restitué après l’action utilisateur.',
      combinaisonsRecommandees: ['Windows + Firefox + NVDA (FR)', 'macOS + Safari + VoiceOver (FR)'],
      etapesPasAPas: [
        `Ouvrir la page dans Firefox avec NVDA activé.`,
        `Parcourir la zone autour de ${sel} aux flèches bas avant toute action : confirmer s’il est lu ou ignoré.`,
        ctrl ? `Déclencher le contrôle associé (${ctrl}) au clavier (Entrée ou Espace).` : `Vérifier si le contenu est visible à l’écran alors que NVDA ne le lit pas.`,
        `Revenir lire la zone aux flèches bas : confirmer si le contenu révélé est désormais vocalisé.`,
      ],
      questionFactuelle: `Quel est le comportement réel constaté au lecteur d’écran sur ${sel} ?`,
      optionsReponse: [
        { code: 'vocation_ignore', libelle: 'Contenu purement décoratif / technique ayant vocation à rester ignoré', tagFinal: '10.8.1-C-DECORATION' },
        { code: 'revele_et_restitue', libelle: 'Ignoré au repos, puis affiché et bien vocalisé après action clavier précédente', tagFinal: '10.8.1-C-ACTION_CLAVIER' },
        { code: 'non_restitue_ou_incoherent', libelle: 'Contenu utile visible mais ignoré par NVDA (ou non restitué après action)', tagFinal: '10.8.1-NC-ACTION_NON_RESTITUE' },
      ],
    };
  }

  // 4.13 (et défaut générique)
  return {
    objectif: 'Vérifier que le média ou son alternative est consultable et compatible avec le lecteur d’écran (nom, rôle, états, zones dynamiques).',
    combinaisonsRecommandees: ['Windows + Firefox + NVDA (FR)', 'Windows + Firefox + JAWS (FR)', 'macOS + Safari + VoiceOver (FR)'],
    etapesPasAPas: [
      `Ouvrir la page dans Firefox avec NVDA activé (et Visualiseur de parole ouvert).`,
      `Atteindre le média ${sel} à la touche Tab (contrôles) et aux flèches en mode navigation.`,
      `Activer les commandes proposées (lecture/pause, son, pistes) au clavier et observer si NVDA annonce les noms, rôles, changements d’état et messages dynamiques.`,
      `Si le lecteur/objet est inaccessible ou obsolète (ex. plug-in), vérifier si une alternative accessible adjacente offre les mêmes fonctionnalités.`,
    ],
    questionFactuelle: `Le média ${sel} (ou son alternative adjacente) est-il utilisable et correctement restitué au lecteur d’écran ?`,
    optionsReponse: [
      { code: 'interface_compatible', libelle: 'Oui : contrôles, états et annonces dynamiques correctement restitués', tagFinal: '4.13.1-C-INTERFACE_COMPATIBLE' },
      { code: 'alternative_compatible', libelle: 'Média direct non compatible, mais alternative équivalente et accessible présente', tagFinal: '4.13.1-C-ALTERNATIVE_COMPATIBLE' },
      { code: 'incompatible', libelle: 'Non : média/plug-in inaccessible sans alternative équivalente accessible', tagFinal: '4.13.1-NC-TECHNOLOGIE_INCOMPATIBLE' },
      { code: 'decoratif', libelle: 'Média purement décoratif sans aucune information', tagFinal: '4.13.1-NA-DECORATIF' },
    ],
  };
}

export function genererFichesEscalade({ url, rapport, collecte, elementsParCritere }) {
  const fiches = [];
  let numero = 1;

  for (const [critereId, res] of Object.entries(rapport.criteres)) {
    const els = elementsParCritere[critereId] || [];
    for (const item of res.elements) {
      if (statutDe(item.tag) !== 'AV') continue;
      const elData = els.find(e => e.element === item.element);
      const proto = protocolePour(critereId, elData, item);

      fiches.push({
        ficheId: `H-${String(numero++).padStart(2, '0')}`,
        critere: critereId,
        sousTest: item.sousTest,
        element: item.element,
        domId: elData?.domId || null,
        selecteur: item.selecteur,
        tagActuel: item.tag,
        url,
        capture: collecte.captures?.[item.element] || null,
        pourquoiEscalade: item.gardeFou || item.justificationCourte || 'Incertitude résiduelle ou outil hors périmètre.',
        dejaObserveParMachine: {
          etageEntonnoir: item.etageEntonnoir,
          balise: elData?.balise || null,
          extraitHtml: elData?.html?.slice(0, 400) || null,
          resumeLecteurEcran: elData?.restitutionLecteurEcran
            ? {
                environnement: elData.restitutionLecteurEcran.environnement?.aideTechnique,
                dansBaseReferenceRGAA: elData.restitutionLecteurEcran.environnement?.dansBaseReferenceRGAA,
                statutsEssais: (elData.restitutionLecteurEcran.essais || []).map(e => ({
                  commande: e.commande,
                  statut: e.statut,
                  annonces: (e.annoncesBrutes || []).map(a => a.texte).slice(0, 6),
                })),
              }
            : null,
        },
        protocole: proto,
        siReponse: Object.fromEntries(proto.optionsReponse.map(o => [o.code, o.tagFinal])),
        accepteCollageSpeechViewer: true,
      });
    }
  }

  return fiches;
}

export function formaterFichesMarkdown(fiches, rapport) {
  const m = rapport.metriquesAutonomie;
  const lignes = [
    `# Fiches de vérification humaine guidée (dernier recours)`,
    ``,
    `- **URL auditée** : ${rapport.url}`,
    `- **Pilote lecteur d’écran** : ${rapport.pilote} (base : ${rapport.baseReference})`,
    `- **Autonomie IA** : **${m.tauxAutonomiePct} %** (${m.tranchesAutonomes}/${m.totalVerdicts} verdicts tranchés sans humain ; **${fiches.length}** fiche(s) restante(s))`,
    ``,
  ];

  if (!fiches.length) {
    lignes.push(`> Aucune intervention humaine nécessaire : 100 % des éléments de cette page ont été tranchés de manière autonome.`);
    return lignes.join('\n') + '\n';
  }

  for (const f of fiches) {
    lignes.push(
      `---`,
      ``,
      `## ${f.ficheId} — Critère ${f.critere} (${f.sousTest}) · \`${f.selecteur}\` (\`${f.element}\`)`,
      ``,
      `- **Tag actuel** : \`${f.tagActuel}\``,
      `- **Pourquoi l’IA escalade** : ${f.pourquoiEscalade}`,
      f.capture ? `- **Capture élément** : \`${f.capture}\`` : null,
      `- **Combinaison recommandée** : ${f.protocole.combinaisonsRecommandees.join(' ou ')}`,
      ``,
      `### Protocole pas-à-pas`,
      ...f.protocole.etapesPasAPas.map((e, i) => `${i + 1}. ${e}`),
      ``,
      `### Ce que le moteur a déjà relevé`,
      '```json',
      JSON.stringify(f.dejaObserveParMachine, null, 2),
      '```',
      ``,
      `### Réponse rapide (1 clic → résout le verdict sans rappel LLM)`,
      `**${f.protocole.questionFactuelle}**`,
      ...f.protocole.optionsReponse.map(o => `- \`${o.code}\` : ${o.libelle} → \`${o.tagFinal}\``),
      ``,
      `*(Option alternative : coller directement les lignes du **Visualiseur de parole NVDA** dans le champ \`speechViewer\` de la réponse JSON pour rejugement automatique par l’agent.)*`,
      ``
    );
  }

  return lignes.filter(l => l !== null).join('\n');
}

// Applique les réponses fermées (`siReponse`) directement sans rappeler le LLM (0 token !).
// Retourne aussi la liste des éléments ayant reçu un collage `speechViewer` libre pour rejugement ciblé.
export function appliquerReponsesFermees({ rapport, fiches, reponsesHumain }) {
  const entrees = reponsesHumain?.fiches || [];
  const resolusSansLlm = [];
  const aRejugerAvecSpeechViewer = [];

  for (const rep of entrees) {
    const fiche = fiches.find(
      f => f.ficheId === rep.ficheId || (f.element === rep.element && (!rep.critere || f.critere === rep.critere))
    );
    if (!fiche) continue;

    if (rep.code && fiche.siReponse?.[rep.code]) {
      const nouveauTag = fiche.siReponse[rep.code];
      const critRes = rapport.criteres[fiche.critere];
      const target = critRes?.elements?.find(e => e.element === fiche.element && e.sousTest === fiche.sousTest);
      if (target) {
        target.tagPrecedent = target.tag;
        target.tag = nouveauTag;
        target.statut = statutDe(nouveauTag);
        target.preuve = 'declaratif';
        target.resolutionHumaine = {
          ficheId: fiche.ficheId,
          mode: 'choix_ferme_siReponse',
          code: rep.code,
          commentaire: rep.commentaire || null,
          tokensUtilises: 0,
        };
        resolusSansLlm.push({ ficheId: fiche.ficheId, critere: fiche.critere, element: fiche.element, nouveauTag });
      }
    } else if (rep.speechViewer && String(rep.speechViewer).trim()) {
      aRejugerAvecSpeechViewer.push({
        fiche,
        speechViewer: String(rep.speechViewer).trim(),
        combinaison: rep.combinaison || 'Windows + Firefox + NVDA (FR)',
      });
    }
  }

  return { resolusSansLlm, aRejugerAvecSpeechViewer };
}
