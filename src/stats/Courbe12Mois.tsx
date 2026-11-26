/** Courbe sur 12 mois, en SVG, couleurs lues dans la charte. Infobulle au survol et au clavier. */
import { useEffect, useRef, useState } from 'react';
import { formater, MOIS, type FormatId } from '../domaine/format';
import type { Serie } from '../ports/RapportPort';
import { jeton } from '../ui/jetons';
import { useThemeEffectif } from '../ui/BoutonTheme';

function graduations(lo: number, hi: number, n: number) {
  const pas0 = (hi - lo || 1) / n, mag = 10 ** Math.floor(Math.log10(pas0)), f = pas0 / mag;
  const pas = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag, out: number[] = [];
  for (let v = Math.floor(lo / pas) * pas; v <= hi + pas * 0.5; v += pas) out.push(+v.toFixed(10));
  return out;
}

export function Courbe12Mois({ titre, series, format, plafond }: { titre: string; series: Serie[]; format: FormatId; plafond?: number }) {
  const boite = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [i, setI] = useState<number | null>(null);
  useThemeEffectif();
  useEffect(() => {
    if (!boite.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(boite.current);
    return () => ro.disconnect();
  }, []);
  const H = 168, m = { l: 52, r: 10, t: 10, b: 22 };
  const toutes = series.flatMap((s) => s.valeurs);
  let lo = Math.min(...toutes), hi = Math.max(...toutes);
  const pad = (hi - lo) * 0.2 || Math.abs(hi) * 0.1 || 1;
  lo = Math.max(0, lo - pad);
  hi = plafond ? Math.min(plafond, hi + pad) : hi + pad;
  const g = graduations(lo, hi, 3);
  lo = g[0]; hi = g[g.length - 1];
  const X = (k: number) => m.l + (k * (w - m.l - m.r)) / 11;
  const Y = (v: number) => m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo || 1));
  const couleur = (s: Serie) => (s.reference ? jeton('--encre-tres-doux') : jeton('--serie-1'));
  const fmtAxe = (v: number) => formater(v, format === 'pct' ? 'pct0' : format);

  return (
    <div className="courbe" ref={boite}>
      {series.length > 1 && (
        <div className="legende">
          {series.map((s) => (
            <span key={s.nom}><svg width="18" height="6" aria-hidden="true"><line x1="1" x2="17" y1="3" y2="3" stroke={couleur(s)} strokeWidth="2" strokeDasharray={s.reference ? '4 3' : undefined} strokeLinecap="round" /></svg>{s.nom}</span>
          ))}
        </div>
      )}
      {w > 80 && (
        <svg width={w} height={H} role="img" aria-label={titre} tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'ArrowLeft') setI((x) => Math.max(0, (x ?? 12) - 1)); if (e.key === 'ArrowRight') setI((x) => Math.min(11, (x ?? -1) + 1)); }}
          onBlur={() => setI(null)}
          onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(11, Math.round(((e.clientX - b.left - m.l) / (w - m.l - m.r)) * 11)))); }}
          onPointerLeave={() => setI(null)}>
          {g.map((t) => (
            <g key={t}>
              <line className="grille" x1={m.l} x2={w - m.r} y1={Y(t)} y2={Y(t)} />
              <text className="axe" x={m.l - 7} y={Y(t) + 4} textAnchor="end">{fmtAxe(t)}</text>
            </g>
          ))}
          {MOIS.map((mo, k) => (k % 2 === 1 || w > 520) && <text key={mo} className="axe" x={X(k)} y={H - 5} textAnchor="middle">{mo}</text>)}
          {[...series].reverse().map((s) => (
            <path key={s.nom} d={s.valeurs.map((v, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join('')} fill="none" stroke={couleur(s)} strokeWidth={s.reference ? 1.6 : 2.4}
              strokeDasharray={s.reference ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" className="trace" />
          ))}
          <circle cx={X(11)} cy={Y(series[0].valeurs[11])} r="4.5" fill={couleur(series[0])} stroke={jeton('--surface')} strokeWidth="2" />
          {i != null && (
            <g>
              <line className="repere" x1={X(i)} x2={X(i)} y1={m.t} y2={H - m.b} />
              {series.map((s) => <circle key={s.nom} cx={X(i)} cy={Y(s.valeurs[i])} r="4" fill={couleur(s)} stroke={jeton('--surface')} strokeWidth="2" />)}
            </g>
          )}
        </svg>
      )}
      {i != null && w > 80 && (
        <div className="bulle-courbe" style={{ left: Math.min(Math.max(X(i) - 70, 0), w - 150) }} role="status">
          <b>{MOIS[i]} {i === 0 ? 2025 : 2026}</b>
          {series.map((s) => <div key={s.nom} className="ligne-bulle"><span>{s.nom}</span><b>{formater(s.valeurs[i], format)}</b></div>)}
        </div>
      )}
    </div>
  );
}
