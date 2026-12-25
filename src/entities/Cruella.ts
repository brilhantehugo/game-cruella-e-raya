import Phaser from 'phaser'
import { KEYS, PHYSICS } from '../constants'
import { gameState } from '../GameState'
import { Enemy } from './Enemy'
import { SoundManager } from '../audio/SoundManager'
import { ensureDogAnims } from './dogAnimations'
import { stretchJump, squashLand } from './juice'

export class Cruella extends Phaser.Physics.Arcade.Sprite {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private shiftKey!: Phaser.Input.Keyboard.Key
  private barkCooldown: boolean = false
  private _wasGrounded: boolean = false
  private _wasAirborne: boolean = false
  private _coyoteUntil: number = 0
  private _jumpBufferUntil: number = 0
  private _jumpCut: boolean = false

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, KEYS.CRUELLA)
    scene.add.existing(this)
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(true)
    this.setScale(1.4)
    // Sprite 48×48: pixels visíveis em y=8..34 (pés em y=34), x=6..38 (31px wide)
    // Body cobre área visível (26px tall), bottom alinhado aos pés (offset_y=8, 8+26=34)
    const cruellaBody = this.body as Phaser.Physics.Arcade.Body
    cruellaBody.setSize(28, 26)
    cruellaBody.setOffset(10, 8)
    this.cursors = scene.input.keyboard!.createCursorKeys()
    this.shiftKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT)

    // Frame map (PNG spritesheet 544×32, 17 frames × 32px):
    //   idle  → 0–1  | walk → 2–5  | run  → 6–9
    //   jump  → 10–11| bark → 12–13| stun → 14 | death → 15–16
    ensureDogAnims(scene)
    this.play('cruella-idle')
  }

  update(speedBonus: number = 0): void {
    const body = this.body as Phaser.Physics.Arcade.Body
    const onGround = body.blocked.down
    const speed = PHYSICS.CRUELLA_SPEED + speedBonus
    let moving = false

    if (this.cursors.left.isDown) {
      this.setVelocityX(-speed)
      this.setFlipX(true)
      moving = true
    } else if (this.cursors.right.isDown) {
      this.setVelocityX(speed)
      this.setFlipX(false)
      moving = true
    } else {
      this.setVelocityX(0)
    }

    const now = this.scene.time.now

    // Edge detection: recém pousou → reset coyote e jumpCut + consumir buffer
    if (onGround && !this._wasGrounded) {
      this._coyoteUntil = 0
      this._jumpCut = false
      if (now < this._jumpBufferUntil) {
        this._jumpBufferUntil = 0
        const jumpVel = gameState.hasPowerUp('pipoca', now)
          ? PHYSICS.JUMP_VELOCITY * 1.45
          : PHYSICS.JUMP_VELOCITY
        this.setVelocityY(jumpVel)
        SoundManager.play('jump')
        stretchJump(this)
      } else if (this._wasAirborne) {
        squashLand(this)
      }
      this._wasAirborne = false
    }

    // Saiu do chão sem pular → ativa coyote time
    if (!onGround && this._wasGrounded) {
      this._coyoteUntil = now + 80
    }
    if (!onGround) this._wasAirborne = true
    this._wasGrounded = onGround

    // Jump buffer: registrar intenção de pulo
    if (Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
      this._jumpBufferUntil = now + 100
    }

    // Pulo: onGround ou coyote time ativo
    const canJump = onGround || now < this._coyoteUntil
    if ((Phaser.Input.Keyboard.JustDown(this.cursors.space) || now < this._jumpBufferUntil) && canJump) {
      this._jumpBufferUntil = 0
      this._coyoteUntil = 0
      this._jumpCut = false
      const jumpVel = gameState.hasPowerUp('pipoca', now)
        ? PHYSICS.JUMP_VELOCITY * 1.45
        : PHYSICS.JUMP_VELOCITY
      this.setVelocityY(jumpVel)
      SoundManager.play('jump')
      stretchJump(this)
    }

    // Variable jump: soltar espaço enquanto sobe corta o pulo (uma vez por pulo)
    if (!onGround && body.velocity.y < 0 && !this.cursors.space.isDown && !this._jumpCut) {
      this._jumpCut = true
      body.setVelocityY(body.velocity.y * 0.4)
    }

    if (Phaser.Input.Keyboard.JustDown(this.shiftKey) && !this.barkCooldown) {
      this.bark()
    }

    // Animation
    if (!onGround) {
      this.play('cruella-jump', true)
    } else if (moving) {
      this.play('cruella-walk', true)
    } else {
      this.play('cruella-idle', true)
    }
  }

  bark(): void {
    SoundManager.play('barkAbility')
    // Atualiza cooldown no GameState para UIScene exibir
    gameState.abilityUsedAt = this.scene.time.now
    gameState.abilityCooldownMs = 1500
    this.barkCooldown = true
    this.play('cruella-bark', true)
    this.emit('bark', this.x, this.y)
    this.scene.time.delayedCall(1500, () => { this.barkCooldown = false })
  }

  checkIntimidation(enemies: Enemy[]): void {
    enemies.forEach(enemy => {
      const dist = Phaser.Math.Distance.Between(this.x, this.y, enemy.x, enemy.y)
      if (dist <= PHYSICS.BARK_RADIUS * 1.5 && Math.random() < 0.02) {
        enemy.flee(this.x)
      }
    })
  }
}
