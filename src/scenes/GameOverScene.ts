import Phaser from 'phaser'
import { KEYS, GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { gameState } from '../GameState'
import { SoundManager } from '../audio/SoundManager'
import { checkpointButtonLabel } from './checkpointButtonLabel'
import { cameraShake } from '../fx/cameraShake'
import { Button } from '../ui/Button'
import { SceneTransition } from '../ui/SceneTransition'
import { COLORS } from '../ui/theme'
import { TYPE, textStyle } from '../ui/typography'

// Converte um token '#rrggbb' do tema para fills/tints.
const toNum = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color

export class GameOverScene extends Phaser.Scene {
  constructor() { super(KEYS.GAME_OVER) }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bgDanger)

    const cx = GAME_WIDTH / 2

    // ── Falling ember particles ──────────────────────────────────────────
    const emberGfx = this.add.graphics()
    type Ember = { x: number; y: number; vy: number; r: number; a: number; col: number }
    const embers: Ember[] = []
    const EMBER_COLS = [toNum(COLORS.danger), toNum(COLORS.warning), COLORS.raya]
    for (let i = 0; i < 55; i++) {
      embers.push({
        x:   Phaser.Math.Between(0, GAME_WIDTH),
        y:   Phaser.Math.Between(-60, GAME_HEIGHT),
        vy:  Phaser.Math.FloatBetween(0.4, 1.4),
        r:   Phaser.Math.FloatBetween(1, 3.5),
        a:   Phaser.Math.FloatBetween(0.3, 0.9),
        col: Phaser.Math.RND.pick(EMBER_COLS),
      })
    }
    this.events.on('update', (_: number, delta: number) => {
      emberGfx.clear()
      embers.forEach(e => {
        e.y += e.vy * delta * 0.06
        if (e.y > GAME_HEIGHT + 10) { e.y = -8; e.x = Phaser.Math.Between(0, GAME_WIDTH) }
        emberGfx.fillStyle(e.col, e.a)
        emberGfx.fillCircle(e.x, e.y, e.r)
      })
    })

    // ── Dark vignette ────────────────────────────────────────────────────
    const vig = this.add.graphics()
    const shade = toNum(COLORS.bgDark)
    vig.fillGradientStyle(shade, shade, shade, shade, 0.7, 0.7, 0, 0)
    vig.fillRect(0, 0, GAME_WIDTH, 100)
    vig.fillGradientStyle(shade, shade, shade, shade, 0, 0, 0.8, 0.8)
    vig.fillRect(0, GAME_HEIGHT - 100, GAME_WIDTH, 100)

    // ── Character sprites (looking sad — flipped and dim) ────────────────
    const raya = this.add.sprite(cx - 120, 220, KEYS.RAYA, 0)
      .setScale(3.5).setTint(toNum(COLORS.danger)).setAlpha(0.7)
    const cruella = this.add.sprite(cx + 120, 225, KEYS.CRUELLA, 0)
      .setScale(3.5).setTint(toNum(COLORS.danger)).setAlpha(0.7).setFlipX(true)

    // Sad drooping tween
    this.tweens.add({ targets: [raya, cruella], angle: 8, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })

    // ── Title ─────────────────────────────────────────────────────────────
    const titleTxt = this.add.text(cx, 90, 'VOLTA PRA CASA!', textStyle(TYPE.title, {
      color:  COLORS.danger,
      stroke: COLORS.bgDark,
      strokeThickness: 5,
    })).setOrigin(0.5).setAlpha(0)

    this.tweens.add({
      targets: titleTxt, alpha: 1, duration: 600, ease: 'Quad.easeOut',
      onComplete: () => {
        cameraShake(this, 300, 0.012)
        this.tweens.add({
          targets: titleTxt,
          scaleX: 1.04, scaleY: 1.04,
          duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        })
      },
    })

    this.add.text(cx, 138, '— as meninas precisam descansar —',
      textStyle(TYPE.small, { color: COLORS.textLo, fontStyle: 'italic' })).setOrigin(0.5)

    // ── Score display ─────────────────────────────────────────────────────
    const scoreBg = this.add.graphics()
    scoreBg.fillStyle(toNum(COLORS.bgDark), 0.45)
    scoreBg.fillRoundedRect(cx - 110, 155, 220, 44, 8)
    scoreBg.lineStyle(1, toNum(COLORS.danger), 0.6)
    scoreBg.strokeRoundedRect(cx - 110, 155, 220, 44, 8)

    this.add.text(cx, 170, 'Pontuação final',
      textStyle(TYPE.small, { color: COLORS.textLo })).setOrigin(0.5)
    const scoreText = this.add.text(cx, 186, '0',
      textStyle(TYPE.h2, { color: COLORS.accent })).setOrigin(0.5)
    this.tweens.addCounter({
      from: 0,
      to: gameState.score,
      duration: 1200,
      delay: 800,
      ease: 'Quad.easeOut',
      onUpdate: (tween) => {
        scoreText.setText(Math.floor(tween.getValue() ?? 0).toString())
      },
    })

    // ── Tip ───────────────────────────────────────────────────────────────
    this.add.text(cx, GAME_HEIGHT - 14, 'Dica: use TAB para trocar de cachorra e evitar golpes!',
      textStyle(TYPE.small, { color: COLORS.textFaint })).setOrigin(0.5)

    // ── Actions ───────────────────────────────────────────────────────────
    let _done = false
    let bgmTimer: Phaser.Time.TimerEvent | undefined
    const leave = (key: string, sideEffects?: () => void) => {
      if (_done) return
      _done = true
      bgmTimer?.remove() // senão o BGM pendente pode tocar durante o fade
      SoundManager.stopBgm()
      sideEffects?.()
      SceneTransition.fadeTo(this, key)
    }
    const restart = (resetFn: () => void) => () => leave(KEYS.GAME, () => {
      resetFn()
      this.scene.stop(KEYS.UI)
    })

    // ── Buttons (cada um registra e remove a própria tecla) ───────────────
    const enterLabel = checkpointButtonLabel(gameState.checkpointReached)
      .replace(/^\[ | \]$/g, '')
      .replace(' — ', ' · ')
    const enterBtn = new Button(this, cx, 300, enterLabel, {
      variant: 'primary', key: 'ENTER', width: 360,
      onClick: restart(() => gameState.resetAtCheckpoint()),
    })
    new Button(this, cx, 344, 'R · recomeçar a fase', {
      variant: 'secondary', key: 'R', width: 360,
      onClick: restart(() => gameState.resetLevel()),
    })
    new Button(this, cx, 388, 'ESC · mapa do mundo', {
      variant: 'text', key: 'ESC',
      onClick: () => leave(KEYS.WORLD_MAP),
    })

    this.tweens.add({ targets: enterBtn, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 })

    // ── Music ─────────────────────────────────────────────────────────────
    SoundManager.play('gameOver')
    bgmTimer = this.time.delayedCall(800, () => SoundManager.playProceduralBgm('gameover'))
  }
}
