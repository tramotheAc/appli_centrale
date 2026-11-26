/**
 * Répartition carte / statistiques choisie par l'utilisateur, mémorisée par sujet.
 * Stockage local du navigateur : une commodité, jamais une donnée à fiabiliser.
 */
import type { SujetId } from '../domaine/types';

const CLE = 'bento-consultation-repartition';

export function lirePreferences(): Partial<Record<SujetId, number>> {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '{}');
  } catch {
    return {};
  }
}

export function ecrirePreferences(p: Partial<Record<SujetId, number>>) {
  try {
    localStorage.setItem(CLE, JSON.stringify(p));
  } catch {
    /* navigation privée ou stockage bloqué : la préférence vaut pour la session */
  }
}
