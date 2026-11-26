/**
 * Modèle commun à la carte, aux statistiques, à l'assistant et au catalogue.
 * Le référentiel de clés (code INSEE, code résidence, agence, secteur, collaborateur) est
 * ce qui permet de synchroniser la carte et les rapports Power BI : sans lui, rien ne se parle.
 */
export type SujetId = 'vacance' | 'impayes' | 'dpe' | 'invest' | 'demande' | 'budget';

/** Les clés partagées par tous les modèles Power BI et par la couche cartographique. */
export interface Cles {
  insee?: string;
  residence?: string;
  agence?: string;
  secteur?: string;
  collaborateur?: string;
}

export interface Agence {
  code: string;
  nom: string;
  ville: string;
  rang: number;
}

export interface Secteur {
  id: string;
  nom: string;
  agence: string;
  responsable: string;
}

export interface Commune {
  insee: string;
  nom: string;
  dep: string;
  lat: number;
  lon: number;
  agences: string[];
  /** Indicateurs territoriaux (modèle « Observatoire des territoires »). */
  tension: number;
  sru: number;
  foncier: number;
  demandes: number;
  attributions: number;
  delai: number;
  score: number;
}

export interface Residence {
  code: string;
  nom: string;
  insee: string;
  agence: string;
  secteur: string;
  lat: number;
  lon: number;
  adresse: string;
  logements: number;
  annee: number;
  /** Classe DPE, 0 = A … 6 = G. */
  dpe: number;
  vacants: number;
  dureeVac: number;
  tauxImp: number;
  dette: number;
  menagesDette: number;
  conso: number;
}

export interface Chantier {
  id: string;
  residence: string;
  lat: number;
  lon: number;
  nature: string;
  fin: string;
  budget: number;
}

export interface Operation {
  id: string;
  insee: string;
  lat: number;
  lon: number;
  nom: string;
  logements: number;
  stade: string;
  type: string;
}

export interface Referentiel {
  agences: Agence[];
  secteurs: Secteur[];
  communes: Commune[];
  residences: Residence[];
  chantiers: Chantier[];
  operations: Operation[];
  departements: Record<string, string>;
  agence: Map<string, Agence>;
  secteur: Map<string, Secteur>;
  commune: Map<string, Commune>;
  residence: Map<string, Residence>;
  residencesDe: Map<string, Residence[]>;
}

/** Utilisateur connecté et son périmètre par défaut (en cible : groupes Entra ID). */
export interface Utilisateur {
  nom: string;
  initiales: string;
  fonction: string;
  agence: string;
  secteur: string;
}

/** Filtres de périmètre. Vide = tout le patrimoine. */
export interface Perimetre {
  dept?: string;
  agence?: string;
  secteur?: string;
  collab?: string;
}

export type OutilCarte = 'interroger' | 'selectionner' | 'mesurer';

export type CoucheId = 'indicateur' | 'residences' | 'agences' | 'chantiers' | 'operations' | 'cadastre' | 'qpv';

/** Le contexte : unique, partagé, entièrement porté par l'URL. C'est le cœur de l'application. */
export interface Contexte {
  sujet: SujetId;
  perimetre: Perimetre;
  /** Commune cliquée ou choisie comme périmètre. */
  commune?: string;
  /** Résidence cliquée. */
  residence?: string;
  /** Sélection cartographique (rectangle ou extraction de l'assistant). */
  selection?: string[];
  /** Part de la carte, de 0 à 100. */
  carte: number;
  fond: string;
  couches: CoucheId[];
}

/** Ce qu'on désigne en cliquant une barre, une ligne ou un objet de la carte. */
export type Cible =
  | { type: 'commune'; insee: string }
  | { type: 'residence'; code: string }
  | { type: 'agence'; code: string }
  | { type: 'poste'; id: string };

export const cibleId = (c: Cible) => (c.type === 'commune' ? c.insee : c.type === 'residence' ? c.code : c.type === 'agence' ? c.code : c.id);
