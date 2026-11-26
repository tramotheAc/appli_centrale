/**
 * Rapport de démonstration : simule les mesures des modèles Power BI sur les données fictives.
 * En mode réel, ces chiffres viennent du rapport intégré (adaptateurs/reel/powerbi.ts).
 */
import { sujet } from '../../config/sujets.config';
import { DPE, fmtDec, fmtEur, fmtInt, fmtPct, clamp, rnd, somme, type FormatId } from '../../domaine/format';
import { filtreActif, libellePerimetre, portee, type Portee } from '../../domaine/perimetre';
import type { Contexte, Referentiel, Residence, SujetId } from '../../domaine/types';
import type { ChiffresCertifies, IndicateurCarte, Kpi, RapportPort } from '../../ports/RapportPort';
import { indicateursTerritoriaux, urbDepuisPopulation } from './donneesFictives';

const pond = (rs: Residence[], f: (r: Residence) => number) => {
  const L = somme(rs, (r) => r.logements);
  return L ? somme(rs, (r) => f(r) * r.logements) / L : 0;
};
const tauxVac = (rs: Residence[]) => { const L = somme(rs, (r) => r.logements); return L ? (100 * somme(rs, (r) => r.vacants)) / L : 0; };
const tauxImp = (rs: Residence[]) => pond(rs, (r) => r.tauxImp);
const partFG = (rs: Residence[]) => { const L = somme(rs, (r) => r.logements); return L ? (100 * somme(rs.filter((r) => r.dpe >= 5), (r) => r.logements)) / L : 0; };

function serie12(cle: string, fin: number, vol: number, derive: number) {
  const g = rnd(cle), out: number[] = [];
  for (let i = 0; i < 12; i++) {
    const t = (11 - i) / 11;
    out.push(fin * (1 + derive * t) + fin * vol * (Math.sin(i * 0.9 + g() * 0.7) * 0.5 + (g() - 0.5)));
  }
  out[11] = fin;
  return out.map((v) => Math.max(0, v));
}

export class RapportDemo implements RapportPort {
  constructor(private readonly ref: Referentiel) {}

  private cle(ctx: Contexte) {
    const p = ctx.perimetre;
    return [ctx.sujet, p.dept, p.agence, p.secteur, p.collab, ctx.commune, ctx.residence, (ctx.selection ?? []).join(',')].join('|');
  }

  private evolution(ctx: Contexte, amp: number, unite: string, plusBasMieux: boolean): Kpi['evolution'] {
    const g = rnd(this.cle(ctx) + 'd');
    const brut = (g() - 0.62) * amp;
    const v = Math.sign(brut || 1) * Math.max(Math.abs(brut), 0.15 * amp);
    return { valeur: v, unite, favorable: plusBasMieux ? v < 0 : v > 0 };
  }

  private filtres(ctx: Contexte): string[] {
    const ref = this.ref, p = ctx.perimetre, out: string[] = [];
    if (p.dept) out.push(ref.departements[p.dept] ?? p.dept);
    if (p.agence) out.push(ref.agence.get(p.agence)?.nom ?? p.agence);
    if (p.secteur) out.push(`secteur ${ref.secteur.get(p.secteur)?.nom ?? p.secteur}`);
    if (p.collab) out.push(p.collab);
    if (ctx.commune) out.push(ref.commune.get(ctx.commune)?.nom ?? ctx.commune);
    if (ctx.residence) out.push(ref.residence.get(ctx.residence)?.nom ?? ctx.residence);
    if (ctx.selection?.length) out.push(`sélection cartographique de ${ctx.selection.length} résidences`);
    return out;
  }

