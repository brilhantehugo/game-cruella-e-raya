import { gameState } from '../GameState'

// Transição de cena: fade-out da câmera e troca de cena ao terminar.
// Com reducedMotion ligado, troca direto (sem animação).
export const SceneTransition = {
  fadeTo(scene: Phaser.Scene, key: string, data?: object): void {
    if (gameState.reducedMotion) {
      scene.scene.start(key, data)
      return
    }
    scene.cameras.main.fadeOut(180, 0, 0, 0)
    scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      scene.scene.start(key, data)
    })
  },
}
