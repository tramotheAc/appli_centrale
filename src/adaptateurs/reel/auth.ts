/**
 * Authentification Entra ID (squelette). En cible : MSAL côté navigateur pour la session,
 * et le BFF obtient les jetons « au nom de » l'utilisateur (OBO) pour Power BI et le MCP.
 * Jamais de compte de service : la sécurité au niveau des lignes (RLS) s'applique partout.
 */
export async function appelBff<T>(chemin: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api${chemin}`, { credentials: 'include', ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } });
  if (r.status === 401) throw new Error('Session expirée : reconnectez-vous.');
  if (!r.ok) throw new Error(`Le service a répondu ${r.status}.`);
  return r.json() as Promise<T>;
}
