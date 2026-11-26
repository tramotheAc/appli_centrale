/** Palette de commandes (Ctrl+K) : sujets, périmètres, communes, résidences, ou poser la question. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { poser } from '../assistant/orchestrateur';
import { SUJETS } from '../config/sujets.config';
import { norm } from '../domaine/format';
import { useStore } from '../etat/store';
import { Icone } from './Icone';

interface Commande { id: string; groupe: string; libelle: string; detail?: string; faire: () => void }

export function Palette() {
  const ouvert = useStore((s) => s.palette);
  const ref = useStore((s) => s.ref);
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const champ = useRef<HTMLInputElement>(null);
  const st = useStore.getState;

  useEffect(() => { if (ouvert) { setQ(''); setI(0); setTimeout(() => champ.current?.focus(), 0); } }, [ouvert]);

  const toutes = useMemo<Commande[]>(() => [
    { id: 'accueil', groupe: 'Accueil', libelle: 'Tous les univers', faire: () => st().allerAccueil() },
    ...SUJETS.map((s) => ({ id: 's' + s.id, groupe: 'Univers', libelle: s.libelle, detail: s.description, faire: () => st().ouvrirUnivers(s.id) })),
    { id: 'p-mine', groupe: 'Périmètre', libelle: 'Mon secteur', faire: () => st().choisirPerimetre('mine') },
    { id: 'p-ag', groupe: 'Périmètre', libelle: 'Mon agence', faire: () => st().choisirPerimetre('agenceMine') },
    { id: 'p-all', groupe: 'Périmètre', libelle: 'Tout le patrimoine', faire: () => st().choisirPerimetre('all') },
    ...ref.agences.map((a) => ({ id: 'a' + a.code, groupe: 'Agence', libelle: a.nom, faire: () => st().setPerimetre({ agence: a.code }) })),
    ...ref.secteurs.map((s) => ({ id: 'se' + s.id, groupe: 'Secteur', libelle: s.nom, detail: s.responsable, faire: () => st().setPerimetre({ secteur: s.id }) })),
    ...ref.communes.map((c) => ({ id: 'c' + c.insee, groupe: 'Commune', libelle: c.nom, detail: c.insee, faire: () => st().cliquer({ type: 'commune', insee: c.insee }) })),
    ...ref.residences.map((r) => ({ id: 'r' + r.code, groupe: 'Résidence', libelle: r.nom, detail: `${ref.commune.get(r.insee)!.nom} · ${r.code}`, faire: () => st().cliquer({ type: 'residence', code: r.code }) })),
  ], [ref, st]);

  const t = norm(q.trim());
  const res = (t ? toutes.filter((c) => norm(`${c.libelle} ${c.detail ?? ''} ${c.groupe}`).includes(t)) : toutes.slice(0, 9)).slice(0, 12);
  const liste: Commande[] = t.length > 3 ? [...res, { id: 'ask', groupe: 'Assistant', libelle: `Demander : « ${q.trim()} »`, faire: () => { window.dispatchEvent(new CustomEvent('bento:question', { detail: q.trim() })); void poser(q.trim()); } }] : res;

  if (!ouvert) return null;
  const executer = (c: Commande) => {
    if (st().page === 'accueil' && c.id !== 'accueil') useStore.setState({ page: 'consultation' });
    c.faire();
    st().ouvrirPalette(false);
  };
  return (
    <div className="fond-palette" onClick={() => st().ouvrirPalette(false)}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Palette de commandes" onClick={(e) => e.stopPropagation()}>
        <div className="champ-palette">
          <Icone nom="loupe" taille={16} />
          <input ref={champ} value={q} placeholder="Sujet, périmètre, commune, résidence ou question…" aria-label="Rechercher une commande"
            role="combobox" aria-expanded="true" aria-controls="liste-palette" aria-activedescendant={liste[i] ? `cmd-${i}` : undefined}
            onChange={(e) => { setQ(e.target.value); setI(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { setI(Math.min(liste.length - 1, i + 1)); e.preventDefault(); }
              if (e.key === 'ArrowUp') { setI(Math.max(0, i - 1)); e.preventDefault(); }
              if (e.key === 'Enter' && liste[i]) executer(liste[i]);
              if (e.key === 'Escape') st().ouvrirPalette(false);
            }} />
        </div>
        <div className="liste-palette" id="liste-palette" role="listbox">
          {liste.map((c, k) => (
            <button key={c.id} id={`cmd-${k}`} type="button" role="option" aria-selected={k === i} className={k === i ? 'actif' : ''} onMouseEnter={() => setI(k)} onClick={() => executer(c)}>
              <span className={`groupe-cmd${c.groupe === 'Assistant' ? ' ia' : ''}`}>{c.groupe}</span>
              <span className="libelle-cmd">{c.libelle}</span>
              {c.detail && <small>{c.detail}</small>}
            </button>
          ))}
          {!liste.length && <div className="note-resultats">Aucune commande.</div>}
        </div>
        <div className="pied-palette"><span><kbd>↑</kbd><kbd>↓</kbd> naviguer</span><span><kbd>Entrée</kbd> choisir</span><span><kbd>Échap</kbd> fermer</span></div>
      </div>
    </div>
  );
}
