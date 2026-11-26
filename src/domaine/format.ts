/** Formats français. Pas de capitales, espaces fines insécables avant %, € et unités. */
const nf = (d: number) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

export type FormatId = 'entier' | 'decimal' | 'pct' | 'pct0' | 'eur' | 'score' | 'jours' | 'mois' | 'eurm2' | 'ans' | 'kwh';

export const fmtInt = (n: number) => nf(0).format(Math.round(n));
export const fmtDec = (n: number, d = 1) => nf(d).format(n);
export const fmtPct = (n: number, d = 1) => `${fmtDec(n, d)} %`;
export const fmtEur = (n: number) =>
  n >= 1e6 ? `${fmtDec(n / 1e6, 1)} M€` : n >= 1e4 ? `${fmtInt(n / 1e3)} k€` : `${fmtInt(n)} €`;

export function formater(v: number, f: FormatId): string {
  switch (f) {
    case 'entier': return fmtInt(v);
    case 'decimal': return fmtDec(v);
    case 'pct': return fmtPct(v);
    case 'pct0': return fmtPct(v, 0);
    case 'eur': return fmtEur(v);
    case 'score': return `${fmtInt(v)} / 100`;
    case 'jours': return `${fmtInt(v)} jours`;
    case 'mois': return `${fmtInt(v)} mois`;
    case 'eurm2': return `${fmtInt(v)} €/m²`;
    case 'ans': return `${fmtInt(v)} ans`;
    case 'kwh': return `${fmtInt(v)} kWh/m²`;
  }
}

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const somme = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0);

/** Étiquette DPE réglementaire (couleurs de l'étiquette énergie, pas une couleur de charte). */
export const DPE = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
export const DPE_COULEUR = ['#00843D', '#4BA748', '#A6C64C', '#E7CF2A', '#F2A53A', '#E86C2B', '#D2232A'];

export const MOIS = ['déc.', 'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.'];

/** Générateur pseudo-aléatoire à graine (données fictives reproductibles). */
export function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export const rnd = (cle: string) => mulberry32(hash(cle));
