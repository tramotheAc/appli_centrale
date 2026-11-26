/**
 * Contrat avec les rapports Power BI intégrés (Power BI Embedded, API JavaScript powerbi-client).
 * Tout chiffre affiché par l'application passe par ce contrat : il vient d'un rapport certifié.
 */
import type { FormatId } from '../domaine/format';
import type { Cible, Cles, Contexte, SujetId } from '../domaine/types';

export interface Kpi {
  libelle: string;
  valeur: number;
  format: FormatId;
  note?: string;
  /** Évolution sur un an (premier indicateur seulement). */
  evolution?: { valeur: number; unite: string; favorable: boolean };
}

export interface Serie {
  nom: string;
  valeurs: number[];
  reference?: boolean;
}

/** Cellule déjà mise en forme par le rapport, ou étiquette DPE. */
export type Cellule = string | { dpe: number };

export interface ChiffresCertifies {
  rapport: string;
  page: string;
  certifie: true;
  /** Horodatage du jeu de données (actualisation du modèle sémantique). */
  actualisation: string;
  /** Filtres reçus de la carte, en clair. */
  filtres: string[];
  kpis: Kpi[];
  courbe: { titre: string; format: FormatId; plafond?: number; series: Serie[] };
  classement: { titre: string; sousTitre?: string; format: FormatId; lignes: { cible: Cible; libelle: string; valeur: number; selectionne: boolean }[] };
  tableau: { titre: string; colonnes: { libelle: string; num?: boolean }[]; lignes: { cible: Cible; cellules: Cellule[]; selectionne: boolean }[] };
  /** Rien à montrer sur ce périmètre (ex. pas de patrimoine). */
  vide?: { titre: string; message: string; proposition?: SujetId };
}

/** Valeurs de l'indicateur du sujet, pour les aplats communaux et les points résidences. */
export interface IndicateurCarte {
  libelle: string;
  format: FormatId;
  communes: Map<string, number>;
  residences: Map<string, number>;
  libelleResidence: string;
  formatResidence: FormatId;
}

export interface RapportPort {
  /** Monte le rapport dans un élément (mode réel). Jeton via le BFF : GET /api/pbi/jeton?rapport=… (OBO). */
  monter?(el: HTMLElement, opts: { sujet: SujetId; compact: boolean }): Promise<void>;
  /** Applique le contexte en filtres de base sur les colonnes du référentiel de clés. */
  appliquerContexte?(ctx: Contexte): Promise<void>;
  /** Change de page sans rechargement (page « panneau » quand le volet est étroit). */
  changerPage?(page: string): Promise<void>;
  /** Sélections faites dans le rapport, renvoyées vers la carte (événement dataSelected). */
  surSelection?(cb: (cles: Cles[]) => void): () => void;
  /** Chiffres certifiés pour le contexte : indicateurs, courbe, classement, tableau. */
  chiffres(ctx: Contexte): Promise<ChiffresCertifies>;
  /** Indicateur du sujet par commune et par résidence, pour la carte. */
  indicateurCarte(sujet: SujetId, ctx: Contexte, autresCommunes?: { insee: string; population?: number }[]): Promise<IndicateurCarte>;
}
