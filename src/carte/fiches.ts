/** Fiches d'attributs affichées par l'outil Interroger (HTML échappé, boutons d'action). */
import { DPE, DPE_COULEUR, fmtEur, fmtInt, fmtPct, formater } from '../domaine/format';
import type { Chantier, Commune, Operation, Referentiel, Residence } from '../domaine/types';
import type { IndicateurCarte } from '../ports/RapportPort';

export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const table = (lignes: [string, string][]) =>
  `<table class="fiche-attributs"><tbody>${lignes.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
const actions = (btns: [string, string, string][]) =>
  `<div class="fiche-actions">${btns.map(([act, code, lib]) => `<button type="button" class="bouton second" data-action="${act}" data-code="${esc(code)}">${esc(lib)}</button>`).join('')}</div>`;
export const pastilleDpe = (i: number) => `<span class="dpe" style="background:${DPE_COULEUR[i]}">${DPE[i]}</span>`;

export function ficheResidence(ref: Referentiel, r: Residence, ind?: IndicateurCarte) {
  const c = ref.commune.get(r.insee)!, s = ref.secteur.get(r.secteur);
  return `<div class="fiche"><b class="fiche-titre">${esc(r.nom)}</b><div class="fiche-sous">${esc(r.code)} · ${esc(r.adresse)}, ${esc(c.nom)}</div>
    ${table([
      ['Logements', fmtInt(r.logements)],
      ['Construction', String(r.annee)],
      ['DPE', pastilleDpe(r.dpe)],
      ...(ind ? [[esc(ind.libelleResidence), esc(formater(ind.residences.get(r.code) ?? 0, ind.formatResidence))] as [string, string]] : []),
      ['Agence', esc(ref.agence.get(r.agence)?.nom ?? '')],
      ['Secteur', `${esc(s?.nom ?? '')}<br><small>${esc(s?.responsable ?? '')}</small>`],
    ])}
    ${actions([['oukilest', r.code, 'Fiche dans OùKilEst'], ['outils', r.code, 'Outils avec ce contexte']])}</div>`;
}

export function ficheCommune(ref: Referentiel, insee: string, nom: string, c: Commune | undefined, ind?: IndicateurCarte) {
  const rs = ref.residencesDe.get(insee) ?? [];
  const v = ind?.communes.get(insee);
  return `<div class="fiche"><b class="fiche-titre">${esc(nom)}</b><div class="fiche-sous">Code INSEE ${esc(insee)}${c ? '' : ' · <span class="jeton">sans patrimoine</span>'}</div>
    ${table([
      ...(ind && v != null ? [[esc(ind.libelle), esc(formater(v, ind.format))] as [string, string]] : []),
      ['Résidences', fmtInt(rs.length)],
      ['Logements', fmtInt(rs.reduce((a, r) => a + r.logements, 0))],
      ...(c ? ([['Logements sociaux (SRU)', fmtPct(c.sru, 0)], ['Agence', esc(c.agences.map((a) => ref.agence.get(a)?.nom).join(', '))]] as [string, string][]) : []),
    ])}
    ${c ? actions([['zoom', insee, 'Centrer'], ['outils', insee, 'Outils avec ce contexte']]) : ''}</div>`;
}

export function ficheChantier(ref: Referentiel, ch: Chantier) {
  const r = ref.residence.get(ch.residence)!;
  return `<div class="fiche"><b class="fiche-titre">Chantier ${esc(ch.id)}</b><div class="fiche-sous">${esc(ch.nature)}</div>
    ${table([['Résidence', esc(r.nom)], ['Commune', esc(ref.commune.get(r.insee)!.nom)], ['Fin prévue', esc(ch.fin)], ['Budget', fmtEur(ch.budget)]])}
    ${actions([['residence', r.code, 'Voir la résidence']])}</div>`;
}

export function ficheOperation(ref: Referentiel, op: Operation) {
  return `<div class="fiche"><b class="fiche-titre">${esc(op.nom)}</b><div class="fiche-sous">${esc(op.type)} · ${esc(ref.commune.get(op.insee)!.nom)}</div>
    ${table([['Logements prévus', fmtInt(op.logements)], ['Stade', esc(op.stade)], ['Identifiant', esc(op.id)]])}
    ${actions([['commune', op.insee, 'Voir la commune']])}</div>`;
}
