/**
 * Agent MCP + Copilot (squelette). Le BFF relaie vers le serveur MCP avec le jeton OBO.
 * Outils MCP attendus : comprendre_question, rediger_synthese, extraire (DAX/SQL, lecture seule,
 * modèles autorisés, plafond de lignes, journalisation), signaler_besoin.
 */
import type { Contexte } from '../../domaine/types';
import type { AssistantPort, BesoinNonCouvert, Extraction, Intention, Synthese } from '../../ports/AssistantPort';
import type { ChiffresCertifies } from '../../ports/RapportPort';
import { appelBff } from './auth';

export class AssistantMcp implements AssistantPort {
  private besoins = 0;
  comprendre(question: string, ctx: Contexte) {
    return appelBff<Intention>('/mcp/comprendre', { method: 'POST', body: JSON.stringify({ question, contexte: ctx }) });
  }
  /** L'agent reçoit les chiffres certifiés et ne rédige qu'avec eux. */
  synthese(intention: Intention, chiffres: ChiffresCertifies, perimetre: string) {
    return appelBff<Synthese>('/mcp/synthese', { method: 'POST', body: JSON.stringify({ intention, chiffres, perimetre }) });
  }
  extraire(intention: Intention, ctx: Contexte) {
    return appelBff<Extraction>('/mcp/extraire', { method: 'POST', body: JSON.stringify({ intention, contexte: ctx }) });
  }
  async signalerBesoin(question: string, perimetre: string) {
    const b = await appelBff<BesoinNonCouvert>('/mcp/besoins', { method: 'POST', body: JSON.stringify({ question, perimetre }) });
    this.besoins = b.total;
    return b;
  }
  nombreBesoins() {
    return this.besoins;
  }
}
