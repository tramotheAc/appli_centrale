import type { FormatId } from '../domaine/format';
import type { SujetId } from '../domaine/types';

/**
 * Les sujets. Chacun porte sa répartition carte / statistiques suggérée, le rapport Power BI
 * qui l'incarne et la page « panneau » à afficher dans le volet étroit.
 */
export interface SujetDef {
  id: SujetId;
  libelle: string;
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
  { id: 'vacance', libelle: 'Vacance locative', onglet: 'Vacance', carte: 60, niveau: 'res', perimetreDefaut: 'mine',
    rapport: 'Vacance locative v3', pagePanneau: 'Panneau', pageComplete: 'Synthèse',
    indicateur: { libelle: 'Taux de vacance', format: 'pct', plusBasMieux: true } },
  { id: 'impayes', libelle: 'Impayés', onglet: 'Impayés', carte: 40, niveau: 'res', perimetreDefaut: 'mine',
    rapport: 'Recouvrement et impayés v2', pagePanneau: 'Panneau', pageComplete: 'Synthèse',
    indicateur: { libelle: "Taux d'impayés", format: 'pct', plusBasMieux: true } },
  { id: 'dpe', libelle: 'Patrimoine et DPE', onglet: 'Patrimoine et DPE', carte: 50, niveau: 'res', perimetreDefaut: 'mine',
    rapport: 'Plan stratégique de patrimoine', pagePanneau: 'Panneau DPE', pageComplete: 'Performance énergétique',
    indicateur: { libelle: 'Part de logements F ou G', format: 'pct0', plusBasMieux: true } },
  { id: 'invest', libelle: "Stratégie d'investissement", onglet: 'Investissement', carte: 30, niveau: 'commune', perimetreDefaut: 'all',
    rapport: 'Observatoire des territoires', pagePanneau: 'Panneau', pageComplete: 'Opportunités',
    indicateur: { libelle: "Score d'opportunité", format: 'score', plusBasMieux: false } },
  { id: 'demande', libelle: 'Demande et attributions', onglet: 'Demande et attributions', carte: 50, niveau: 'commune', perimetreDefaut: 'all',
    rapport: 'Demande et attributions', pagePanneau: 'Panneau', pageComplete: 'Synthèse',
    indicateur: { libelle: 'Tension (demandes par attribution)', format: 'decimal', plusBasMieux: true } },
  { id: 'budget', libelle: 'Budget', onglet: 'Budget', carte: 0, niveau: 'none', perimetreDefaut: 'all',
    rapport: 'Suivi budgétaire 2026', pagePanneau: 'Panneau', pageComplete: 'Exécution',
    indicateur: { libelle: 'Taux de recouvrement', format: 'pct', plusBasMieux: false } },
];

export const sujet = (id: SujetId) => SUJETS.find((s) => s.id === id) ?? SUJETS[0];