  async chiffres(ctx: Contexte): Promise<ChiffresCertifies> {
    const S = sujet(ctx.sujet), ref = this.ref, pt = portee(ref, ctx), cle = this.cle(ctx);
    const base = {
      rapport: S.rapport, page: S.pagePanneau, certifie: true as const,
      actualisation: '26/11/2026 à 06:00', filtres: this.filtres(ctx),
    };
    const rs = pt.residencesFocus, cs = pt.communesFocus;
    const entier = ctx.perimetre && !filtreActif(ctx.perimetre) && !ctx.commune && !ctx.residence && !ctx.selection?.length;

    if (S.niveau === 'res' && !rs.length) {
      return {
        ...base, kpis: [], courbe: { titre: '', format: 'pct', series: [] },
        classement: { titre: '', format: 'pct', lignes: [] }, tableau: { titre: '', colonnes: [], lignes: [] },
        vide: { titre: `Pas de patrimoine sur ${libellePerimetre(ref, ctx)}`, message: 'Le sujet « Stratégie d’investissement » couvre aussi les communes où nous ne sommes pas encore présents.', proposition: 'invest' },
      };
    }

    const L = somme(rs, (r) => r.logements);
    let kpis: Kpi[];
    let courbe: ChiffresCertifies['courbe'];
    let tableau: ChiffresCertifies['tableau'];
    const selRes = (code: string) => ctx.residence === code || !!ctx.selection?.includes(code);
    const resLigne = (r: Residence, cellules: ChiffresCertifies['tableau']['lignes'][number]['cellules']) =>
      ({ cible: { type: 'residence' as const, code: r.code }, cellules: [r.nom, ref.commune.get(r.insee)!.nom, ...cellules], selectionne: selRes(r.code) });
    const tous = ref.residences;
    const ref12 = (fn: (x: Residence[]) => number, vol: number, derive: number, nom = 'Tout le patrimoine') =>
      ({ nom, valeurs: serie12(ctx.sujet + 'all', fn(tous), vol * 0.6, derive), reference: true });

    switch (ctx.sujet) {
      case 'vacance': {
        const V = somme(rs, (r) => r.vacants);
        kpis = [
          { libelle: 'Taux de vacance', valeur: tauxVac(rs), format: 'pct', evolution: this.evolution(ctx, 1.1, 'pt', true) },
          { libelle: 'Logements vacants', valeur: V, format: 'entier', note: `sur ${fmtInt(L)} logements` },
          { libelle: 'Durée moyenne de vacance', valeur: V ? somme(rs, (r) => r.dureeVac * r.vacants) / V : 0, format: 'jours' },
          { libelle: 'Loyers non perçus par mois', valeur: V * 455, format: 'eur' },
        ];
        courbe = { titre: 'Taux de vacance sur 12 mois', format: 'pct', plafond: 100,
          series: [{ nom: entier ? 'Tout le patrimoine' : 'Votre périmètre', valeurs: serie12(cle, tauxVac(rs), 0.18, 0.12) }, ...(entier ? [] : [ref12(tauxVac, 0.18, 0.12)])] };
        tableau = { titre: 'Résidences les plus touchées', colonnes: [{ libelle: 'Résidence' }, { libelle: 'Commune' }, { libelle: 'Logts', num: true }, { libelle: 'Vacants', num: true }, { libelle: 'Durée moy.', num: true }],
          lignes: [...rs].sort((a, b) => b.vacants - a.vacants).map((r) => resLigne(r, [fmtInt(r.logements), fmtInt(r.vacants), `${r.dureeVac} j`])) };
        break;
      }
      case 'impayes': {
        const m = somme(rs, (r) => r.menagesDette);
        kpis = [
          { libelle: "Taux d'impayés", valeur: tauxImp(rs), format: 'pct', evolution: this.evolution(ctx, 0.9, 'pt', true) },
          { libelle: 'Dette locative totale', valeur: somme(rs, (r) => r.dette), format: 'eur' },
          { libelle: 'Ménages en dette', valeur: m, format: 'entier', note: `sur ${fmtInt(L)} logements` },
          { libelle: "Plans d'apurement actifs", valeur: Math.round(m * 0.38), format: 'entier' },
        ];
        courbe = { titre: "Taux d'impayés sur 12 mois", format: 'pct', plafond: 100,
          series: [{ nom: entier ? 'Tout le patrimoine' : 'Votre périmètre', valeurs: serie12(cle, tauxImp(rs), 0.12, -0.05) }, ...(entier ? [] : [ref12(tauxImp, 0.12, -0.05)])] };
        tableau = { titre: 'Résidences avec la dette la plus élevée', colonnes: [{ libelle: 'Résidence' }, { libelle: 'Commune' }, { libelle: 'Logts', num: true }, { libelle: 'Taux', num: true }, { libelle: 'Dette', num: true }],
          lignes: [...rs].sort((a, b) => b.dette - a.dette).map((r) => resLigne(r, [fmtInt(r.logements), fmtPct(r.tauxImp), fmtEur(r.dette)])) };
        break;
      }
      case 'dpe': {
        const age = L ? somme(rs, (r) => (2026 - r.annee) * r.logements) / L : 0;
        kpis = [
          { libelle: 'Logements classés F ou G', valeur: partFG(rs), format: 'pct0', evolution: this.evolution(ctx, 3, 'pt', true) },
          { libelle: 'Logements G', valeur: somme(rs.filter((r) => r.dpe === 6), (r) => r.logements), format: 'entier', note: 'déjà indécents depuis 2025' },
          { libelle: 'Logements F', valeur: somme(rs.filter((r) => r.dpe === 5), (r) => r.logements), format: 'entier', note: 'échéance 2028' },
          { libelle: 'Âge moyen du bâti', valeur: age, format: 'ans' },
        ];
        courbe = { titre: 'Part F ou G sur 12 mois (effet des réhabilitations)', format: 'pct0', plafond: 100,
          series: [{ nom: entier ? 'Tout le patrimoine' : 'Votre périmètre', valeurs: serie12(cle, partFG(rs), 0.03, 0.22) }, ...(entier ? [] : [ref12(partFG, 0.03, 0.22)])] };
        tableau = { titre: 'Résidences prioritaires pour la rénovation', colonnes: [{ libelle: 'Résidence' }, { libelle: 'Commune' }, { libelle: 'Logts', num: true }, { libelle: 'DPE', num: true }, { libelle: 'Construite', num: true }],
          lignes: [...rs].sort((a, b) => b.dpe - a.dpe || b.logements - a.logements).map((r) => resLigne(r, [fmtInt(r.logements), { dpe: r.dpe }, String(r.annee)])) };
        break;
      }
      case 'invest': {
        const f = cs.map((c) => c.foncier).sort((a, b) => a - b);
        kpis = [
          { libelle: "Score moyen d'opportunité", valeur: cs.length ? somme(cs, (c) => c.score) / cs.length : 0, format: 'score', evolution: this.evolution(ctx, 6, 'pts', false) },
          { libelle: 'Communes sous 25 % de logements sociaux', valeur: cs.filter((c) => c.sru < 25).length, format: 'entier', note: `sur ${cs.length} communes` },
          { libelle: 'Tension moyenne', valeur: cs.length ? somme(cs, (c) => c.tension) / cs.length : 0, format: 'decimal', note: 'demandes pour une attribution' },
          { libelle: 'Foncier médian', valeur: f.length ? f[Math.floor(f.length / 2)] : 0, format: 'eurm2' },
        ];
        const d = somme(cs, (c) => c.demandes);
        courbe = { titre: 'Demandes de logement actives sur 12 mois', format: 'entier',
          series: [{ nom: 'Cette année', valeurs: serie12(cle, d, 0.05, -0.08) }, { nom: 'Année précédente', valeurs: serie12(cle + 'n1', d * 1.06, 0.05, -0.04), reference: true }] };
        tableau = { titre: 'Communes à étudier en priorité', colonnes: [{ libelle: 'Commune' }, { libelle: 'Score', num: true }, { libelle: 'Tension', num: true }, { libelle: 'Logts sociaux', num: true }, { libelle: 'Foncier', num: true }],
          lignes: [...cs].sort((a, b) => b.score - a.score).map((c) => ({ cible: { type: 'commune' as const, insee: c.insee }, selectionne: ctx.commune === c.insee,
            cellules: [c.nom, fmtInt(c.score), fmtDec(c.tension), fmtPct(c.sru, 0), `${fmtInt(c.foncier)} €/m²`] })) };
        break;
      }
      case 'demande': {
        const d = somme(cs, (c) => c.demandes), a = somme(cs, (c) => c.attributions);
        kpis = [
          { libelle: 'Tension (demandes par attribution)', valeur: a ? d / a : 0, format: 'decimal', evolution: this.evolution(ctx, 0.8, '', true) },
          { libelle: 'Demandes actives', valeur: d, format: 'entier' },
          { libelle: 'Attributions sur 12 mois', valeur: a, format: 'entier' },
          { libelle: "Délai moyen d'attente", valeur: d ? somme(cs, (c) => c.delai * c.demandes) / d : 0, format: 'mois' },
        ];
        courbe = { titre: 'Demandes actives sur 12 mois', format: 'entier',
          series: [{ nom: 'Cette année', valeurs: serie12(cle, d, 0.05, -0.07) }, { nom: 'Année précédente', valeurs: serie12(cle + 'n1', d * 1.06, 0.05, -0.035), reference: true }] };
        tableau = { titre: 'Communes les plus tendues', colonnes: [{ libelle: 'Commune' }, { libelle: 'Demandes', num: true }, { libelle: 'Attributions', num: true }, { libelle: 'Tension', num: true }, { libelle: 'Délai', num: true }],
          lignes: [...cs].sort((a2, b) => b.tension - a2.tension).map((c) => ({ cible: { type: 'commune' as const, insee: c.insee }, selectionne: ctx.commune === c.insee,
            cellules: [c.nom, fmtInt(c.demandes), fmtInt(c.attributions), fmtDec(c.tension), `${fmtInt(c.delai)} mois`] })) };
        break;
      }
      default: {
        const g = rnd('b' + cle);
        kpis = [
          { libelle: 'Taux de recouvrement', valeur: 97.6 + g() * 1.3, format: 'pct', evolution: this.evolution(ctx, 0.6, 'pt', false) },
          { libelle: "Loyers quittancés sur l'année", valeur: L * 415 * 12, format: 'eur' },
          { libelle: 'Dépenses de maintenance', valeur: L * 690, format: 'eur' },
          { libelle: 'Autofinancement net', valeur: 6.2 + g() * 3, format: 'pct' },
        ];
        courbe = { titre: 'Taux de recouvrement sur 12 mois', format: 'pct', plafond: 100,
          series: [{ nom: entier ? 'Tout le patrimoine' : 'Votre périmètre', valeurs: serie12(cle, kpis[0].valeur, 0.006, -0.004).map((v) => Math.min(v, 100)) }] };
        const g2 = rnd('p' + cle);
        tableau = { titre: 'Exécution budgétaire par poste', colonnes: [{ libelle: 'Poste' }, { libelle: 'Budget', num: true }, { libelle: 'Réalisé', num: true }, { libelle: 'Taux', num: true }],
          lignes: ([['Entretien courant', 210], ['Gros entretien', 320], ['Remise en état des logements', 95], ["Contrats d'exploitation", 140], ['Taxe foncière', 520]] as const).map(([n, k]) => {
            const b = L * k, re = b * (0.78 + g2() * 0.19);
            return { cible: { type: 'poste' as const, id: n }, selectionne: false, cellules: [n, fmtEur(b), fmtEur(re), fmtPct((100 * re) / (b || 1), 0)] };
          }) };
      }
    }
    return { ...base, kpis, courbe, classement: this.classement(ctx, pt), tableau };
  }

