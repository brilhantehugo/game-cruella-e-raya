import Phaser from 'phaser'
import { gameState } from '../GameState'

/**
 * Hit-stop (impact freeze): congela a física por alguns milissegundos para dar
 * "peso" a um acerto decisivo (kill, stomp, dano no jogador). É o truque de
 * game-feel clássico — um micro-congelamento que o cérebro lê como impacto.
 *
 * Decisão pura e testável: quanto tempo congelar de fato, dado o tempo-base e a
 * preferência de reduzir movimento. Reduzir movimento encurta (não elimina) o
 * freeze — uma pausa breve não causa desconforto vestibular, mas mantemos curto.
 */
export function hitStopDuration(baseMs: number, reducedMotion: boolean): number {
  if (baseMs <= 0) return 0
  return reducedMotion ? Math.min(baseMs, 40) : baseMs
}

/** Fim do freeze vigente por cena (timestamp da scene clock). */
const _freezeUntil = new WeakMap<Phaser.Scene, number>()

/**
 * Aplica o hit-stop pausando a física da cena e retomando após a duração.
 * Reentrante-seguro: freezes sobrepostos estendem o alvo até o maior fim; a
 * física só retoma quando o último freeze termina (nunca cedo demais).
 */
export function hitStop(scene: Phaser.Scene, baseMs: number): void {
  const ms = hitStopDuration(baseMs, gameState.reducedMotion)
  if (ms <= 0) return

  const now = scene.time.now
  const prevUntil = _freezeUntil.get(scene) ?? 0
  const until = Math.max(now + ms, prevUntil)
  _freezeUntil.set(scene, until)

  // Pausa só na transição rodando→congelado (não re-pausa um freeze em curso).
  if (prevUntil <= now) scene.physics.pause()

  // Cada chamada agenda sua própria verificação; só a última (alvo máximo) retoma.
  scene.time.delayedCall(ms, () => {
    if (scene.time.now >= (_freezeUntil.get(scene) ?? 0) - 1) {
      scene.physics.resume()
      _freezeUntil.set(scene, 0)
    }
  })
}
