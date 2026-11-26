/**
 * Copie la charte visuelle Aiguillon dans src/theme/, épinglée sur le commit du clone local.
 * Convention de la charte : le projet la consomme par un clone local déclaré dans CHARTE.
 *
 *   CHARTE=../charte-visuelle npm run charte:sync
 *
 * Les fichiers copiés ne se modifient jamais ici : on met à jour la charte, puis on relance.
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const charte = resolve(process.env.CHARTE ?? '../charte-visuelle');
if (!existsSync(join(charte, 'jetons.css'))) {
  console.error(`Charte introuvable dans ${charte}. Renseigner CHARTE=<chemin du clone charte-visuelle>.`);
  process.exit(1);
}
let sha = 'inconnu';
try { sha = execSync('git rev-parse --short HEAD', { cwd: charte }).toString().trim(); } catch { /* pas un dépôt git */ }

const fichiers = [
  ['jetons.css', 'charte-jetons.css'],
  ['socle.css', 'charte-socle.css'],
  ['composants.css', 'charte-composants.css'],
  ['bouton-theme.css', 'charte-bouton-theme.css'],
  ['motif-rail.css', 'charte-motif-rail.css'],
];
for (const [src, dst] of fichiers) {
  const contenu = readFileSync(join(charte, src), 'utf8');
  writeFileSync(
    join('src/theme', dst),
    `/* Copie de tramotheAc/charte-visuelle@${sha} — ${src}. Ne pas modifier ici : mettre à jour depuis la charte (npm run charte:sync). */\n${contenu}`,
  );
  console.log(`✓ ${src} → src/theme/${dst}`);
}
// Le bandeau officiel est injecté dans --fond-rail (comme dans OùKilEst) : la charte ne le porte pas.
const b64 = readFileSync(join(charte, 'bandeau-gauche-bleu.png.base64'), 'utf8').replace(/\s+/g, '');
writeFileSync(
  'src/theme/charte-bandeau.css',
  `/* Bandeau officiel (charte-visuelle@${sha}/bandeau-gauche-bleu.png.base64), injecté dans --fond-rail. */\n:root { --fond-rail: url("data:image/png;base64,${b64}"); }\n`,
);
console.log('✓ bandeau-gauche-bleu.png.base64 → src/theme/charte-bandeau.css');