  private classement(ctx: Contexte, pt: Portee): ChiffresCertifies['classement'] {
    const S = sujet(ctx.sujet), ref = this.ref;
    if (ctx.sujet === 'budget') {
      const ags = [...new Set(pt.residences.map((r) => r.agence))];
      return { titre: 'Dépenses de maintenance par agence', format: 'eur',
        lignes: ags.map((a) => ({ cible: { type: 'agence' as const, code: a }, libelle: ref.agence.get(a)!.nom, selectionne: ctx.perimetre.agence === a,
          valeur: somme(pt.residences.filter((r) => r.agence === a), (r) => r.logements) * 690 })).sort((a, b) => b.valeur - a.valeur) };
    }
    if (S.niveau === 'res' && (ctx.commune || ctx.selection?.length)) {
      const ind = this.valeurResidence(ctx.sujet);
      return { titre: `${ind.libelle} par résidence`, format: ind.format,
        lignes: pt.residencesFocus.length && ctx.residence ? this.lignesRes(ctx, portee(ref, { ...ctx, residence: undefined }).residencesFocus) : this.lignesRes(ctx, pt.residencesFocus) };
    }
    const vals = this.valeursCommunes(ctx.sujet);
    return { titre: 'Où ça se concentre', sousTitre: `${S.indicateur.libelle} par commune`, format: S.indicateur.format,
      lignes: pt.communes.filter((c) => vals.has(c.insee)).map((c) => ({ cible: { type: 'commune' as const, insee: c.insee }, libelle: c.nom, valeur: vals.get(c.insee)!, selectionne: ctx.commune === c.insee }))
        .sort((a, b) => (S.indicateur.plusBasMieux || ctx.sujet === 'invest' ? b.valeur - a.valeur : a.valeur - b.valeur)) };
  }

