/**
 * Jeu de démonstration — DONNÉES FICTIVES.
 * Territoire : communes et agences du jeu synthétique d'OùKilEst (scripts/demo-communes.mjs).
 * Résidences, secteurs, collaborateurs et indicateurs sont générés avec une graine fixe :
 * la démonstration est reproductible, et aucune valeur ne correspond à du patrimoine réel.
 */
import { AGENCES_DEMO, COMMUNES_DEMO } from '../../config/territoire.demo';
import { clamp, rnd } from '../../domaine/format';
import type { Agence, Chantier, Commune, Operation, Referentiel, Residence, Secteur, Utilisateur } from '../../domaine/types';

const NOMS_RES = ['Les Tilleuls', 'Le Clos des Vignes', 'Les Acacias', 'Le Parc', 'Les Mouettes', 'La Garenne', 'Les Cèdres', 'Bellevue',
  'Le Moulin', 'Les Peupliers', 'La Source', 'Les Charmilles', 'Le Belvédère', 'Les Glycines', 'Les Hortensias', 'Le Verger', 'Les Mimosas',
  'Plein Ciel', 'La Roseraie', 'Les Érables', 'Le Phare', 'Les Genêts', 'La Prairie', 'Les Marronniers', 'Les Ajoncs', 'Les Camélias',
  'Les Goélands', 'Les Iris', 'Les Terrasses', 'Le Hameau'];
const RUES = ['rue des Lilas', 'avenue Jean Jaurès', 'rue de la Mairie', 'allée des Chênes', 'boulevard de la Liberté', 'rue du Stade',
  "place de l'Église", 'rue Victor Hugo', 'impasse des Vergers', 'rue Pasteur', 'rue de Bretagne', 'rue du Port'];
const RESPONSABLES = ['Claire Moreau', 'Julien Brecq', 'Samia Haddad', 'Thomas Le Goff', 'Nadia Ferreira', 'Paul Vasseur', 'Morgane Riou',
  'Yann Kerjean', 'Inès Prigent', 'Erwan Cadiou', 'Léna Hamon', 'Hugo Salaün', 'Soizic Tanguy', 'Ronan Le Meur', 'Anne Jaouen',
  'Maël Guillou', 'Nolwenn Perrot', 'Loïc Morvan', 'Gwen Rolland', 'Sacha Le Bihan'];
export const DEPARTEMENTS: Record<string, string> = {
  '22': "Côtes-d'Armor (22)", '29': 'Finistère (29)', '35': 'Ille-et-Vilaine (35)', '44': 'Loire-Atlantique (44)', '56': 'Morbihan (56)',
};
const STADES = ['Étude de faisabilité', 'Foncier maîtrisé', 'Permis déposé', 'Permis obtenu', 'Chantier lancé'];

/** Indicateurs territoriaux d'une commune (avec ou sans patrimoine) : tension, SRU, foncier, score. */
export function indicateursTerritoriaux(insee: string, urb: number) {
  const g = rnd('a' + insee);
  const tension = 1.6 + 5.5 * urb + g() * 1.6;
  const sru = clamp(3 + 30 * urb + g() * 9, 2, 40);
  const foncier = 70 + 330 * urb + g() * 80;
  const score = clamp(100 * (0.48 * (tension - 1.5) / 8 + 0.34 * (sru < 25 ? (25 - sru) / 23 : 0) + 0.22 * (1 - (foncier - 70) / 430)), 2, 98);
  return { tension, sru, foncier, score };
}
/** Degré d'urbanité estimé depuis une population (communes hors patrimoine, contours geo.api.gouv.fr). */
export const urbDepuisPopulation = (pop: number) => clamp((Math.log10(Math.max(100, pop)) - 2) / 3.4, 0, 1);

