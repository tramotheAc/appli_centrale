/**
 * Curseur vertical de répartition carte / statistiques : de 0 à 100 %, aimanté aux extrêmes,
 * réglable au clavier (flèches, Maj pour un grand pas, Début / Fin).
 */
import { useRef, useState } from 'react';
import { useStore } from '../etat/store';
import { Icone } from './Icone';

export function Curseur({ zone }: { zone: React.RefObject<HTMLDivElement | null> }) {
  const carte = useStore((s) => s.ctx.carte);
  const setCarte = useStore((s) => s.setCarte);
  const [glisse, setGlisse] = useState(false);
  const dernier = useRef(carte);

  const depuisPointeur = (x: number) => {
    const r = zone.current!.getBoundingClientRect();
    let v = ((x - r.left - 6) / (r.width - 12)) * 100;
    if (v < 6) v = 0;
    if (v > 94) v = 100;
    dernier.current = Math.round(v);
    setCarte(v);
  };

  return (
    <div className={`curseur${glisse ? ' glisse' : ''}`} role="separator" aria-orientation="vertical" aria-label="Répartition carte et statistiques"
      tabIndex={0} aria-valuemin={0} aria-valuemax={100} aria-valuenow={carte} aria-valuetext={`Carte ${carte} %, statistiques ${100 - carte} %`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setGlisse(true); }}
      onPointerMove={(e) => { if (glisse) depuisPointeur(e.clientX); }}
      onPointerUp={() => { if (glisse) { setGlisse(false); setCarte(dernier.current, { memoriser: true }); } }}
      onPointerCancel={() => setGlisse(false)}
      onDoubleClick={() => useStore.getState().revenirSuggestion()}
      onKeyDown={(e) => {
        const pas = e.shiftKey ? 20 : 5;
        const v = e.key === 'ArrowLeft' ? carte - pas : e.key === 'ArrowRight' ? carte + pas : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : null;
        if (v != null) { setCarte(v, { memoriser: true, animer: true }); e.preventDefault(); }
      }}>
      <div className="poignee"><Icone nom="poignee" taille={14} /></div>
      <div className="bulle-curseur">Carte {carte}&nbsp;% · Stat {100 - carte}&nbsp;%</div>
    </div>
  );
}
