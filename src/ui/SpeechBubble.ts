// Componente SpeechBubble: balão de fala auto-dimensionado, com cauda para baixo e tempo de vida.
import Phaser from 'phaser'
import { gameState } from '../GameState'
import { COLORS } from './theme'
import { TYPE, textStyle } from './typography'

interface SpeechBubbleOpts {
  lifespanMs?: number
}

const PADDING = 6
const RADIUS = 6
const TAIL_WIDTH = 10
const TAIL_HEIGHT = 6
const STROKE_WIDTH = 1
const DEPTH = 10
const DEFAULT_LIFESPAN_MS = 2000
const POP_FROM_SCALE = 0.7
const POP_MS = 120
const FADE_MS = 150

export class SpeechBubble extends Phaser.GameObjects.Container {
  private lifespanTimer?: Phaser.Time.TimerEvent
  private destroying = false

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, opts: SpeechBubbleOpts = {}) {
    super(scene, x, y)
    const lifespanMs = opts.lifespanMs ?? DEFAULT_LIFESPAN_MS

    const background = scene.add.graphics()
    const label = scene.add.text(0, 0, text, textStyle(TYPE.small, { color: COLORS.bg })).setOrigin(0.5)
    this.drawBackground(background, label.width + PADDING * 2, label.height + PADDING * 2)
    this.add([background, label])
    this.setDepth(DEPTH)

    if (!gameState.reducedMotion) {
      this.setScale(POP_FROM_SCALE)
      scene.tweens.add({ targets: this, scaleX: 1, scaleY: 1, duration: POP_MS })
      // O fade termina junto com o fim da vida do balão.
      scene.tweens.add({
        targets: this, alpha: 0, duration: FADE_MS, delay: Math.max(0, lifespanMs - FADE_MS),
      })
    }
    this.lifespanTimer = scene.time.delayedCall(lifespanMs, () => this.destroy())

    scene.add.existing(this)
  }

  follow(x: number): void {
    this.x = x
  }

  destroy(fromScene?: boolean): void {
    if (this.destroying || !this.scene) return // já destruído
    this.destroying = true

    this.lifespanTimer?.remove(false)
    this.lifespanTimer = undefined
    this.scene.tweens?.killTweensOf(this)

    super.destroy(fromScene)
  }

  // Caixa centrada na origem; a cauda sai do meio da borda inferior.
  private drawBackground(graphics: Phaser.GameObjects.Graphics, width: number, height: number): void {
    const left = -width / 2
    const top = -height / 2
    const bottom = height / 2
    const tailHalf = TAIL_WIDTH / 2
    const tip = bottom + TAIL_HEIGHT

    graphics.fillStyle(Phaser.Display.Color.HexStringToColor(COLORS.textHi).color)
    graphics.lineStyle(STROKE_WIDTH, COLORS.panelStroke)
    graphics.fillRoundedRect(left, top, width, height, RADIUS)
    graphics.strokeRoundedRect(left, top, width, height, RADIUS)

    // A cauda cobre o traço da base; só os dois lados inclinados são contornados.
    graphics.fillTriangle(-tailHalf, bottom - STROKE_WIDTH, tailHalf, bottom - STROKE_WIDTH, 0, tip)
    graphics.lineBetween(-tailHalf, bottom, 0, tip)
    graphics.lineBetween(0, tip, tailHalf, bottom)
  }
}
