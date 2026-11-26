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

const CLE_VUE = 'bento-consultation-derniere-vue';

/** Dernière vue consultée (son lien), pour « Reprendre » sur la page d'accueil. */
export function lireDerniereVue(): string | null {
  try {
    return localStorage.getItem(CLE_VUE);
  } catch {
    return null;
  }
}

export function ecrireDerniereVue(hash: string) {
  try {
    localStorage.setItem(CLE_VUE, hash);
  } catch {
    /* stockage indisponible : pas de « Reprendre » */
  }
}
