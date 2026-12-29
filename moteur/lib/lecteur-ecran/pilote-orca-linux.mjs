// Pilote lecteur d'écran réel Linux : Firefox (Playwright) + AT-SPI2 (sonde Python) + Orca 46.x FR sous Xvfb/D-Bus.
// Produit des relevés conformes aux points (4) à (8) du code ETATS_ARIA (registres/donnees.json de rgaa-fabrique-test).
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SONDE_ATSPI = path.join(RACINE, 'pilotes', 'atspi_probe.py');
const RUNNER_INTERNE = path.join(RACINE, 'moteur', 'lib', 'lecteur-ecran', '_runner-orca-interne.mjs');

// Exécute le runner interne dans une session Xvfb + D-Bus isolée avec vrai Orca + vrai Firefox + AT-SPI2.
export async function executerPiloteOrcaLinux({
  url,
  parcours,
  baseReference = 'rgaa-defaut',
  journal = () => {},
}) {
  if (!parcours.length) {
    return {
      environnement: {
        os: 'Linux',
        navigateur: 'Firefox',
        apiAccessibilite: 'AT-SPI2',
        aideTechnique: 'Orca',
        langue: 'fr',
        dansBaseReferenceRGAA: baseReference === 'linux-orca',
        baseReference,
      },
      parElement: {},
      annoncesGlobales: [],
    };
  }

  const tmp = await mkdtemp(path.join(tmpdir(), 'rgaa-orca-'));
  const planPath = path.join(tmp, 'plan.json');
  const outPath = path.join(tmp, 'resultat.json');
  const orcaLog = path.join(tmp, 'orca.log');

  await writeFile(planPath, JSON.stringify({ url, parcours, baseReference, sondeAtspi: SONDE_ATSPI, orcaLog, outPath }), 'utf8');

  const scriptBash = `
set -e
export GTK_MODULES=gail:atk-bridge
export GNOME_ACCESSIBILITY=1
export ACCESSIBILITY_ENABLED=1
export MOZ_FORCE_ACCESSIBILITY=1
export LANG=fr_FR.UTF-8
export LC_ALL=fr_FR.UTF-8
/usr/libexec/at-spi-bus-launcher --launch-immediately >/dev/null 2>&1 &
sleep 1
orca --replace --debug-file=${JSON.stringify(orcaLog)} >/dev/null 2>&1 &
ORCA_PID=$!
sleep 2
node ${JSON.stringify(RUNNER_INTERNE)} ${JSON.stringify(planPath)}
STATUS=$?
kill $ORCA_PID 2>/dev/null || true
wait $ORCA_PID 2>/dev/null || true
exit $STATUS
`;

  journal(`Étage 2 (orca-linux) : lancement Xvfb + D-Bus + AT-SPI2 + Orca FR + Firefox sur ${parcours.length} candidat(s)...`);

  try {
    const { code, stderr } = await new Promise(resolve => {
      const p = spawn('xvfb-run', ['-a', 'dbus-run-session', '--', 'bash', '-c', scriptBash], {
        cwd: RACINE,
        env: { ...process.env },
      });
      let err = '';
      p.stdout.on('data', d => {
        for (const l of String(d).split('\n').filter(Boolean)) journal(`  [orca-runner] ${l}`);
      });
      p.stderr.on('data', d => { err += d; });
      p.on('close', c => resolve({ code: c, stderr: err }));
    });

    if (code !== 0) {
      throw new Error(`Runner Orca terminé avec code ${code} : ${stderr.slice(-600)}`);
    }

    const res = JSON.parse(await readFile(outPath, 'utf8'));
    journal(`Étage 2 (orca-linux) : terminé, ${Object.keys(res.parElement).length} élément(s) mesuré(s), ${res.annoncesGlobales.length} annonce(s) Orca capturée(s)`);
    return res;
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}
