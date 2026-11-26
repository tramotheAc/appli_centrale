/**
 * Rechercher : commune ou résidence dans le référentiel local, puis adresse via le
 * géocodage IGN (Géoplateforme). Navigation au clavier dans les résultats.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { appConfig } from '../config/app.config';
import { norm } from '../domaine/format';
import { useStore } from '../etat/store';
import { Icone } from '../ui/Icone';
import type { MoteurCarte } from './moteur';
import { geocode, type AdresseTrouvee } from './oukilest/referentielsApi';

type Resultat =
  | { type: 'commune'; id: string; libelle: string; detail: string }
  | { type: 'residence'; id: string; libelle: string; detail: string }
  | { type: 'adresse'; id: string; libelle: string; detail: string; a: AdresseTrouvee };

export function Recherche({ moteur }: { moteur: RefObject<MoteurCarte | null> }) {
  const ref = useStore((s) => s.ref);
  const [q, setQ] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const [adresses, setAdresses] = useState<AdresseTrouvee[]>([]);
  const [etat, setEtat] = useState<'' | 'cherche' | 'echec'>('');
  const [actif, setActif] = useState(0);
  const boite = useRef<HTMLDivElement>(null);

  const locaux = useMemo<Resultat[]>(() => {
    const t = norm(q.trim());
    if (t.length < 2) return [];
    const cs = ref.communes.filter((c) => norm(c.nom).includes(t) || c.insee.startsWith(t)).slice(0, 4)
      .map((c) => ({ type: 'commune' as const, id: c.insee, libelle: c.nom, detail: `commune · ${c.insee}` }));
    const rs = ref.residences.filter((r) => norm(r.nom).includes(t) || norm(r.code).includes(t)).slice(0, 5)
      .map((r) => ({ type: 'residence' as const, id: r.code, libelle: r.nom, detail: `${ref.commune.get(r.insee)!.nom} · ${r.code}` }));
    return [...cs, ...rs];
  }, [q, ref]);

  useEffect(() => {
    setAdresses([]);
    if (q.trim().length < 3) { setEtat(''); return; }
    setEtat('cherche');
    const t = setTimeout(() => {
      geocode(q).then((a) => { setAdresses(a); setEtat(''); }).catch(() => setEtat('echec'));
    }, appConfig.services.geocodageDebounceMs);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const f = (e: PointerEvent) => { if (!boite.current?.contains(e.target as Node)) setOuvert(false); };
    document.addEventListener('pointerdown', f);
    return () => document.removeEventListener('pointerdown', f);
  }, []);

  const resultats: Resultat[] = [...locaux, ...adresses.map((a) => ({ type: 'adresse' as const, id: a.id, libelle: a.label, detail: 'adresse', a }))];

  const choisir = (r: Resultat) => {
    const st = useStore.getState();
    if (r.type === 'commune') st.cliquer({ type: 'commune', insee: r.id });
    else if (r.type === 'residence') st.cliquer({ type: 'residence', code: r.id });
    else moteur.current?.positionner(r.a.lon, r.a.lat);
    setQ(r.libelle);
    setOuvert(false);
  };

  const clavier = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { setActif((i) => Math.min(resultats.length - 1, i + 1)); setOuvert(true); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setActif((i) => Math.max(0, i - 1)); e.preventDefault(); }
    else if (e.key === 'Enter' && resultats[actif]) { choisir(resultats[actif]); e.preventDefault(); }
    else if (e.key === 'Escape') { setOuvert(false); e.stopPropagation(); }
  };

  return (
    <div className="recherche-carte" ref={boite}>
      <Icone nom="loupe" taille={14} />
      <label className="sr" htmlFor="recherche-carte">Rechercher une commune, une résidence ou une adresse</label>
      <input id="recherche-carte" value={q} placeholder="Commune, résidence, adresse" autoComplete="off"
        role="combobox" aria-expanded={ouvert && q.length > 1} aria-controls="resultats-carte" aria-activedescendant={ouvert && resultats[actif] ? `res-${actif}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOuvert(true); setActif(0); }} onFocus={() => setOuvert(true)} onKeyDown={clavier} />
      {ouvert && q.trim().length > 1 && (
        <div className="resultats" id="resultats-carte" role="listbox">
          {resultats.map((r, i) => (
            <button key={r.type + r.id} id={`res-${i}`} type="button" role="option" aria-selected={i === actif} className={i === actif ? 'actif' : ''}
              onMouseEnter={() => setActif(i)} onClick={() => choisir(r)}>
              <span>{r.libelle}</span><small>{r.detail}</small>
            </button>
          ))}
          {etat === 'cherche' && <div className="note-resultats">Recherche d’adresses (géocodage IGN)…</div>}
          {etat === 'echec' && <div className="note-resultats">Géocodage IGN injoignable : seules la commune et la résidence sont cherchées.</div>}
          {!resultats.length && !etat && <div className="note-resultats">Aucun résultat.</div>}
        </div>
      )}
    </div>
  );
}
