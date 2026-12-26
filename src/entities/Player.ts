import Phaser from 'phaser'
import { PHYSICS, SWAP_COLORS } from '../constants'
import { gameState, IFRAME_MS } from '../GameState'
import { Raya } from './Raya'
import { Cruella } from './Cruella'
import { Enemy } from './Enemy'
import { SoundManager } from '../audio/SoundManager'
import type { EffectsManager } from '../fx/EffectsManager'
import { cameraShake } from '../fx/cameraShake'
import { hitStop } from '../fx/hitStop'

export class Player {
  raya: Raya
  cruella: Cruella
  private tabKey: Phaser.Input.Keyboard.Key
  private scene: Phaser.Scene
  private _dashComboWindowUntil: number = 0
  private _lastDashDir: number = 1
  private _comboHintGfx: Phaser.GameObjects.Graphics | null = null

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene
    this.raya = new Raya(scene, x, y)
    this.cruella = new Cruella(scene, x, y)
    this.tabKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TAB)

    // Ouve evento de dash para registrar janela de combo
    this.raya.on('dashed', ({ dir, time }: { dir: number; time: number }) => {
      this._dashComboWindowUntil = time + 600
      this._lastDashDir = dir
      this._showComboHint()
    })

    if (gameState.activeDog === 'cruella') {
      this.raya.setAlpha(0.35)
      this.raya.setActive(false)
      ;(this.raya.body as Phaser.Physics.Arcade.Body).setEnable(false)
    } else {
      gameState.activeDog = 'raya'
      this.cruella.setAlpha(0.35)
      this.cruella.setActive(false)
      ;(this.cruella.body as Phaser.Physics.Arcade.Body).setEnable(false)
    }
  }

  private _showComboHint(): void {
    this._destroyComboHint()   // guard contra dash duplo
    const fx = (this.scene as any)._fx as EffectsManager | undefined
    if (!fx) return
    const gfx = fx.comboWindowHint(this.raya, 600)
    this._comboHintGfx = gfx
    // Só destrói se este Graphics ainda for o hint ativo (evita timer antigo
    // destruir um hint novo criado por dash duplo dentro da janela)
    this.scene.time.delayedCall(600, () => {
      if (this._comboHintGfx === gfx) this._destroyComboHint()
    })
  }

  private _destroyComboHint(): void {
    if (this._comboHintGfx) {
      const tracker = this._comboHintGfx.getData('tracker')
      if (tracker) this.scene.events.off('preupdate', tracker)
      if (this._comboHintGfx.active) this._comboHintGfx.destroy()
      this._comboHintGfx = null
    }
  }

  get active(): Raya | Cruella {
    return gameState.activeDog === 'raya' ? this.raya : this.cruella
  }

  get ghost(): Raya | Cruella {
    return gameState.activeDog === 'raya' ? this.cruella : this.raya
  }

  get x(): number { return this.active.x }
  get y(): number { return this.active.y }

  update(enemies: Enemy[]): void {
    const now = this.scene.time.now
    const speedBonus = (gameState.collarOfGold ? PHYSICS.COLLAR_GOLD_SPEED_BONUS : 0)
                     + (gameState.hasPowerUp('petisco', now) ? 90 : 0)

    if (Phaser.Input.Keyboard.JustDown(this.tabKey)) {
      if (gameState.swap(now)) {
        this._performSwap()
      }
    }

    if (gameState.activeDog === 'raya') {
      this.raya.update(speedBonus)
      this.cruella.checkIntimidation(enemies)
    } else {
      this.cruella.update(speedBonus)
    }

    const ghost = this.ghost
    ghost.setPosition(this.active.x - (this.active.flipX ? -24 : 24), this.active.y)
  }

  private _performSwap(): void {
    SoundManager.play('swap')
    // gameState.swap() já mudou activeDog antes desta chamada
    // this.active = cachorra que ACABOU de se tornar ativa (nova)
    // this.ghost  = cachorra que ACABOU de virar ghost (antiga)
    const newActive = this.active
    const newGhost  = this.ghost

    // Teletransporta nova ativa para onde a antiga estava
    newActive.setPosition(newGhost.x, newGhost.y)
    newActive.setVelocity(
      (newGhost.body as Phaser.Physics.Arcade.Body).velocity.x,
      (newGhost.body as Phaser.Physics.Arcade.Body).velocity.y
    )
    // Habilita nova ativa
    ;(newActive.body as Phaser.Physics.Arcade.Body).setEnable(true)
    newActive.setAlpha(1)
    newActive.setActive(true)

    // Desabilita nova ghost
    newGhost.setAlpha(0.35)
    newGhost.setActive(false)
    ;(newGhost.body as Phaser.Physics.Arcade.Body).setEnable(false)

    const isRaya = gameState.activeDog === 'raya'
    const c = isRaya ? SWAP_COLORS.raya : SWAP_COLORS.cruella
    this.scene.cameras.main.flash(c.flash, c.r, c.g, c.b)
    this.scene.events.emit('swap-fx', { x: newActive.x, y: newActive.y, isRaya })

    // Verifica janela de combo: Raya dasheu → swap → impulso em Cruella
    if (this.scene.time.now < this._dashComboWindowUntil && gameState.activeDog === 'cruella') {
      this._activateDashCombo()
    }
  }

  private _activateDashCombo(): void {
    // Aplica impulso na direção do dash original
    this.cruella.setVelocityX(this._lastDashDir * 440)

    // VFX: pulse de escala em Cruella (10% acima da escala base 2.5)
    this.scene.tweens.add({
      targets: this.cruella,
      scaleX: 2.75,
      scaleY: 2.75,
      duration: 150,
      yoyo: true,
      ease: 'Quad.easeOut',
    })

    // Flash adicional de câmera para indicar combo
    this.scene.cameras.main.flash(120, 255, 200, 50)

    // Reseta janela para não acionar combo duplo
    this._dashComboWindowUntil = 0
    this._destroyComboHint()
  }

  takeDamage(): void {
    const now = this.scene.time.now
    const heartLost = gameState.takeDamage(now)
    // Só dispara feedback quando este hit realmente registrou (perda de coração
    // OU absorção pelo laço — ambos setam lastHitAt=now). Durante i-frames,
    // takeDamage() retorna sem alterar lastHitAt → evita re-disparar o blink.
    const registeredHit = gameState.lastHitAt === now
    if (!registeredHit) return

    if (heartLost) {
      cameraShake(this.scene, 200, 0.01)
      hitStop(this.scene, 60)   // micro-freeze: dá peso ao golpe recebido
      // Flash vermelho de tela no impacto (sinal de dano). Pulado em reduzir-
      // movimento por ser um lampejo intenso de tela cheia.
      if (!gameState.reducedMotion) this.scene.cameras.main.flash(130, 120, 0, 0)
    }

    const sprite = this.active   // capture once — this.active is a live getter
    this.scene.tweens.killTweensOf(sprite)

    // Flash vermelho curto no impacto, depois blink pela duração exata dos
    // i-frames (IFRAME_MS) — começa já e termina quando a invulnerabilidade acaba.
    const FLASH_MS = 120
    sprite.setTint(0xff0000)
    this.scene.time.delayedCall(FLASH_MS, () => { if (sprite.active) sprite.clearTint() })

    const BLINK_HALF = 150                          // duração de meio ciclo (ida/volta)
    const blinkMs = Math.max(0, IFRAME_MS - FLASH_MS)
    const repeat = Math.max(0, Math.round(blinkMs / (BLINK_HALF * 2)) - 1)
    this.scene.time.delayedCall(FLASH_MS, () => {
      if (!sprite.active) return
      this.scene.tweens.add({
        targets: sprite,
        alpha: 0.3,
        duration: BLINK_HALF,
        yoyo: true,
        repeat,
        ease: 'Linear',
        onComplete: () => { sprite.setAlpha(sprite === this.active ? 1 : 0.35) },
      })
    })
  }
}
