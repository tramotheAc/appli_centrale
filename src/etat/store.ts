/**
 * Le store : un seul contexte (sujet + périmètre + sélection + affichage), partagé par la
 * carte, les statistiques, l'assistant et le tiroir d'outils. Aucun composant ne parle
 * directement à un autre : chacun lit le contexte et envoie des actions.
 */
import { create } from 'zustand';
import { sujet as sujetDef } from '../config/sujets.config';
import { filtreActif, perimetreDe } from '../domaine/perimetre';
import { clamp } from '../domaine/format';
import type { Cible, CoucheId, Contexte, OutilCarte, Perimetre, Referentiel, SujetId, Utilisateur } from '../domaine/types';
import type { BesoinNonCouvert, Extraction, Intention, Synthese } from '../ports/AssistantPort';
import { lirePreferences, ecrirePreferences } from './preferences';
import { COUCHES_DEFAUT } from './url';

export type Notice =
  | { type: 'accueil' }
  | { type: 'reflexion'; texte: string }
  | { type: 'certifie'; intention: Intention; synthese: Synthese; sansLieu: boolean }
  | { type: 'extraction'; extraction: Extraction; perimetre: string }
  | { type: 'manque'; question: string; perimetre: string; besoin?: BesoinNonCouvert }
  | { type: 'info'; texte: string };

export type Page = 'accueil' | 'consultation';

interface Etat {
  /** Page d'accueil (univers par famille) ou écran de consultation. */
  page: Page;
  /** Volet latéral de changement d'univers. */
  volet: boolean;
  ref: Referentiel;
  moi: Utilisateur;
  ctx: Contexte;
  /** La prochaine répartition est animée (changement de sujet, bouton d'affichage). */
  animer: boolean;
  prefs: Partial<Record<SujetId, number>>;
  outil: OutilCarte;
  survol?: Cible;
  notice: Notice | null;
  noticeRepliee: boolean;
  tiroir: boolean;
  palette: boolean;
  toast?: { texte: string; code?: string; n: number };

  initialiser(ref: Referentiel, moi: Utilisateur, depuisUrl: Partial<Contexte> | null): void;
  /** Ouvre un univers depuis l'accueil ou le volet, avec son périmètre par défaut. */
  ouvrirUnivers(id: SujetId): void;
  allerAccueil(): void;
  ouvrirVolet(v: boolean): void;
  setSujet(id: SujetId, carte?: number): void;
  choisirPerimetre(type: 'mine' | 'agenceMine' | 'all'): void;
  setPerimetre(p: Perimetre): void;
  perimetreCommune(insee: string): void;
  cliquer(c: Cible): void;
  setSelection(codes: string[]): void;
  effacer(quoi: 'selection' | 'commune' | 'residence'): void;
  setCarte(r: number, opts?: { memoriser?: boolean; animer?: boolean }): void;
  revenirSuggestion(): void;
  setFond(id: string): void;
  basculerCouche(id: CoucheId): void;
  setOutil(o: OutilCarte): void;
  survoler(c?: Cible): void;
  setNotice(n: Notice | null): void;
  replierNotice(v: boolean): void;
  ouvrirTiroir(v: boolean): void;
  ouvrirPalette(v: boolean): void;
  notifier(texte: string, code?: string): void;
}

const VIDE: Contexte = { sujet: 'vacance', perimetre: {}, carte: 60, fond: 'plan', couches: COUCHES_DEFAUT };
const sansSelection = (ctx: Contexte): Contexte => ({ ...ctx, commune: undefined, residence: undefined, selection: undefined });

