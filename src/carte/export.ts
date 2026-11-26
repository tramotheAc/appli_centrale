/** Export de la sélection cartographique : GeoJSON et CSV (séparateur point-virgule, BOM pour Excel). */
import { DPE } from '../domaine/format';
import type { Referentiel } from '../domaine/types';

export function telecharger(nom: string, type: string, contenu: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenu], { type }));
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function exporterSelection(ref: Referentiel, codes: string[], format: 'geojson' | 'csv') {
  const rs = codes.map((c) => ref.residence.get(c)!).filter(Boolean);
  if (format === 'geojson') {
    const fc = {
      type: 'FeatureCollection',
      features: rs.map((r) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [+r.lon.toFixed(6), +r.lat.toFixed(6)] },
        properties: { code_residence: r.code, nom: r.nom, adresse: r.adresse, code_insee: r.insee, commune: ref.commune.get(r.insee)!.nom,
          agence: r.agence, secteur: r.secteur, logements: r.logements, annee: r.annee, dpe: DPE[r.dpe] },
      })),
    };
    telecharger('selection-residences.geojson', 'application/geo+json', JSON.stringify(fc, null, 1));
  } else {
    const lignes = rs.map((r) => [r.code, r.nom, r.adresse, r.insee, ref.commune.get(r.insee)!.nom, r.agence, r.secteur, r.logements, r.annee, DPE[r.dpe], r.lat.toFixed(6), r.lon.toFixed(6)].join(';'));
    telecharger('selection-residences.csv', 'text/csv;charset=utf-8', '﻿code_residence;nom;adresse;code_insee;commune;agence;secteur;logements;annee;dpe;latitude;longitude\n' + lignes.join('\n'));
  }
}

export function exporterCsv(nom: string, colonnes: string[], lignes: string[][]) {
  const cel = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  telecharger(nom, 'text/csv;charset=utf-8', '﻿' + [colonnes, ...lignes].map((l) => l.map(cel).join(';')).join('\n'));
}
