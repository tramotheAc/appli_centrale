import type { Commune, Contexte, Perimetre, Referentiel, Residence, Utilisateur } from './types';
import { fmtInt, somme } from './format';

/** Ce que voient la carte et les statistiques pour un contexte donné. */
export interface Portee {
  /** Communes du périmètre (filtres seuls). */
  communes: Commune[];
  /** Résidences du périmètre (filtres seuls). */
  residences: Residence[];
  /** Communes après la sélection (commune cliquée, résidence, sélection cartographique). */
  communesFocus: Commune[];
  /** Résidences après la sélection. */
  residencesFocus: Residence[];
}

export const filtreActif = (p: Perimetre) => !!(p.dept || p.agence || p.secteur || p.collab);

function residenceDansPerimetre(ref: Referentiel, r: Residence, p: Perimetre) {
  if (p.dept && r.insee.slice(0, 2) !== p.dept) return false;
  if (p.agence && r.agence !== p.agence) return false;
  if (p.secteur && r.secteur !== p.secteur) return false;
  if (p.collab && ref.secteur.get(r.secteur)?.responsable !== p.collab) return false;
  return true;
}

export function portee(ref: Referentiel, ctx: Pick<Contexte, 'perimetre' | 'commune' | 'residence' | 'selection'>): Portee {
  const p = ctx.perimetre;
  const residences = filtreActif(p) ? ref.residences.filter((r) => residenceDansPerimetre(ref, r, p)) : ref.residences;
  let communes: Commune[];
  if (!filtreActif(p)) communes = ref.communes;
  else {
    const ids = new Set(residences.map((r) => r.insee));
    communes = ref.communes.filter((c) => ids.has(c.insee) || (p.dept && !p.agence && !p.secteur && !p.collab && c.dep === p.dept));
  }
  if (ctx.selection?.length) {
    const rs = ctx.selection.map((code) => ref.residence.get(code)).filter((r): r is Residence => !!r);
    const ids = new Set(rs.map((r) => r.insee));
    return { communes, residences, communesFocus: ref.communes.filter((c) => ids.has(c.insee)), residencesFocus: rs };
  }
  let communesFocus = communes;
  let residencesFocus = residences;
  if (ctx.commune) {
    const c = ref.commune.get(ctx.commune);
    communesFocus = c ? [c] : [];
    residencesFocus = (filtreActif(p) ? residences : ref.residences).filter((r) => r.insee === ctx.commune);
  }
  if (ctx.residence) residencesFocus = residencesFocus.filter((r) => r.code === ctx.residence);
  return { communes, residences, communesFocus, residencesFocus };
}

export type TypePerimetre = 'mine' | 'agenceMine' | 'all' | 'commune' | 'custom';

export function typePerimetre(ctx: Pick<Contexte, 'perimetre' | 'commune'>, moi: Utilisateur): TypePerimetre {
  const p = ctx.perimetre;
  if (!filtreActif(p) && ctx.commune) return 'commune';
  if (p.secteur === moi.secteur && !p.collab && !p.dept) return 'mine';
  if (p.agence === moi.agence && !p.secteur && !p.collab && !p.dept) return 'agenceMine';
  if (!filtreActif(p)) return 'all';
  return 'custom';
}

export function libellePerimetre(ref: Referentiel, ctx: Pick<Contexte, 'perimetre' | 'commune'>): string {
  const p = ctx.perimetre;
  if (!filtreActif(p) && ctx.commune) return ref.commune.get(ctx.commune)?.nom ?? ctx.commune;
  if (p.collab) return `le secteur de ${p.collab}`;
  if (p.secteur) return `le secteur ${ref.secteur.get(p.secteur)?.nom ?? p.secteur}`;
  if (p.agence) return `l'${ref.agence.get(p.agence)?.nom.replace(/^Agence/, 'agence') ?? p.agence}`;
  if (p.dept) return ref.departements[p.dept] ?? `département ${p.dept}`;
  return 'tout le patrimoine';
}

/** Résumé chiffré d'un périmètre pour le sélecteur (« 12 communes, 3 450 logements »). */
export function resumePerimetre(ref: Referentiel, p: Perimetre) {
  const pt = portee(ref, { perimetre: p });
  return `${pt.communes.length} communes, ${fmtInt(somme(pt.residences, (r) => r.logements))} logements`;
}

/** Le périmètre « mon secteur » de l'utilisateur. */
export const perimetreDe = (type: 'mine' | 'agenceMine' | 'all', moi: Utilisateur): Perimetre =>
  type === 'mine' ? { agence: moi.agence, secteur: moi.secteur } : type === 'agenceMine' ? { agence: moi.agence } : {};
