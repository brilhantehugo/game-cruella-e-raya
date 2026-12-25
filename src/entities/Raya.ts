import Phaser from 'phaser'
import { KEYS, PHYSICS } from '../constants'
import { gameState } from '../GameState'
import { SoundManager } from '../audio/SoundManager'
import { ensureDogAnims } from './dogAnimations'
import { DashHitTracker } from '../systems/DashHitTracker'
import { stretchJump, squashLand } from './juice'

export class Raya extends Phaser.Physics.Arcade.Sprite {
  private jumpsLeft: number = 2
  private isDashing: boolean = false
  private dashCooldown: boolean = false
  private readonly _dashHits = new DashHitTracker()
  private wasGrounded: boolean = false
  private _wasAirborne: boolean = false
  private _coyoteUntil: number = 0
  private _jumpBufferUntil: number = 0
  private _jumpCut: boolean = false
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private shiftKey!: Phaser.Input.Keyboard.Key

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, KEYS.RAYA)
    scene.add.existing(this)
    scene.physics.add.existing(this)
    this.setCollideWorldBounds(true)
    this.setScale(1.4)
    // Sprite 48×48: pixels visíveis em y=8..34 (pés em y=34), x=6..38 (31px wide)
    // Body cobre área visível (26px tall), bottom alinhado aos pés (offset_y=8, 8+26=34)
    const rayaBody = this.body as Phaser.Physics.Arcade.Body
    rayaBody.setSize(28, 26)
    rayaBody.setOffset(10, 8)
    this.cursors = scene.input.keyboard!.createCursorKeys()
    this.shiftKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT)

    // Register animations (safe to call multiple times — Phaser skips if already exists)
    // Frame map (PNG spritesheet 544×32, 17 frames × 32px):
    //   idle  → 0–1  | walk → 2–5  | run  → 6–9
    //   jump  → 10–11| bark → 12–13| stun → 14 | death → 15–16
    ensureDogAnims(scene)
    this.play('raya-idle')
  }

  update(speedBonus: number = 0): void {
    if (this.isDashing) return

    const body = this.body as Phaser.Physics.Arcade.Body
    const onGround = body.blocked.down

    // Edge detection: just landed → reset double jump + jump buffer
    if (onGround && !this.wasGrounded) {
      this.jumpsLeft = 2
      this._coyoteUntil = 0
      this._jumpCut = false
      this.emit('landed')
      // Jump buffer: pulo pressionado antes de pousar
      if (this.scene.time.now < this._jumpBufferUntil) {
        this._jumpBufferUntil = 0
        this._jumpCut = false
        const jumpVel = gameState.hasPowerUp('pipoca', this.scene.time.now)
          ? PHYSICS.JUMP_VELOCITY * 1.45
          : PHYSICS.JUMP_VELOCITY
        this.setVelocityY(jumpVel)
        this.jumpsLeft = 1
        SoundManager.play('jump')
        this.emit('jumped')
        stretchJump(this)
      } else if (this._wasAirborne) {
        squashLand(this)
      }
      this._wasAirborne = false
    }
    if (!onGround) this._wasAirborne = true
    // Coyote time: define janela ao sair do chão sem pular
    if (!onGround && this.wasGrounded) {
      this._coyoteUntil = this.scene.time.now + 80
    }
    this.wasGrounded = onGround

    const speed = PHYSICS.RAYA_SPEED + speedBonus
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
    const coyoteOk = now < this._coyoteUntil && this.jumpsLeft === 2
    const canJump = this.jumpsLeft > 0 || coyoteOk

    if (Phaser.Input.Keyboard.JustDown(this.cursors.space)) {
      this._jumpBufferUntil = now + 100
    }

    if ((Phaser.Input.Keyboard.JustDown(this.cursors.space) || now < this._jumpBufferUntil) && canJump) {
      this._jumpBufferUntil = 0
      const jumpVel = gameState.hasPowerUp('pipoca', now)
        ? PHYSICS.JUMP_VELOCITY * 1.45
        : PHYSICS.JUMP_VELOCITY
      this.setVelocityY(jumpVel)
      this._jumpCut = false

      if (coyoteOk && !onGround) {
        this._coyoteUntil = 0
        this.jumpsLeft = 1
      } else {
        this.jumpsLeft--
      }
      SoundManager.play(this.jumpsLeft === 0 ? 'doubleJump' : 'jump')
      this.emit('jumped')
      stretchJump(this)
    }

    // Variable jump: soltar espaço enquanto sobe corta o pulo (once per jump)
    if (!onGround && body.velocity.y < 0 && !this.cursors.space.isDown && !this._jumpCut) {
      this._jumpCut = true
      body.setVelocityY(body.velocity.y * 0.4)
    }

    if (Phaser.Input.Keyboard.JustDown(this.shiftKey) && !this.dashCooldown) {
      this.dash()
    }

    // Animation
    if (!onGround) {
      this.play('raya-jump', true)
    } else if (moving) {
      this.play('raya-walk', true)
    } else {
      this.play('raya-idle', true)
    }
  }

  private dash(): void {
    SoundManager.play('dashAbility')
    const dir = this.flipX ? -1 : 1

    // Atualiza cooldown no GameState para UIScene exibir
    gameState.abilityUsedAt = this.scene.time.now
    gameState.abilityCooldownMs = PHYSICS.DASH_COOLDOWN

    // Emite evento para Player registrar janela de combo
    this.emit('dashed', { dir, time: this.scene.time.now })

    this.isDashing = true
    this.dashCooldown = true
    this._dashHits.reset()   // novo dash: cada inimigo pode ser atingido 1× de novo
    this.play('raya-run', true)
    this.setVelocityX(dir * PHYSICS.DASH_VELOCITY)
    this.setVelocityY(0)
    const body = this.body as Phaser.Physics.Arcade.Body
    body.setAllowGravity(false)

    this.scene.time.delayedCall(PHYSICS.DASH_DURATION, () => {
      this.isDashing = false
      body.setAllowGravity(true)
    })

    this.scene.time.delayedCall(PHYSICS.DASH_COOLDOWN, () => {
      this.dashCooldown = false
    })
  }

  getIsDashing(): boolean { return this.isDashing }

  /**
   * Registra um acerto de dash num alvo. Devolve `true` apenas no primeiro
   * contato deste dash (deve aplicar dano); `false` nos frames seguintes de
   * overlap. Evita que o dash aplique dano a cada frame (bug dos bosses).
   */
  tryRegisterDashHit(target: unknown): boolean {
    return this._dashHits.register(target)
  }
}
