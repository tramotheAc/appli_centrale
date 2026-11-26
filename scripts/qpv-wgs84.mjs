/**
 * Reprend le référentiel QPV 2024 d'OùKilEst (tramotheAc/sig, public/referentiels/qpv.geojson,
 * Lambert-93) et le reprojette une fois pour toutes en WGS84 pour MapLibre.
 * Même définition EPSG:2154 que sig/src/data/excel/coordinates.ts.
 *
 *   OUKILEST=../sig npm run referentiels:qpv
 */
import proj4 from 'proj4';
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

proj4.defs('EPSG:2154', '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
const conv = proj4('EPSG:2154', 'EPSG:4326');
const sig = resolve(process.env.OUKILEST ?? '../sig');
const fc = JSON.parse(readFileSync(join(sig, 'public/referentiels/qpv.geojson'), 'utf8'));
const r5 = (v) => Math.round(v * 1e5) / 1e5;
const walk = (c) => (typeof c[0] === 'number' ? conv.forward(c).map(r5) : c.map(walk));
const out = {
  type: 'FeatureCollection',
  features: fc.features.map((f) => ({
    type: 'Feature',
    properties: { code: f.properties.code_qp, nom: f.properties.lib_qp, insee: f.properties.insee_com, commune: f.properties.lib_com },
    geometry: { type: f.geometry.type, coordinates: walk(f.geometry.coordinates) },
  })),
};
writeFileSync('public/referentiels/qpv.geojson', JSON.stringify(out));
copyFileSync(join(sig, 'public/referentiels/departements.geojson'), 'public/referentiels/departements.geojson');
console.log(`✓ ${out.features.length} QPV reprojetés en WGS84, départements copiés`);