export const useStore = create<Etat>((set, get) => ({
  page: 'accueil',
  volet: false,
  ref: undefined as unknown as Referentiel,
  moi: undefined as unknown as Utilisateur,
  ctx: VIDE,
  animer: false,
  prefs: lirePreferences(),
  outil: 'interroger',
  notice: null,
  noticeRepliee: false,
  tiroir: false,
  palette: false,

  initialiser(ref, moi, url) {
    const prefs = get().prefs;
    if (url) {
      const s = sujetDef(url.sujet!);
      set({ ref, moi, page: 'consultation', volet: false, ctx: { ...VIDE, ...url, carte: url.carte ?? prefs[s.id] ?? s.carte } as Contexte, notice: null });
    } else {
      // Sans contexte dans l'URL : la page d'accueil des univers.
      const s = sujetDef('vacance');
      set({ ref, moi, page: 'accueil', volet: false, ctx: { ...VIDE, sujet: s.id, perimetre: perimetreDe('mine', moi), carte: prefs[s.id] ?? s.carte }, notice: null });
    }
  },

  ouvrirUnivers(id) {
    const s = sujetDef(id), { ctx, prefs, moi, page } = get();
    // Depuis l'accueil, on part du périmètre par défaut du sujet ; depuis le volet, on garde le contexte.
    const perimetre = page === 'accueil' ? perimetreDe(s.perimetreDefaut, moi) : ctx.perimetre;
    const base = page === 'accueil' ? { ...ctx, commune: undefined, residence: undefined, selection: undefined } : ctx;
    set({
      page: 'consultation', volet: false, animer: true, notice: page === 'accueil' ? null : get().notice,
      ctx: { ...base, sujet: id, perimetre, residence: s.niveau === 'res' ? base.residence : undefined, carte: prefs[id] ?? s.carte },
    });
  },

  allerAccueil() {
    set({ page: 'accueil', volet: false, tiroir: false, notice: null });
  },

  ouvrirVolet(v) {
    set({ volet: v });
  },

  setSujet(id, carte) {
    const s = sujetDef(id), { ctx, prefs } = get();
    set({
      animer: true,
      ctx: { ...ctx, sujet: id, residence: s.niveau === 'res' ? ctx.residence : undefined, carte: carte ?? prefs[id] ?? s.carte },
    });
  },

  choisirPerimetre(type) {
    set({ ctx: { ...sansSelection(get().ctx), perimetre: perimetreDe(type, get().moi) } });
  },

  setPerimetre(p) {
    const ref = get().ref;
    const q: Perimetre = { ...p };
    // Un secteur ou un collaborateur implique son agence.
    if (q.secteur) q.agence = ref.secteur.get(q.secteur)?.agence;
    if (q.collab) {
      const s = ref.secteurs.find((x) => x.responsable === q.collab);
      if (s) { q.secteur = s.id; q.agence = s.agence; }
      delete q.collab;
    }
    set({ ctx: { ...sansSelection(get().ctx), perimetre: q } });
  },

  perimetreCommune(insee) {
    set({ ctx: { ...sansSelection(get().ctx), perimetre: {}, commune: insee } });
  },

  cliquer(c) {
    const { ctx, ref } = get();
    if (c.type === 'commune') {
      const meme = ctx.commune === c.insee && filtreActif(ctx.perimetre);
      set({ ctx: { ...ctx, commune: meme ? undefined : c.insee, residence: undefined, selection: undefined } });
    } else if (c.type === 'residence') {
      const r = ref.residence.get(c.code);
      if (!r) return;
      if (sujetDef(ctx.sujet).niveau === 'res') {
        const meme = ctx.residence === c.code;
        set({ ctx: { ...ctx, residence: meme ? undefined : c.code, commune: r.insee, selection: undefined } });
      } else set({ ctx: { ...ctx, commune: r.insee, residence: undefined, selection: undefined } });
    } else if (c.type === 'agence') {
      const meme = ctx.perimetre.agence === c.code && !ctx.perimetre.secteur;
      set({ ctx: { ...sansSelection(ctx), perimetre: meme ? {} : { agence: c.code } } });
    }
  },

  setSelection(codes) {
    const ctx = get().ctx;
    set({ ctx: { ...ctx, commune: undefined, residence: undefined, selection: codes.length ? codes : undefined } });
  },

  effacer(quoi) {
    const ctx = get().ctx;
    if (quoi === 'selection') set({ ctx: { ...ctx, selection: undefined } });
    else if (quoi === 'commune') set({ ctx: { ...ctx, commune: undefined, residence: undefined } });
    else set({ ctx: { ...ctx, residence: undefined } });
  },

  setCarte(r, opts = {}) {
    const { ctx, prefs } = get();
    const carte = clamp(Math.round(r), 0, 100);
    const p = opts.memoriser ? { ...prefs, [ctx.sujet]: carte } : prefs;
    if (opts.memoriser) ecrirePreferences(p);
    set({ ctx: { ...ctx, carte }, prefs: p, animer: !!opts.animer });
  },

  revenirSuggestion() {
    const { ctx, prefs } = get();
    const p = { ...prefs };
    delete p[ctx.sujet];
    ecrirePreferences(p);
    set({ prefs: p, animer: true, ctx: { ...ctx, carte: sujetDef(ctx.sujet).carte } });
  },

  setFond(id) {
    set({ ctx: { ...get().ctx, fond: id } });
  },

  basculerCouche(id) {
    const c = get().ctx.couches;
    set({ ctx: { ...get().ctx, couches: c.includes(id) ? c.filter((x) => x !== id) : [...c, id] } });
  },

  setOutil(o) {
    set({ outil: o });
  },
  survoler(c) {
    set({ survol: c });
  },
  setNotice(n) {
    set({ notice: n, noticeRepliee: false });
  },
  replierNotice(v) {
    set({ noticeRepliee: v });
  },
  ouvrirTiroir(v) {
    set({ tiroir: v });
  },
  ouvrirPalette(v) {
    set({ palette: v });
  },
  notifier(texte, code) {
    set({ toast: { texte, code, n: (get().toast?.n ?? 0) + 1 } });
  },
}));
