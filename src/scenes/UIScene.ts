import Phaser from 'phaser'
import { FONTS } from '../ui/typography'
import { KEYS, GAME_WIDTH, GAME_HEIGHT, POWER_UP_DURATION } from '../constants'
import { gameState } from '../GameState'
import { COMBO_WINDOW_MS } from '../systems/combo'

export class UIScene extends Phaser.Scene {
  private heartImages: Phaser.GameObjects.Image[] = []
  private scoreText!: Phaser.GameObjects.Text
  private boneIcon!: Phaser.GameObjects.Image
  private dogText!: Phaser.GameObjects.Text
  private _levelNameText!: Phaser.GameObjects.Text
  private cooldownBar!: Phaser.GameObjects.Rectangle
  private cooldownBg!: Phaser.GameObjects.Rectangle
  private accessoryText!: Phaser.GameObjects.Text
  private _puRows: Array<{
    icon: Phaser.GameObjects.Text
    barBg: Phaser.GameObjects.Rectangle
    bar: Phaser.GameObjects.Rectangle
  }> = []
  private _damageFlash!: Phaser.GameObjects.Rectangle
  private _lastHitAtTracked: number = 0
  private _cdGraphics!: Phaser.GameObjects.Graphics
  private _cdIcon!: Phaser.GameObjects.Text
  private timerText!: Phaser.GameObjects.Text
  private _muteText!: Phaser.GameObjects.Text
  private _mbIcon!: Phaser.GameObjects.Image
  private _mbBg!: Phaser.GameObjects.Rectangle
  private _mbBar!: Phaser.GameObjects.Rectangle
  private _timeRemaining: number = 0
  private _timerActive: boolean = false
  private _toastQueue: { title: string; description: string; icon: string }[] = []
  private _toastActive = false
  private _comboText!: Phaser.GameObjects.Text
  private _comboMultText!: Phaser.GameObjects.Text
  private _comboBarBg!: Phaser.GameObjects.Rectangle
  private _comboBar!: Phaser.GameObjects.Rectangle
  private _comboShownCount: number = 0
  private _frenzyVignette!: Phaser.GameObjects.Rectangle

  constructor() { super({ key: KEYS.UI, active: false }) }

  create(): void {
    this.heartImages = []
    this.add.rectangle(GAME_WIDTH / 2, 22, GAME_WIDTH, 44, 0x000000, 0.45).setScrollFactor(0)
    for (let i = 0; i < 3; i++) {
      this.heartImages.push(this.add.image(20 + i * 30, 22, KEYS.HEART).setScrollFactor(0).setScale(1.1))
    }
    this.scoreText = this.add.text(GAME_WIDTH - 10, 10, '0', {
      fontSize: '14px', color: '#ffffff', fontFamily: FONTS.main
    }).setOrigin(1, 0).setScrollFactor(0)
    this.boneIcon = this.add.image(0, 17, KEYS.BONE)
      .setScrollFactor(0).setScale(1.0).setOrigin(1, 0.5)
    this._positionBoneIcon()
    this.dogText = this.add.text(GAME_WIDTH / 2, 10, 'RAYA', {
      fontSize: '14px', color: '#ff6b6b', fontFamily: FONTS.main
    }).setOrigin(0.5, 0).setScrollFactor(0)
    this.cooldownBg  = this.add.rectangle(GAME_WIDTH / 2, 30, 60, 6, 0x444444).setScrollFactor(0)
    this.cooldownBar = this.add.rectangle(GAME_WIDTH / 2, 30, 60, 6, 0x44ff44).setScrollFactor(0)
    this.accessoryText = this.add.text(140, 10, '', { fontSize: '12px', color: '#ffdd00' }).setScrollFactor(0)
    for (let i = 0; i < 3; i++) {
      const y = 24 + i * 9
      const icon  = this.add.text(140, y - 7, '', { fontSize: '12px' }).setScrollFactor(0).setVisible(false)
      const barBg = this.add.rectangle(185, y, 60, 6, 0x333333).setScrollFactor(0).setVisible(false)
      const bar   = this.add.rectangle(185, y, 60, 6, 0x06b6d4).setScrollFactor(0).setOrigin(0.5).setVisible(false)
      this._puRows.push({ icon, barBg, bar })
    }
    this._damageFlash = this.add.rectangle(GAME_WIDTH / 2, 240, GAME_WIDTH, 480, 0xff0000, 0)
      .setScrollFactor(0).setDepth(10)

    // Vinheta dourada do Modo Frenesi (pulsa enquanto ativo)
    this._frenzyVignette = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xffcc00, 0)
      .setScrollFactor(0).setDepth(9)

