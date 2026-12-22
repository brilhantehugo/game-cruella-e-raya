/**
 * Deduplica os acertos de um único dash da Raya.
 *
 * O overlap de física da Phaser dispara a cada frame enquanto os corpos se
 * sobrepõem. Sem dedup, um dash de ~200ms aplica dano ~10–12× no mesmo inimigo
 * (derretendo bosses). Este rastreador garante **um acerto por inimigo por dash**:
 * `register()` só devolve `true` no primeiro contato; `reset()` é chamado no
 * início de cada novo dash.
 *
 * Mantido sem dependência de Phaser para ser testável como lógica pura.
 */
export class DashHitTracker {
  private readonly hits = new Set<unknown>()

  /** Limpa os acertos — chamar no início de cada dash. */
  reset(): void {
    this.hits.clear()
  }

  /**
   * Registra um alvo. Devolve `true` se foi o primeiro contato neste dash
   * (deve aplicar dano), `false` se o alvo já foi atingido (ignorar).
   */
  register(target: unknown): boolean {
    if (this.hits.has(target)) return false
    this.hits.add(target)
    return true
  }
}
