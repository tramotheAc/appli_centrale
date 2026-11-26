/**
 * Bouton clair / sombre de la charte (bouton-theme.js porté en React, même comportement :
 * rien n'est mémorisé, la page suit le système tant que personne n'a cliqué).
 */
import { useEffect, useState } from 'react';

const prefere = () => window.matchMedia('(prefers-color-scheme: dark)');
export const themeEffectif = (): 'light' | 'dark' =>
  (document.documentElement.getAttribute('data-theme') as 'light' | 'dark' | null) ?? (prefere().matches ? 'dark' : 'light');

/** Renvoie le thème effectif et se met à jour quand il change (clic ou réglage du système). */
export function useThemeEffectif() {
  const [t, setT] = useState(themeEffectif);
  useEffect(() => {
    const maj = () => setT(themeEffectif());
    const mo = new MutationObserver(maj);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = prefere();
    mq.addEventListener('change', maj);
    return () => { mo.disconnect(); mq.removeEventListener('change', maj); };
  }, []);
  return t;
}

export function BoutonTheme() {
  const t = useThemeEffectif();
  const sombre = t === 'dark';
  return (
    <button type="button" id="bascule-theme" className="bascule-theme" data-effectif={t}
      aria-label={sombre ? 'Passer au thème clair' : 'Passer au thème sombre'}
      title={sombre ? 'Passer au thème clair' : 'Passer au thème sombre'}
      onClick={() => document.documentElement.setAttribute('data-theme', sombre ? 'light' : 'dark')}>
      <svg className="i-soleil" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9 19 19M19 5l-2.1 2.1M7.1 16.9 5 19" />
      </svg>
      <svg className="i-lune" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5Z" />
      </svg>
    </button>
  );
}
