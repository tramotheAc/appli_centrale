/**
 * Produit index.html, à la racine du dépôt : toute la maquette dans un seul fichier, à ouvrir
 * d'un double-clic (file://) ou servie telle quelle par GitHub Pages « depuis la branche ».
 * bento-consultation.html, l'ancien nom, redirige vers index.html.
 *
 * Un fichier ouvert en file:// ne peut charger ni le worker MapLibre ni les QPV posés à côté
 * de lui : on les embarque dans la page, et le worker est servi depuis un blob.
 * Les services publics (tuiles IGN, geo.api.gouv.fr, géocodage) restent appelés en ligne.
 *
 *   npm run build:html
 */
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const tmp = '.html-unique';
execSync(`npx vite build --base ./ --outDir ${tmp} --emptyOutDir`, { stdio: 'inherit' });

const assets = join(tmp, 'assets');
const fichiers = readdirSync(assets);
const lire = (motif) => readFileSync(join(assets, fichiers.find((f) => motif.test(f))), 'utf8');
const css = lire(/\.css$/);
const js = lire(/^(?!maplibre-gl-worker).*\.js$/);
const worker = lire(/^maplibre-gl-worker.*\.js$/);
const qpv = readFileSync(join(tmp, 'referentiels', 'qpv.geojson'), 'utf8');

// Remplacements par fonction : le code minifié contient des « $' » et « $& » qu'une
// chaîne de remplacement interpréterait. Rien de ce qui est embarqué ne doit fermer la balise <script> qui le contient.
const sur = (t) => t.replace(/<\/(script)/gi, (_, m) => `<\\/${m}`).replace(/<!--/g, '<\\!--');
const html = readFileSync(join(tmp, 'index.html'), 'utf8')
  .replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, () => '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '')
  .replace('</head>', () => `<style>\n${css}\n</style>
<script type="text/plain" id="embarque-worker">${sur(worker)}</script>
<script type="application/json" id="embarque-qpv">${sur(qpv)}</script>
<script>
  window.__BENTO_EMBARQUE__ = {
    worker: URL.createObjectURL(new Blob([document.getElementById('embarque-worker').textContent], { type: 'text/javascript' })),
    qpv: JSON.parse(document.getElementById('embarque-qpv').textContent),
  };
</script>
</head>`)
  .replace('</body>', () => `<script type="module">\n${sur(js)}\n</script>\n</body>`);

writeFileSync('index.html', html);
writeFileSync('bento-consultation.html', `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Bento – consulter les données</title>
<meta http-equiv="refresh" content="0; url=index.html">
<script>location.replace('index.html' + location.hash);</script>
</head><body><p><a href="index.html">Ouvrir Bento – consulter les données</a></p></body></html>
`);
rmSync(tmp, { recursive: true, force: true });
console.log(`✓ index.html (${(html.length / 1024 / 1024).toFixed(1)} Mo)`);
