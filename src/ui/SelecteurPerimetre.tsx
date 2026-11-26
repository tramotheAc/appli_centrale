/** « sur [périmètre ▾] » : Mon secteur, Mon agence, Tout le patrimoine, ou un autre périmètre. */
import { useEffect, useRef, useState } from 'react';
import { libellePerimetre, perimetreDe, resumePerimetre, typePerimetre } from '../domaine/perimetre';
import { norm } from '../domaine/format';
import { useStore } from '../etat/store';
import { Icone } from './Icone';
import { usePopIn } from './mouvement';

export function SelecteurPerimetre() {
  const ref = useStore((s) => s.ref);
  const moi = useStore((s) => s.moi);
  const ctx = useStore((s) => s.ctx);
  const [ouvert, setOuvert] = useState(false);
  const pop = useRef<HTMLDivElement>(null);
  const jetonRef = useRef<HTMLButtonElement>(null);
  const t = typePerimetre(ctx, moi);
  const autre = t === 'custom' || t === 'commune';
  const st = useStore.getState;

  useEffect(() => {
    if (!ouvert) return;
    const f = (e: PointerEvent) => { if (!pop.current?.contains(e.target as Node) && !jetonRef.current?.contains(e.target as Node)) setOuvert(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOuvert(false); jetonRef.current?.focus(); } };
    document.addEventListener('pointerdown', f);
    document.addEventListener('keydown', k);
    pop.current?.querySelector<HTMLElement>('[aria-pressed="true"], button')?.focus();
    return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', k); };
  }, [ouvert]);

  const choix = (type: 'mine' | 'agenceMine' | 'all', titre: string, sous: string) => (
    <button type="button" className="option-perimetre" aria-pressed={t === type} onClick={() => { st().choisirPerimetre(type); setOuvert(false); }}>
      <span className="titre-option">{titre}</span><span className="sous-option">{sous}</span>
    </button>
  );
  const sel = (k: 'dept' | 'agence' | 'secteur', libelle: string, options: [string, string][]) => (
    <select aria-label={libelle} value={autre ? (ctx.perimetre[k] ?? '') : ''} onChange={(e) => { st().setPerimetre(e.target.value ? { [k]: e.target.value } : {}); setOuvert(false); }}>
      <option value="">{libelle}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <>
      <button type="button" id="jeton-perimetre" ref={jetonRef} className="jeton-perimetre" aria-haspopup="dialog" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
        {libellePerimetre(ref, ctx)}<Icone nom="fleche" taille={12} />
      </button>
      {ouvert && <Popover pop={pop} ancre={jetonRef.current}>
        <h4>Changer de périmètre, le sujet est conservé</h4>
        <div className="choix-perimetre">
          {choix('mine', 'Mon secteur', `${ref.secteur.get(moi.secteur)?.nom}, ${resumePerimetre(ref, perimetreDe('mine', moi))}`)}
          {choix('agenceMine', 'Mon agence', `${ref.agence.get(moi.agence)?.nom}, ${resumePerimetre(ref, perimetreDe('agenceMine', moi))}`)}
          {choix('all', 'Tout le patrimoine', resumePerimetre(ref, {}))}
          <div className="option-perimetre autre" aria-pressed={autre}>
            <span className="titre-option">Autre périmètre{autre ? ` : ${libellePerimetre(ref, ctx)}` : ''}</span>
            <div className="ligne-autre">
              {sel('dept', 'Département', Object.entries(ref.departements))}
              {sel('agence', 'Agence', ref.agences.map((a) => [a.code, a.nom]))}
              {sel('secteur', 'Secteur', ref.secteurs.map((s) => [s.id, s.nom]))}
              <select aria-label="Collaborateur" value="" onChange={(e) => { if (e.target.value) { st().setPerimetre({ collab: e.target.value }); setOuvert(false); } }}>
                <option value="">Collaborateur</option>
                {[...ref.secteurs].sort((a, b) => a.responsable.localeCompare(b.responsable, 'fr')).map((s) => <option key={s.id} value={s.responsable}>{s.responsable}</option>)}
              </select>
              <input list="liste-communes" placeholder="Une commune" aria-label="Commune" defaultValue={t === 'commune' ? ref.commune.get(ctx.commune!)?.nom : ''}
                onChange={(e) => { const c = ref.communes.find((x) => norm(x.nom) === norm(e.target.value)); if (c) { st().perimetreCommune(c.insee); setOuvert(false); } }} />
              <datalist id="liste-communes">{ref.communes.map((c) => <option key={c.insee} value={c.nom} />)}</datalist>
            </div>
          </div>
        </div>
      </Popover>}
    </>
  );
}

function Popover({ pop, ancre, children }: { pop: React.RefObject<HTMLDivElement | null>; ancre: HTMLElement | null; children: React.ReactNode }) {
  usePopIn(pop, 'up');
  const r = ancre?.getBoundingClientRect();
  const left = r ? Math.max(10, Math.min(r.left - 10, window.innerWidth - Math.min(620, window.innerWidth * 0.94) - 10)) : 10;
  return <div ref={pop} className="popover-perimetre" role="dialog" aria-label="Choisir le périmètre" style={{ left, top: r ? r.bottom + 8 : 60 }}>{children}</div>;
}
