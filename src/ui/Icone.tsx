/** Pictogrammes au trait (24 × 24), couleur héritée du texte. */
const P: Record<string, string> = {
  etincelle: 'M12 2l1.8 5.6L19.5 9.5l-5.7 1.9L12 17l-1.8-5.6L4.5 9.5l5.7-1.9z',
  carte: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14',
  deux: 'M3 4h18v16H3z M12 4v16',
  stats: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  lien: 'M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1',
  outils: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  loupe: 'M11 4a7 7 0 100 14 7 7 0 000-14z M16 16l5 5',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18z M12 11v6 M12 7.5v.5',
  rectangle: 'M4 5h16v14H4z',
  regle: 'M3 17L17 3l4 4L7 21z M7 13l2 2M10 10l2 2M13 7l2 2',
  couches: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5',
  coche: 'M5 12.5l4.5 4.5L19 7.5',
  alerte: 'M12 3l10 18H2z M12 10v5 M12 17.5v.5',
  fleche: 'M6 9l6 6 6-6',
  croix: 'M6 6l12 12M18 6L6 18',
  oeil: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6z',
  crayon: 'M4 20h4L19 9l-4-4L4 16z',
  robot: 'M4 7h16v12H4z M12 3v4 M9 12.5v1 M15 12.5v1',
  telecharger: 'M12 4v11 M7 10l5 5 5-5 M4 20h16',
  retour: 'M9 14L4 9l5-5 M4 9h11a5 5 0 010 10h-3',
  externe: 'M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6',
  poignee: 'M9 6l-6 6 6 6M15 6l6 6-6 6',
  clavier: 'M3 6h18v12H3z M7 10h.01M11 10h.01M15 10h.01M7 14h10',
};

export function Icone({ nom, taille = 16, plein = false }: { nom: keyof typeof P | string; taille?: number; plein?: boolean }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="icone">
      <path d={P[nom] ?? ''} fill={plein ? 'currentColor' : 'none'} stroke={plein ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
