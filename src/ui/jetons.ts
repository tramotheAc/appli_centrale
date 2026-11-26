/**
 * Lecture des jetons de la charte au moment du rendu. MapLibre et les graphiques SVG ne
 * comprennent pas var(--…) : on leur passe la valeur calculée, et on relit après un
 * changement de thème clair / sombre.
 */
export function jeton(nom: string): string {
  if (typeof document === 'undefined') return '#888';
  return getComputedStyle(document.documentElement).getPropertyValue(nom).trim() || '#888';
}

/** Rampe séquentielle de la charte (cinq marches, du clair au foncé) : elle gradue une intensité. */
export const rampe = () => [1, 2, 3, 4, 5].map((i) => jeton(`--rampe-${i}`));

/** Couleurs de séries catégorielles de la charte (dix teintes) : une par agence. */
export const serie = (i: number) => jeton(`--serie-${(i % 10) + 1}`);
