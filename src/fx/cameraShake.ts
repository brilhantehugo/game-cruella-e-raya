import Phaser from 'phaser'
import { gameState } from '../GameState'

/**
 * Decide se o shake deve ocorrer (pura, testável). Reduzir movimento desliga
 * todo tremor; o toggle dedicado de screen shake também o desliga sozinho.
 */
export function shouldShake(reducedMotion: boolean, screenShake: boolean = true): boolean {
  return !reducedMotion && screenShake
}

/** Aplica camera shake, respeitando reduzir-movimento e o toggle de screen shake. */
export function cameraShake(scene: Phaser.Scene, duration: number, intensity: number): void {
  if (!shouldShake(gameState.reducedMotion, gameState.screenShake)) return
  scene.cameras.main.shake(duration, intensity)
}
