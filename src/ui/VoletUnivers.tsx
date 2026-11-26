/**
 * Volet « Univers » : changer de sujet sans quitter la consultation. Il reprend le rail de la
 * charte (bandeau officiel, facettes). Le périmètre et la sélection sont conservés.
 */
import { useEffect, useRef } from 'react';
import { FAMILLES, sujetsDe } from '../config/sujets.config';
import { useStore } from '../etat/store';
import { Icone } from './Icone';

export function VoletUnivers() {
  const ouvert = useStore((s) => s.volet);
  const courant = useStore((s) => s.ctx.sujet);
  const st = useStore.getState;
  const volet = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    volet.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { st().ouvrirVolet(false); document.getElementById('bouton-univers')?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = [...(volet.current?.querySelectorAll<HTMLElement>('.entree-univers') ?? [])];
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ouvert, st]);

  return (
    <>
      <div className={`voile voile-univers${ouvert ? ' visible' : ''}`} onClick={() => st().ouvrirVolet(false)} aria-hidden="true" />
      <nav ref={volet} className={`volet-univers rail${ouvert ? ' ouvert' : ''}`} aria-label="Changer d’univers" aria-hidden={!ouvert} inert={!ouvert}>
        <div className="marque volet-marque">
          <span className="pastille">B</span>
          <div className="marque-texte"><h1>Univers</h1><p>Le périmètre et la sélection sont conservés.</p></div>
          <button type="button" className="fermer-volet" aria-label="Fermer" onClick={() => st().ouvrirVolet(false)}><Icone nom="croix" taille={16} /></button>
        </div>
        <div className="liste-univers">
          <button type="button" className="entree-univers" onClick={() => st().allerAccueil()}>
            <Icone nom="maison" taille={18} /><span><b>Accueil</b><small>Tous les univers</small></span>
          </button>
          {FAMILLES.map((f) => (
            <div key={f.id} className="groupe-univers">
              <div className="titre-groupe"><Icone nom={f.icone} taille={14} />{f.libelle}</div>
              {sujetsDe(f.id).map((s) => (
                <button key={s.id} type="button" className="entree-univers" aria-current={s.id === courant} onClick={() => st().ouvrirUnivers(s.id)}>
                  <Icone nom={s.icone} taille={18} /><span><b>{s.libelle}</b><small>{s.description}</small></span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="rail-pied"><b>Bento</b> · consulter les données<br /><kbd>Ctrl</kbd> <kbd>K</kbd> pour tout chercher</div>
      </nav>
    </>
  );
}
