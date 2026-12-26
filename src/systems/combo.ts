/**
 * Lógica pura do combo de kills (sequência de abates sem deixar a janela expirar).
 * Separada do Phaser/GameState para ser testável de forma isolada.
 */

/** Janela máxima entre abates para manter o combo vivo (ms). */
export const COMBO_WINDOW_MS = 2500

/** Combo que dispara o Modo Frenesi. */
export const FRENZY_COMBO = 8

/** Duração do Modo Frenesi (ms). */
export const FRENZY_DURATION_MS = 4000

/** Próximo valor do combo: +1 se o abate veio dentro da janela, senão reinicia em 1. */
export function nextComboCount(
  prevCount: number,
  lastKillAt: number,
  now: number,
  windowMs: number = COMBO_WINDOW_MS,
): number {
  return prevCount > 0 && now - lastKillAt <= windowMs ? prevCount + 1 : 1
}

/** Multiplicador de score por tamanho do combo (tiers, cap em ×4). */
export function comboMultiplier(count: number): number {
  if (count >= FRENZY_COMBO) return 4
  if (count >= 5) return 3
  if (count >= 3) return 2
  return 1
}

/** Combo expirou: havia combo ativo e a janela desde o último abate passou. */
export function comboExpired(
  count: number,
  lastKillAt: number,
  now: number,
  windowMs: number = COMBO_WINDOW_MS,
): boolean {
  return count > 0 && now - lastKillAt > windowMs
}
