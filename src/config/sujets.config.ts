import type { FormatId } from '../domaine/format';
import type { SujetId } from '../domaine/types';

/**
 * Les sujets. Chacun porte sa répartition carte / statistiques suggérée, le rapport Power BI
 * qui l'incarne et la page « panneau » à afficher dans le volet étroit.
 */
export type FamilleId = 'gestion' | 'patrimoine' | 'pilotage';

/** Les familles d'univers métier, dans l'ordre de la page d'accueil et du volet. */
export const FAMILLES: { id: FamilleId; libelle: string; description: string; icone: string }[] = [
  { id: 'gestion', libelle: 'Gestion locative', description: 'Occupation, recouvrement et attribution des logements.', icone: 'f-gestion' },
  { id: 'patrimoine', libelle: 'Patrimoine et développement', description: 'État du parc, rénovation énergétique et stratégie d’implantation.', icone: 'f-patrimoine' },
  { id: 'pilotage', libelle: 'Pilotage financier', description: 'Exécution budgétaire et équilibre d’exploitation.', icone: 'f-pilotage' },
];

export interface SujetDef {
  id: SujetId;
  famille: FamilleId;
  libelle: string;
  description: string;
  icone: string;
  onglet: string;
  /** Part de la carte suggérée (0 = pas de carte). */
  carte: number;
  /** Niveau géographique de lecture : la résidence, la commune, ou aucun. */
  niveau: 'res' | 'commune' | 'none';
  /** Périmètre par défaut : le secteur de l'utilisateur, ou tout le patrimoine. */
  perimetreDefaut: 'mine' | 'all';
  rapport: string;
  pagePanneau: string;
  pageComplete: string;
  indicateur: { libelle: string; format: FormatId; plusBasMieux: boolean };
}

export const SUJETS: SujetDef[] = [
  { id: 'vacance', famille: 'gestion', libelle: 'Vacance locative', description: 'Logements vides, durée de vacance, loyers non perçus.', icone: 's-vacance', onglet: 'Vacance', carte: 60, niveau: 'res', perimetreDefaut: 'mine',
    rapport: 'Vacance locative v3', pagePanneau: 'Panneau', pageComplete: 'Synthèse',
    indicateur: { libelle: 'Taux de vacance', format: 'pct', plusBasMieux: true } },
  { id: 'impayes', famille: 'gestion', libelle: 'Impayés', description: 'Dette locative, ménages en difficulté, plans d’apurement.', icone: 's-impayes', onglet: 'Impayés', carte: 40, niveau: 'res', perimetreDefaut: 'mine',
    rapport: 'Recouvrement et impayés v2', pagePanneau: 'Panneau', pageComplete: 'Synthèse',
    indicateur: { libelle: "Taux d'impayés", format: 'pct', plusBasMieux: true } },
  { id: 'dpe', famille: 'patrimoine', libelle: 'Patrimoine et DPE', description: 'Étiquettes énergie, logements F et G, priorités de rénovation.', icone: 's-dpe', onglet: 'Patrimoine et DPE', carte: 50, niveau: 'res', perimetreDefaut: 'mine',
    rapport: 'Plan stratégique de patrimoine', pagePanneau: 'Panneau DPE', pageComplete: 'Performance énergétique',
    indicateur: { libelle: 'Part de logements F ou G', format: 'pct0', plusBasMieux: true } },
  { id: 'invest', famille: 'patrimoine', libelle: "Stratégie d'investissement", description: 'Communes à cibler : tension, logements sociaux, foncier.', icone: 's-invest', onglet: 'Investissement', carte: 30, niveau: 'commune', perimetreDefaut: 'all',
    rapport: 'Observatoire des territoires', pagePanneau: 'Panneau', pageComplete: 'Opportunités',
    indicateur: { libelle: "Score d'opportunité", format: 'score', plusBasMieux: false } },
  { id: 'demande', famille: 'gestion', libelle: 'Demande et attributions', description: 'Tension, demandes actives, délais d’attribution.', icone: 's-demande', onglet: 'Demande et attributions', carte: 50, niveau: 'commune', perimetreDefaut: 'all',
    rapport: 'Demande et attributions', pagePanneau: 'Panneau', pageComplete: 'Synthèse',
    indicateur: { libelle: 'Tension (demandes par attribution)', format: 'decimal', plusBasMieux: true } },
  { id: 'budget', famille: 'pilotage', libelle: 'Budget', description: 'Recouvrement, maintenance, autofinancement.', icone: 's-budget', onglet: 'Budget', carte: 0, niveau: 'none', perimetreDefaut: 'all',
    rapport: 'Suivi budgétaire 2026', pagePanneau: 'Panneau', pageComplete: 'Exécution',
    indicateur: { libelle: 'Taux de recouvrement', format: 'pct', plusBasMieux: false } },
];

export const sujet = (id: SujetId) => SUJETS.find((s) => s.id === id) ?? SUJETS[0];

export const famille = (id: FamilleId) => FAMILLES.find((f) => f.id === id)!;
export const sujetsDe = (id: FamilleId) => SUJETS.filter((s) => s.famille === id);
