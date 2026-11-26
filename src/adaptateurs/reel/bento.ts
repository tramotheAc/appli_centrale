/** Catalogue Bento (squelette) : GET /api/catalogue?sujet=… → outils, filtrés par groupes Entra ID. */
import type { Contexte, SujetId } from '../../domaine/types';
import type { CataloguePort, Outil } from '../../ports/CataloguePort';
import { appelBff } from './auth';

export class CatalogueBento implements CataloguePort {
  outils(sujet: SujetId) {
    return appelBff<Outil[]>(`/catalogue?sujet=${sujet}`);
  }
  lienOuverture(outil: Outil, ctx: Contexte) {
    const q = new URLSearchParams({ sujet: ctx.sujet });
    const v: Record<string, string | undefined> = { insee: ctx.commune, residence: ctx.residence, agence: ctx.perimetre.agence, secteur: ctx.perimetre.secteur, selection: ctx.selection?.join(',') };
    for (const [cle, param] of Object.entries(outil.parametres)) if (param && v[cle]) q.set(param, v[cle]!);
    return `${outil.url}?${q}`;
  }
}
