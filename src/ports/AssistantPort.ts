/**
 * Contrat avec l'agent (serveur MCP + agent Copilot). Trois niveaux de réponse.
 * Règle absolue : l'assistant comprend et rédige, il ne calcule jamais un chiffre affiché.
 * Sa phrase de synthèse cite des valeurs reçues d'un rapport certifié ; ses extractions
 * renvoient une requête visible, exécutée avec les droits de l'utilisateur (OBO), et tracée.
 */
import type { ChiffresCertifies } from './RapportPort';
import type { Contexte, Perimetre, SujetId } from '../domaine/types';

export type NatureQuestion = 'ou' | 'evolution' | 'quantite' | 'liste' | 'autre';

export interface Intention {
  question: string;
  /** 1 : un rapport présente la donnée. 2 : la donnée existe, aucun rapport. 3 : la donnée n'existe pas. */
  niveau: 1 | 2 | 3;
  sujet?: SujetId;
  nature: NatureQuestion;
  lieu?: { commune?: string; perimetre?: Perimetre; libelle: string };
  /** Répartition carte / statistiques déduite de la nature de la question. */
  carte?: number;
  raisonAffichage?: string;
}

export interface Synthese {
  phrase: string;
  /** Les valeurs citées, telles que reçues du rapport (vérifiables). */
  valeursCitees: string[];
  source: string;
}

export interface Extraction {
  langage: 'DAX' | 'SQL';
  modele: string;
  requete: string;
  colonnes: string[];
  lignes: string[][];
  /** Codes résidence présents dans l'extraction, pour les sélectionner sur la carte. */
  residences: string[];
  tronque: boolean;
  plafond: number;
  traceId: string;
  libelle: string;
}

export interface BesoinNonCouvert {
  ref: string;
  question: string;
  perimetre: string;
  doublons: string[];
  total: number;
}

export interface AssistantPort {
  comprendre(question: string, ctx: Contexte): Promise<Intention>;
  /** Niveau 1 : rédige à partir des chiffres fournis, et d'eux seuls. */
  synthese(intention: Intention, chiffres: ChiffresCertifies, perimetre: string): Promise<Synthese>;
  /** Niveau 2 : écrit et exécute une requête en lecture seule, plafonnée, journalisée. */
  extraire(intention: Intention, ctx: Contexte): Promise<Extraction>;
  /** Niveau 3 : transmet le besoin à l'équipe data, regroupe les doublons. */
  signalerBesoin(question: string, perimetre: string): Promise<BesoinNonCouvert>;
  /** Nombre de besoins non couverts remontés (feuille de route). */
  nombreBesoins(): number;
}
