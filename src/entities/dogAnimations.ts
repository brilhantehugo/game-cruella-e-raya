import Phaser from 'phaser'
import { KEYS } from '../constants'

/**
 * Cria as animações de Raya e Cruella a partir das spritesheets.
 * Idempotente (guardado por `anims.exists`) — compartilhado entre as
 * entidades e telas que só mostram os sprites (ex.: AbilitiesScene).
 */
export function ensureDogAnims(scene: Phaser.Scene): void {
  if (!scene.anims.exists('raya-idle')) {
    scene.anims.create({ key: 'raya-idle',  frames: scene.anims.generateFrameNumbers(KEYS.RAYA, { frames: [0, 1] }),       frameRate: 2,  repeat: -1 })
    scene.anims.create({ key: 'raya-walk',  frames: scene.anims.generateFrameNumbers(KEYS.RAYA, { frames: [2, 3, 4, 5] }), frameRate: 8,  repeat: -1 })
    scene.anims.create({ key: 'raya-run',   frames: scene.anims.generateFrameNumbers(KEYS.RAYA, { frames: [6, 7, 8, 9] }), frameRate: 12, repeat: -1 })
    scene.anims.create({ key: 'raya-jump',  frames: scene.anims.generateFrameNumbers(KEYS.RAYA, { frames: [10, 11] }),     frameRate: 6,  repeat: -1 })
    scene.anims.create({ key: 'raya-bark',  frames: scene.anims.generateFrameNumbers(KEYS.RAYA, { frames: [12, 13] }),     frameRate: 6,  repeat: -1 })
    scene.anims.create({ key: 'raya-stun',  frames: scene.anims.generateFrameNumbers(KEYS.RAYA, { frames: [14] }),         frameRate: 1,  repeat: -1 })
    scene.anims.create({ key: 'raya-death', frames: scene.anims.generateFrameNumbers(KEYS.RAYA, { frames: [15, 16] }),     frameRate: 4,  repeat: 0  })
  }
  if (!scene.anims.exists('cruella-idle')) {
    scene.anims.create({ key: 'cruella-idle',  frames: scene.anims.generateFrameNumbers(KEYS.CRUELLA, { frames: [0, 1] }),       frameRate: 2,  repeat: -1 })
    scene.anims.create({ key: 'cruella-walk',  frames: scene.anims.generateFrameNumbers(KEYS.CRUELLA, { frames: [2, 3, 4, 5] }), frameRate: 8,  repeat: -1 })
    scene.anims.create({ key: 'cruella-run',   frames: scene.anims.generateFrameNumbers(KEYS.CRUELLA, { frames: [6, 7, 8, 9] }), frameRate: 12, repeat: -1 })
    scene.anims.create({ key: 'cruella-jump',  frames: scene.anims.generateFrameNumbers(KEYS.CRUELLA, { frames: [10, 11] }),     frameRate: 6,  repeat: -1 })
    scene.anims.create({ key: 'cruella-bark',  frames: scene.anims.generateFrameNumbers(KEYS.CRUELLA, { frames: [12, 13] }),     frameRate: 6,  repeat: 0  })
    scene.anims.create({ key: 'cruella-stun',  frames: scene.anims.generateFrameNumbers(KEYS.CRUELLA, { frames: [14] }),         frameRate: 1,  repeat: -1 })
    scene.anims.create({ key: 'cruella-death', frames: scene.anims.generateFrameNumbers(KEYS.CRUELLA, { frames: [15, 16] }),     frameRate: 4,  repeat: 0  })
  }
}