export function construireReferentiel(): Referentiel {
  const agences: Agence[] = AGENCES_DEMO.map(([code, nom, ville], rang) => ({ code, nom, ville, rang }));
  const maxW = Math.max(...COMMUNES_DEMO.map((c) => c[4]));

  const communes: Commune[] = COMMUNES_DEMO.map(([insee, nom, lat, lon, poids, ag]) => {
    const urb = Math.log(1 + poids) / Math.log(1 + maxW);
    const t = indicateursTerritoriaux(insee, urb);
    const g = rnd('d' + insee);
    const demandes = Math.round(poids * 95 * (t.tension / 3) + 20);
    return {
      insee, nom, lat, lon, dep: insee.slice(0, 2), agences: ag.split('|'), ...t, demandes,
      attributions: Math.max(2, Math.round(demandes / t.tension)), delai: 6 + t.tension * 2.6 + g() * 5,
    };
  });

  // Résidences : réparties autour du centre de chaque commune, comme le générateur d'OùKilEst.
  const residences: Residence[] = [];
  const totalW = COMMUNES_DEMO.reduce((s, c) => s + c[4], 0);
  let n = 0;
  for (const c of communes) {
    const w = COMMUNES_DEMO.find((x) => x[0] === c.insee)![4];
    const urb = Math.log(1 + w) / Math.log(1 + maxW);
    const nb = Math.max(3, Math.round((w / totalW) * 1100));
    const spread = 0.004 + Math.sqrt(w) * 0.0032;
    const attract = clamp(0.35 + 0.5 * urb + (rnd('at' + c.insee)() - 0.5) * 0.4, 0.1, 1);
    const pris = new Set<string>();
    for (let i = 0; i < nb; i++) {
      const g = rnd(c.insee + 'r' + i);
      const gauss = () => Math.sqrt(-2 * Math.log(g() + 1e-12)) * Math.cos(2 * Math.PI * g());
      const lat = c.lat + gauss() * spread;
      const lon = c.lon + gauss() * spread * 1.4;
      const agence = c.agences.length > 1 ? c.agences[lat > c.lat ? 0 : 1] : c.agences[0];
      let nom = NOMS_RES[Math.floor(g() * NOMS_RES.length)];
      for (let k = 0; pris.has(nom) && k < NOMS_RES.length; k++) nom = NOMS_RES[(NOMS_RES.indexOf(nom) + 1) % NOMS_RES.length];
      if (pris.has(nom)) nom = `${nom} ${Math.floor(i / NOMS_RES.length) + 2}`;
      pris.add(nom);
      const logements = Math.round(8 + g() * g() * 150 + urb * 50);
      const annee = Math.round(1955 + g() * 68);
      const dpe = clamp(Math.round(1 + ((2026 - annee) / 66) * 4.6 + (g() - 0.5) * 2.2), 0, 6);
      const tauxImp = 1.3 + urb * 4 + g() * 3;
      residences.push({
        code: `R${1001 + n++}`, nom, insee: c.insee, agence, secteur: '', lat, lon,
        adresse: `${1 + Math.floor(g() * 80)} ${RUES[Math.floor(g() * RUES.length)]}`,
        logements, annee, dpe,
        vacants: Math.round(logements * clamp(0.07 - 0.06 * attract + g() * 0.03, 0.004, 0.15)),
        dureeVac: Math.round(22 + (1 - attract) * 95 + g() * 40),
        tauxImp,
        dette: Math.round(logements * 415 * 12 * (tauxImp / 100) * (0.9 + g() * 0.6)),
        menagesDette: Math.round((logements * tauxImp) / 100 * 3.1 + g() * 2),
        conso: Math.round([55, 95, 150, 215, 290, 375, 460][dpe] + g() * 30),
      });
    }
  }

  // Secteurs : deux par agence, de part et d'autre de la longitude médiane de son patrimoine.
  const secteurs: Secteur[] = [];
  let ri = 0;
  for (const a of agences) {
    const rs = residences.filter((r) => r.agence === a.code);
    const lons = rs.map((r) => r.lon).sort((x, y) => x - y);
    const med = lons[Math.floor(lons.length / 2)] ?? 0;
    const base = a.nom.replace(/^Agence /, '');
    for (const cote of ['Ouest', 'Est'] as const) {
      const s: Secteur = { id: `${a.code}-${cote === 'Ouest' ? 'O' : 'E'}`, nom: `${base} ${cote}`, agence: a.code, responsable: RESPONSABLES[ri++ % RESPONSABLES.length] };
      secteurs.push(s);
    }
    for (const r of rs) r.secteur = `${a.code}-${r.lon < med ? 'O' : 'E'}`;
  }

  const chantiers: Chantier[] = [];
  residences.filter((r) => r.dpe >= 5).forEach((r, i) => {
    const g = rnd('ch' + r.code);
    if (g() > 0.45) return;
    chantiers.push({
      id: `CH${201 + i}`, residence: r.code, lat: r.lat + (g() - 0.5) * 6e-4, lon: r.lon + (g() - 0.5) * 8e-4,
      nature: g() > 0.4 ? 'Réhabilitation thermique' : 'Remplacement des menuiseries',
      fin: `T${1 + Math.floor(g() * 4)} ${2027 + Math.floor(g() * 2)}`, budget: Math.round(r.logements * (18 + g() * 22)) * 1000,
    });
  });
  const operations: Operation[] = [...communes].sort((a, b) => b.score - a.score).slice(0, 14).map((c, i) => {
    const g = rnd('op' + c.insee);
    return {
      id: `OP${301 + i}`, insee: c.insee, lat: c.lat + (g() - 0.5) * 0.02, lon: c.lon + (g() - 0.5) * 0.03,
      nom: `Opération ${NOMS_RES[(i * 7 + 3) % NOMS_RES.length].replace(/^(Les|Le|La) /, '')}`,
      logements: 12 + Math.floor(g() * 50), stade: STADES[Math.floor(g() * STADES.length)],
      type: g() > 0.5 ? 'Construction neuve' : 'Acquisition-amélioration',
    };
  });

  const residencesDe = new Map<string, Residence[]>();
  for (const r of residences) residencesDe.set(r.insee, [...(residencesDe.get(r.insee) ?? []), r]);
  return {
    agences, secteurs, communes, residences, chantiers, operations, departements: DEPARTEMENTS,
    agence: new Map(agences.map((a) => [a.code, a])),
    secteur: new Map(secteurs.map((s) => [s.id, s])),
    commune: new Map(communes.map((c) => [c.insee, c])),
    residence: new Map(residences.map((r) => [r.code, r])),
    residencesDe,
  };
}

/** Utilisateur de démonstration. En cible : profil Entra ID et groupes (agence, secteur). */
export const UTILISATEUR_DEMO: Utilisateur = {
  nom: 'Claire Moreau', initiales: 'CM', fonction: 'Responsable de secteur Rennes Nord Ouest', agence: 'AG01', secteur: 'AG01-O',
};
