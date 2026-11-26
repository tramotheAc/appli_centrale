/**
 * Power BI Embedded (squelette, non branché dans la maquette).
 *
 * Intégration prévue avec powerbi-client :
 *   1. GET /api/pbi/jeton?rapport={id}  → { embedUrl, accessToken, reportId } (jeton OBO, RLS par agence / secteur)
 *   2. powerbi.embed(el, { type: 'report', tokenType: Embed, settings: { navContentPaneEnabled: false, layoutType: compact ? MobilePortrait : Custom } })
 *   3. report.setFilters([...]) : filtres de base sur les colonnes du référentiel de clés
 *        Ref_Commune[code_insee], Ref_Residence[code_residence], Ref_Orga[agence], Ref_Orga[secteur], Ref_Orga[collaborateur]
 *   4. report.on('dataSelected', e => …) : les points sélectionnés redeviennent des clés → sélection sur la carte
 *   5. report.setPage(nom) : bascule « Panneau » / page complète sans rechargement
 *   6. chiffres() : mesures du modèle sémantique via l'API executeQueries du BFF (mêmes droits)
 */
import type { Cles, Contexte, SujetId } from '../../domaine/types';
import type { ChiffresCertifies, IndicateurCarte, RapportPort } from '../../ports/RapportPort';
import { appelBff } from './auth';

export const filtresDepuisContexte = (ctx: Contexte) => {
  const f: { table: string; colonne: string; valeurs: string[] }[] = [];
  const p = ctx.perimetre;
  if (p.agence) f.push({ table: 'Ref_Orga', colonne: 'agence', valeurs: [p.agence] });
  if (p.secteur) f.push({ table: 'Ref_Orga', colonne: 'secteur', valeurs: [p.secteur] });
  if (ctx.commune) f.push({ table: 'Ref_Commune', colonne: 'code_insee', valeurs: [ctx.commune] });
  if (ctx.residence) f.push({ table: 'Ref_Residence', colonne: 'code_residence', valeurs: [ctx.residence] });
  if (ctx.selection?.length) f.push({ table: 'Ref_Residence', colonne: 'code_residence', valeurs: ctx.selection });
  return f;
};

export class RapportPowerBI implements RapportPort {
  async chiffres(ctx: Contexte) {
    return appelBff<ChiffresCertifies>('/pbi/chiffres', { method: 'POST', body: JSON.stringify({ sujet: ctx.sujet, filtres: filtresDepuisContexte(ctx) }) });
  }
  async indicateurCarte(sujet: SujetId, ctx: Contexte) {
    const r = await appelBff<Omit<IndicateurCarte, 'communes' | 'residences'> & { communes: Record<string, number>; residences: Record<string, number> }>(
      '/pbi/indicateur-carte', { method: 'POST', body: JSON.stringify({ sujet, filtres: filtresDepuisContexte(ctx) }) });
    return { ...r, communes: new Map(Object.entries(r.communes)), residences: new Map(Object.entries(r.residences)) };
  }
  surSelection(_cb: (cles: Cles[]) => void) {
    return () => undefined;
  }
}