    // Medidor de combo — centro, abaixo do HUD superior
    this._comboText = this.add.text(GAME_WIDTH / 2, 70, '', {
      fontSize: '20px', color: '#ffdd44', fontFamily: FONTS.main,
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(8).setVisible(false)
    this._comboMultText = this.add.text(GAME_WIDTH / 2, 86, '', {
      fontSize: '10px', color: '#ffffff', fontFamily: FONTS.main,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(8).setVisible(false)
    this._comboBarBg = this.add.rectangle(GAME_WIDTH / 2, 96, 90, 4, 0x333333)
      .setScrollFactor(0).setDepth(8).setVisible(false)
    this._comboBar = this.add.rectangle(GAME_WIDTH / 2 - 45, 96, 90, 4, 0xffdd44)
      .setOrigin(0, 0.5).setScrollFactor(0).setDepth(8).setVisible(false)

    this.timerText = this.add.text(GAME_WIDTH / 2 + 80, 10, '', {
      fontSize: '14px', color: '#ffffff', fontFamily: 'monospace'
    }).setScrollFactor(0)

    // Cooldown visual da habilidade (Shift)
    this._cdGraphics = this.add.graphics().setScrollFactor(0).setDepth(5)
    this._cdIcon = this.add.text(292, 22, '⚡', {
      fontSize: '14px'
    }).setScrollFactor(0).setDepth(6).setOrigin(0.5)

    // Indicador de mudo (M para alternar)
    this._muteText = this.add.text(GAME_WIDTH - 8, 36, '🔊', {
      fontSize: '12px', color: '#aaaaaa',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(5).setAlpha(0.7)

    // Nome da fase — aparece no topo com fade-in e some para transparência
    this._levelNameText = this.add.text(GAME_WIDTH / 2, 38, '', {
      fontSize: '10px', color: '#aaaaaa',
      stroke: '#000000', strokeThickness: 1,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(6).setAlpha(0)

    // Escuta evento de início de timer emitido por GameScene
    const gameScene = this.scene.get(KEYS.GAME)
    gameScene.events.on('start-timer', (seconds: number) => {
      this._timeRemaining = seconds
      this._timerActive = seconds > 0
    })
    // Barra de mini-boss (oculta por padrão)
    const mbY = 56
    this._mbIcon = this.add.image(GAME_WIDTH / 2 - 115, mbY, KEYS.ASPIRADOR)
      .setScrollFactor(0).setScale(0.6).setDepth(8).setVisible(false)
    this._mbBg = this.add.rectangle(GAME_WIDTH / 2, mbY, 200, 12, 0x440000)
      .setScrollFactor(0).setDepth(8).setVisible(false)
    this._mbBar = this.add.rectangle(GAME_WIDTH / 2 - 100, mbY, 200, 12, 0xff2222)
      .setScrollFactor(0).setDepth(8).setOrigin(0, 0.5).setVisible(false)

    gameScene.events.on('showMiniBossBar', () => {
      this._mbBar.setDisplaySize(200, 12)
      this._mbIcon.setVisible(true)
      this._mbBg.setVisible(true)
      this._mbBar.setVisible(true)
    })
    gameScene.events.on('updateMiniBossBar', (fraction: number) => {
      this._mbBar.setDisplaySize(Math.max(0, 200 * fraction), 12)
    })
    gameScene.events.on('hideMiniBossBar', () => {
      this._mbIcon.setVisible(false)
      this._mbBg.setVisible(false)
      this._mbBar.setVisible(false)
    })

    // Banner "FRENESI!" ao disparar o Modo Frenesi
    gameScene.events.on('frenzy-start', () => {
      const banner = this.add.text(GAME_WIDTH / 2, 130, '🔥 FRENESI! 🔥', {
        fontSize: '30px', color: '#ffd700', fontFamily: FONTS.main,
        stroke: '#000000', strokeThickness: 5,
      }).setOrigin(0.5).setScrollFactor(0).setDepth(20).setScale(0.4)
      this.tweens.add({
        targets: banner, scale: 1.1, duration: 220, ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: banner, alpha: 0, y: 104, duration: 900, ease: 'Quad.easeIn',
            delay: 500, onComplete: () => banner.destroy(),
          })
        },
      })
    })

    gameScene.events.on('level-name', (name: string) => {
      this._levelNameText.setText(name)
      this.tweens.add({
        targets: this._levelNameText, alpha: 0.85, duration: 600,
        onComplete: () => {
          this.time.delayedCall(2500, () => {
            this.tweens.add({ targets: this._levelNameText, alpha: 0.3, duration: 1200 })
          })
        },
      })
    })
  }

  update(): void {
    const now = this.time.now
    for (let i = 0; i < 3; i++) {
      const full = i < gameState.hearts
      this.heartImages[i].setTexture(full ? KEYS.HEART : KEYS.HEART_EMPTY)
      if (!full && now - gameState.lastHitAt < 500) {
        this.heartImages[i].setAlpha(Math.sin(now * 0.02) * 0.5 + 0.5)
      } else {
        this.heartImages[i].setAlpha(1)
      }
    }
    // Flash de dano
    if (gameState.lastHitAt !== this._lastHitAtTracked && gameState.lastHitAt > 0) {
      this._lastHitAtTracked = gameState.lastHitAt
      this._damageFlash.setAlpha(0.35)
      this.tweens.add({
        targets: this._damageFlash,
        alpha: 0,
        duration: 400,
        ease: 'Quad.easeOut',
      })
    }

    this.scoreText.setText(`${gameState.score}`)
    this._positionBoneIcon()
    const isDog = gameState.activeDog === 'raya'
    this.dogText.setText(isDog ? 'RAYA' : 'CRUELLA').setColor(isDog ? '#ff6b6b' : '#6b6bff')
    const swapRemaining = Math.max(0, gameState.swapBlockedUntil - now)
    const fraction = Math.max(0, 1 - swapRemaining / 1500)
    this.cooldownBar.setDisplaySize(60 * fraction, 6)
    this.cooldownBar.setFillStyle(fraction >= 1 ? 0x44ff44 : 0xff8800)
    const accLabels: Record<string, string> = {
      laco: '🎀 Laço', coleira: '🏷️ Coleira', chapeu: '🎉 Chapéu', bandana: '🩱 Bandana'
    }
    this.accessoryText.setText(gameState.equippedAccessory ? accLabels[gameState.equippedAccessory] : '')
    const puIcons: Record<string, string> = {
      petisco: '🍖', pipoca: '🍿', churrasco: '🥩', bola: '🎾', frisbee: '🥏'
    }
    const activePU = gameState.getActivePowerUps(now)
    this._puRows.forEach((row, i) => {
      const pu = activePU[i]
      if (pu) {
        const fraction = Math.max(0, (pu.expiresAt - now) / POWER_UP_DURATION)
        const barColor = fraction < 0.2 ? 0xef4444 : 0x06b6d4
        row.icon.setText(puIcons[pu.type] ?? '⚡').setVisible(true)
        row.bar.setDisplaySize(60 * fraction, 6).setFillStyle(barColor).setVisible(true)
        row.barBg.setVisible(true)
      } else {
        row.icon.setVisible(false)
        row.bar.setVisible(false)
        row.barBg.setVisible(false)
      }
    })

    // Timer de fase
    if (this._timerActive) {
      this._timeRemaining -= this.game.loop.delta / 1000
      if (this._timeRemaining <= 0) {
        this._timeRemaining = 0
        this._timerActive = false
        gameState.hearts = 0
        // Dispara game-over imediatamente via GameScene
        this.scene.get(KEYS.GAME).events.emit('timer-game-over')
      }
      const secs = Math.ceil(this._timeRemaining)
      const color = secs <= 10 ? '#ef4444' : secs <= 30 ? '#f97316' : '#ffffff'
      this.timerText.setText(`⏱ ${String(secs).padStart(3, '0')}`).setColor(color)

      // Pisca abaixo de 10s
      if (secs <= 10) {
        this.timerText.setAlpha(Math.sin(now * 0.008) * 0.5 + 0.5)
      } else {
        this.timerText.setAlpha(1)
      }
    } else {
      this.timerText.setText('')
    }

    // Cooldown arc da habilidade especial
    const cdFraction = Math.min(1, (now - gameState.abilityUsedAt) / Math.max(1, gameState.abilityCooldownMs))
    const cx = 292, cy = 22, r = 13
    this._cdGraphics.clear()
    // Círculo de fundo
    this._cdGraphics.fillStyle(0x222222, 0.85)
    this._cdGraphics.fillCircle(cx, cy, r)
    // Arco de progresso
    if (cdFraction >= 1) {
      this._cdGraphics.fillStyle(0x22c55e, 1)
      this._cdGraphics.fillCircle(cx, cy, r)
    } else {
      this._cdGraphics.fillStyle(0x7c3aed, 0.9)
      this._cdGraphics.slice(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + cdFraction * Math.PI * 2, false)
      this._cdGraphics.fillPath()
    }
    // Círculo interno (efeito de anel)
    this._cdGraphics.fillStyle(0x1a1a2e, 1)
    this._cdGraphics.fillCircle(cx, cy, r - 4)
    // Ícone muda por cachorra ativa
    this._cdIcon.setText(gameState.activeDog === 'raya' ? '⚡' : '🔊')

    // ── Medidor de combo ──────────────────────────────────────────────────
    gameState.clearComboIfExpired(now)
    const combo = gameState.comboCount
    if (combo >= 2) {
      const mult = combo >= 8 ? 4 : combo >= 5 ? 3 : combo >= 3 ? 2 : 1
      const color = mult >= 4 ? '#ff3b3b' : mult >= 3 ? '#ff8800' : mult >= 2 ? '#ffdd44' : '#cccccc'
      this._comboText.setText(`COMBO ×${combo}`).setColor(color).setVisible(true)
      this._comboMultText.setText(mult > 1 ? `PONTOS ×${mult}` : '')
        .setColor(color).setVisible(mult > 1)
      // Barra da janela de combo (tempo restante até expirar)
      const left = Math.max(0, (gameState.comboLastKillAt + COMBO_WINDOW_MS - now) / COMBO_WINDOW_MS)
      this._comboBar.setDisplaySize(90 * left, 4).setFillStyle(Number(color.replace('#', '0x')))
      this._comboBarBg.setVisible(true)
      this._comboBar.setVisible(true)
      // Pop ao subir o combo
      if (combo > this._comboShownCount) {
        this._comboText.setScale(1.4)
        this.tweens.add({ targets: this._comboText, scale: 1, duration: 180, ease: 'Back.easeOut' })
      }
    } else {
      this._comboText.setVisible(false)
      this._comboMultText.setVisible(false)
      this._comboBarBg.setVisible(false)
      this._comboBar.setVisible(false)
    }
    this._comboShownCount = combo

    // ── Vinheta do Modo Frenesi ───────────────────────────────────────────
    this._frenzyVignette.setAlpha(gameState.isFrenzy(now) ? (Math.sin(now * 0.012) * 0.05 + 0.13) : 0)

    // Indicador de mudo
    this._muteText.setText(gameState.muted ? '🔇 M' : '🔊 M')
      .setAlpha(gameState.muted ? 1 : 0.45)
  }

  showAchievementToast(icon: string, title: string, description: string): void {
    this._toastQueue.push({ icon, title, description })
    if (!this._toastActive) this._showNextToast()
  }

  private _positionBoneIcon(): void {
    this.boneIcon.x = this.scoreText.x - this.scoreText.width - 6
  }

  private _showNextToast(): void {
    if (this._toastQueue.length === 0) { this._toastActive = false; return }
    this._toastActive = true
    const { icon, title, description } = this._toastQueue.shift()!

    const W = 800
    const x = W - 16
    const y = 28

    const bg = this.add.rectangle(x - 110, y, 220, 56, 0x1a0a00, 0.92)
      .setStrokeStyle(2, 0xffa040).setDepth(60).setScrollFactor(0).setAlpha(0)

    const iconTxt = this.add.text(x - 206, y, icon, { fontSize: '22px' })
      .setOrigin(0.5).setDepth(61).setScrollFactor(0).setAlpha(0)

    const labelTxt = this.add.text(x - 184, y - 10, 'Conquista Desbloqueada!', {
      fontSize: '9px', color: '#ffa040', fontFamily: FONTS.main,
    }).setDepth(61).setScrollFactor(0).setAlpha(0)

    const titleTxt = this.add.text(x - 184, y, title, {
      fontSize: '12px', color: '#ffffff', fontFamily: FONTS.main,
    }).setDepth(61).setScrollFactor(0).setAlpha(0)

    const descTxt = this.add.text(x - 184, y + 12, description, {
      fontSize: '9px', color: '#aaaaaa',
    }).setDepth(61).setScrollFactor(0).setAlpha(0)

    const targets = [bg, iconTxt, labelTxt, titleTxt, descTxt]

    this.tweens.add({
      targets, alpha: 1, duration: 300,
      onComplete: () => {
        this.time.delayedCall(3000, () => {
          this.tweens.add({
            targets, alpha: 0, duration: 400,
            onComplete: () => {
              targets.forEach(t => t.destroy())
              this._showNextToast()
            },
          })
        })
      },
    })
  }
}