  private lignesRes(ctx: Contexte, rs: Residence[]) {
    const ind = this.valeurResidence(ctx.sujet), multi = new Set(rs.map((r) => r.insee)).size > 1;
    return rs.map((r) => ({ cible: { type: 'residence' as const, code: r.code }, libelle: r.nom + (multi ? `, ${this.ref.commune.get(r.insee)!.nom}` : ''),
      valeur: ind.f(r), selectionne: ctx.residence === r.code })).sort((a, b) => b.valeur - a.valeur);
  }

  private valeurResidence(id: SujetId): { libelle: string; format: FormatId; f: (r: Residence) => number } {
    switch (id) {
      case 'impayes': return { libelle: "Taux d'impayés", format: 'pct', f: (r) => r.tauxImp };
      case 'dpe': return { libelle: 'Consommation (kWh/m² par an)', format: 'kwh', f: (r) => r.conso };
      default: return { libelle: 'Taux de vacance', format: 'pct', f: (r) => (100 * r.vacants) / r.logements };
    }
  }

  private valeursCommunes(id: SujetId): Map<string, number> {
    const ref = this.ref, out = new Map<string, number>();
    for (const c of ref.communes) {
      const rs = ref.residencesDe.get(c.insee) ?? [];
      if (id === 'invest') out.set(c.insee, c.score);
      else if (id === 'demande') out.set(c.insee, c.tension);
      else if (rs.length) out.set(c.insee, id === 'vacance' ? tauxVac(rs) : id === 'impayes' ? tauxImp(rs) : partFG(rs));
    }
    return out;
  }

  async indicateurCarte(id: SujetId, _ctx: Contexte, autres: { insee: string; population?: number }[] = []): Promise<IndicateurCarte> {
    const S = sujet(id), communes = this.valeursCommunes(id);
    // Les sujets territoriaux couvrent aussi les communes où le bailleur n'est pas présent.
    if (id === 'invest' || id === 'demande') {
      for (const a of autres) {
        if (communes.has(a.insee) || a.population == null) continue;
        const t = indicateursTerritoriaux(a.insee, urbDepuisPopulation(a.population));
        communes.set(a.insee, id === 'invest' ? t.score : clamp(t.tension, 1, 12));
      }
    }
    const vr = this.valeurResidence(id);
    const residences = new Map(this.ref.residences.map((r) => [r.code, vr.f(r)]));
    return { libelle: S.indicateur.libelle, format: S.indicateur.format, communes, residences, libelleResidence: vr.libelle, formatResidence: vr.format };
  }
}

export const libelleDpe = (i: number) => DPE[i];
