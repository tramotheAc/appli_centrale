/**
 * Contrat avec Bento, qui devient le catalogue des outils : chaque application déclare
 * ses sujets, ses paramètres d'ouverture et son public.
 */
import type { Contexte, SujetId } from '../domaine/types';

export type TypeOutil = 'consultation' | 'saisie' | 'robot' | 'agent';

export interface Outil {
  id: string;
  nom: string;
  type: TypeOutil;
  description: string;
  sujets: SujetId[];
  url: string;
  /** Correspondance paramètre d'URL de l'outil → clé du contexte. */
  parametres: Partial<Record<'insee' | 'residence' | 'agence' | 'secteur' | 'collaborateur' | 'selection', string>>;
  /** Groupes Entra ID autorisés. */
  public: string[];
}

export interface CataloguePort {
  outils(sujet: SujetId): Promise<Outil[]>;
  lienOuverture(outil: Outil, ctx: Contexte): string;
}
