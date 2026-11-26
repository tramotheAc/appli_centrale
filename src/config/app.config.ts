/**
 * Configuration générale. Aucune clé secrète ici : ce fichier est embarqué dans le navigateur.
 * Les URLs de services publics sont celles d'OùKilEst (tramotheAc/sig, src/config/app.config.ts).
 */
export const appConfig = {
  appName: 'Bento',
  sousTitre: 'Consulter les données',

  /** « demo » : données fictives dans le navigateur. « reel » : Power BI, MCP et catalogue Bento (squelettes). */
  modeDonnees: (import.meta.env.VITE_MODE_DONNEES ?? 'demo') as 'demo' | 'reel',

  /** Adresse publique de l'application, utilisée pour les liens partagés. */
  urlPublique: import.meta.env.VITE_URL_PUBLIQUE ?? 'https://bento.interne/consulter',
  /** Racine des applications du catalogue (démonstration). */
  urlApplis: 'https://bento.interne/app',

  /** Emprise initiale : Bretagne + Loire-Atlantique (comme OùKilEst). */
  initialBounds: [[-5.2, 46.85], [-0.95, 48.95]] as [[number, number], [number, number]],
  maxBounds: [[-12, 40], [12, 53]] as [[number, number], [number, number]],

  services: {
    /** API Découpage administratif (contours communaux). Remplacée à terme par le référentiel interne. */
    geoApi: 'https://geo.api.gouv.fr',
    /** Géocodage BAN via la Géoplateforme IGN. */
    geocodage: 'https://data.geopf.fr/geocodage',
    geocodageDebounceMs: 300,
    timeoutMs: 15000,
  },

  /** Polices des libellés cartographiques (glyphes PBF) — mêmes que OùKilEst. */
  glyphs: 'https://fonts.openmaptiles.org/{fontstack}/{range}.pbf',
  fonts: { regular: ['Open Sans Regular'], bold: ['Open Sans Bold'] },

  /** Plafond de lignes d'une extraction à la demande (niveau 2 de l'assistant). */
  plafondExtraction: 5000,
} as const;
