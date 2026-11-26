/**
 * Le contexte est entièrement porté par l'URL : toute vue se rouvre à l'identique.
 * Exemple : #theme=vacance&agence=AG01&secteur=AG01-O&commune=35238&res=R1003&carte=60
 */
import { SUJETS } from '../config/sujets.config';
import { basemaps } from '../config/couches.config';
import type { CoucheId, Contexte, Referentiel, SujetId } from '../domaine/types';

export const COUCHES: CoucheId[] = ['indicateur', 'residences', 'agences', 'chantiers', 'operations', 'cadastre', 'qpv'];
export const COUCHES_DEFAUT: CoucheId[] = ['indicateur', 'residences'];

export function versUrl(ctx: Contexte): URLSearchParams {
  const p = new URLSearchParams();
  p.set('theme', ctx.sujet);
  const f = ctx.perimetre;
  if (f.dept) p.set('dept', f.dept);
  if (f.agence) p.set('agence', f.agence);
  if (f.secteur) p.set('secteur', f.secteur);
  if (f.collab) p.set('collab', f.collab);
  if (ctx.commune) p.set('commune', ctx.commune);
  if (ctx.residence) p.set('res', ctx.residence);
  if (ctx.selection?.length) p.set('sel', ctx.selection.join(','));
  p.set('carte', String(Math.round(ctx.carte)));
  if (ctx.fond !== 'plan') p.set('fond', ctx.fond);
  const c = ctx.couches.join(',');
  if (c !== COUCHES_DEFAUT.join(',')) p.set('couches', c);
  return p;
}

/** Lit l'URL ; ignore toute valeur inconnue du référentiel (lien ancien ou modifié à la main). */
export function depuisUrl(hash: string, ref: Referentiel): Partial<Contexte> | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const theme = p.get('theme');
  if (!theme || !SUJETS.some((s) => s.id === theme)) return null;
  const out: Partial<Contexte> = { sujet: theme as SujetId, perimetre: {} };
  const dept = p.get('dept'), agence = p.get('agence'), secteur = p.get('secteur'), collab = p.get('collab');
  if (dept && ref.departements[dept]) out.perimetre!.dept = dept;
  if (agence && ref.agence.has(agence)) out.perimetre!.agence = agence;
  if (secteur && ref.secteur.has(secteur)) out.perimetre!.secteur = secteur;
  if (collab && ref.secteurs.some((s) => s.responsable === collab)) out.perimetre!.collab = collab;
  const commune = p.get('commune'), res = p.get('res'), sel = p.get('sel');
  if (commune && ref.commune.has(commune)) out.commune = commune;
  if (res && ref.residence.has(res)) out.residence = res;
  if (sel) {
    const codes = sel.split(',').filter((c) => ref.residence.has(c));
    if (codes.length) out.selection = codes;
  }
  const carte = p.get('carte');
  if (carte != null && carte !== '' && !Number.isNaN(+carte)) out.carte = Math.max(0, Math.min(100, Math.round(+carte)));
  const fond = p.get('fond');
  if (fond && basemaps.some((b) => b.id === fond)) out.fond = fond;
  const couches = p.get('couches');
  if (couches != null) out.couches = couches.split(',').filter((c): c is CoucheId => (COUCHES as string[]).includes(c));
  return out;
}
