import Phaser from 'phaser'

// Escala base dos sprites das cachorras (setScale(1.4) no construtor).
export const PLAYER_BASE_SCALE = 1.4

// Squash & stretch: deformação rápida da escala do sprite para dar "peso" ao
// pulo (estica) e ao pouso (achata). É puramente visual — não altera o corpo
// físico. Cancela uma deformação anterior em andamento e sempre retorna à
// escala base ao terminar.
type Deformable = Phaser.GameObjects.Sprite & { _ssTween?: Phaser.Tweens.Tween }

function deform(
  sprite: Phaser.GameObjects.Sprite,
  fromX: number,
  fromY: number,
  duration: number,
  ease: string,
): void {
  const s = sprite as Deformable
  if (s._ssTween) {
    s._ssTween.stop()
    s._ssTween = undefined
  }
  sprite.setScale(fromX, fromY)
  s._ssTween = sprite.scene.tweens.add({
    targets: sprite,
    scaleX: PLAYER_BASE_SCALE,
    scaleY: PLAYER_BASE_SCALE,
    duration,
    ease,
    onComplete: () => {
      s._ssTween = undefined
      sprite.setScale(PLAYER_BASE_SCALE)
    },
  })
}

// Impulso do pulo: estica no Y, afina no X, e relaxa de volta.
export function stretchJump(sprite: Phaser.GameObjects.Sprite): void {
  deform(sprite, PLAYER_BASE_SCALE * 0.82, PLAYER_BASE_SCALE * 1.18, 200, 'Quad.easeOut')
}

// Impacto do pouso: achata no Y, alarga no X, com leve quique de volta.
export function squashLand(sprite: Phaser.GameObjects.Sprite): void {
  deform(sprite, PLAYER_BASE_SCALE * 1.22, PLAYER_BASE_SCALE * 0.78, 220, 'Back.easeOut')
}
