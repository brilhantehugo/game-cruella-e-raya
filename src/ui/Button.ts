// Componente Button (spec §5.4): painel + label, estados hover/press/disabled e tecla opcional.
import Phaser from 'phaser'
import { gameState } from '../GameState'
import { buttonColors, buttonScale, type ButtonVariant, type ButtonVisualState } from './ButtonState'
import { TYPE, textStyle } from './typography'

interface ButtonOpts {
  variant?: ButtonVariant
  key?: string          // ex.: 'ENTER'
  onClick: () => void
  width?: number        // largura fixa; sem ela, ajusta ao label
  keyCap?: string       // letra em "keycap" à esquerda (ex.: 'G'); desambigua o C de Pixelify Sans
}

const PADDING_X = 20
const PADDING_Y = 8
const RADIUS = 8
const SHADOW_OFFSET = 3
const TWEEN_MS = 80
const MIN_LABEL_SCALE = 0.7 // abaixo disso o texto fica ilegível
// Keycap (chip da tecla de atalho) ──────────────────────────────────────────
const CAP_SIZE = 24
const CAP_RADIUS = 5
const CAP_GAP = 12

export class Button extends Phaser.GameObjects.Container {
  private readonly variant: ButtonVariant
  private readonly onClick: () => void
  private readonly panel: Phaser.GameObjects.Graphics
  private readonly label: Phaser.GameObjects.Text
  private readonly keyCap?: string
  private readonly keyCapText?: Phaser.GameObjects.Text
  private readonly keyEvent?: string
  private visualState: ButtonVisualState = 'idle'
  private scaleTween?: Phaser.Tweens.Tween

  constructor(scene: Phaser.Scene, x: number, y: number, label: string, opts: ButtonOpts) {
    super(scene, x, y)
    this.variant = opts.variant ?? 'secondary'
    this.onClick = opts.onClick

    this.keyCap = opts.keyCap
    this.panel = scene.add.graphics()
    const { text: color } = buttonColors(this.variant, this.visualState)
    this.label = scene.add.text(0, 0, label, textStyle(TYPE.button, { color }))
      .setOrigin(this.keyCap ? 0 : 0.5, 0.5)
    this.add([this.panel, this.label])

    if (this.keyCap) {
      // Chip da tecla: letra sempre legível, independente do glyph da fonte.
      this.keyCapText = scene.add.text(0, 0, this.keyCap, textStyle(TYPE.button, { color }))
        .setOrigin(0.5)
      this.add(this.keyCapText)
    }

    // Largura fixa: encolhe o label (nunca amplia) para caber dentro do painel.
    if (opts.width !== undefined) {
      const reserved = this.keyCap ? PADDING_X * 2 + CAP_SIZE + CAP_GAP : PADDING_X * 2
      const available = opts.width - reserved
      this.label.setScale(Math.max(MIN_LABEL_SCALE, Math.min(1, available / this.label.width)))
    }

    this.setSize(opts.width ?? this.label.width + PADDING_X * 2, this.label.height + PADDING_Y * 2)
    this.layoutContents()
    this.setInteractive({ useHandCursor: true })
    this.on('pointerover', this.handleOver)
    this.on('pointerout', this.handleOut)
    this.on('pointerdown', this.handleDown)
    this.on('pointerup', this.handleUp)

    if (opts.key) {
      this.keyEvent = `keydown-${opts.key.toUpperCase()}`
      scene.input.keyboard?.on(this.keyEvent, this.handleKey)
    }

    this.redraw()
    scene.add.existing(this)
  }

  setEnabled(enabled: boolean): this {
    if (this.input) this.input.cursor = enabled ? 'pointer' : 'default'
    this.applyState(enabled ? 'idle' : 'disabled')
    return this
  }

  destroy(fromScene?: boolean): void {
    if (!this.scene) return // já destruído

    this.off('pointerover', this.handleOver)
    this.off('pointerout', this.handleOut)
    this.off('pointerdown', this.handleDown)
    this.off('pointerup', this.handleUp)
    // Remove só o nosso handler: outros listeners da mesma tecla continuam.
    if (this.keyEvent) this.scene.input.keyboard?.off(this.keyEvent, this.handleKey)
    this.scene.tweens.killTweensOf(this)

    super.destroy(fromScene)
  }

  private handleOver = (): void => this.handlePointer('hover')
  private handleOut = (): void => this.handlePointer('idle')
  private handleDown = (): void => this.handlePointer('press')

  private handleUp = (): void => {
    // Só conta como clique se o press começou neste botão.
    if (this.visualState !== 'press') return
    this.applyState('hover')
    this.onClick()
  }

  private handleKey = (): void => {
    if (this.visualState !== 'disabled') this.onClick()
  }

  private handlePointer(state: ButtonVisualState): void {
    if (this.visualState !== 'disabled') this.applyState(state)
  }

  private applyState(state: ButtonVisualState): void {
    this.visualState = state
    this.redraw()

    const scale = buttonScale(state)
    this.scaleTween?.stop() // só o nosso; não interrompe tweens de entrada da cena
    if (gameState.reducedMotion) {
      this.setScale(scale)
    } else {
      this.scaleTween = this.scene.tweens.add({
        targets: this, scaleX: scale, scaleY: scale, duration: TWEEN_MS,
      })
    }
  }

  // Posiciona label (e keycap) dentro do container de largura fixa.
  private layoutContents(): void {
    const left = -this.width / 2
    if (this.keyCap && this.keyCapText) {
      this.keyCapText.setPosition(left + PADDING_X + CAP_SIZE / 2, 0)
      this.label.setPosition(left + PADDING_X + CAP_SIZE + CAP_GAP, 0)
    } else {
      this.label.setPosition(0, 0)
    }
  }

  private redraw(): void {
    const { fill, stroke, text } = buttonColors(this.variant, this.visualState)
    this.label.setColor(text)
    this.keyCapText?.setColor(text)
    this.panel.clear()

    const { width, height } = this
    const left = -width / 2
    const top = -height / 2

    if (fill !== null) {
      const shadowAlpha = this.variant === 'primary' ? 0.4 : 0.28
      this.panel.fillStyle(0x000000, shadowAlpha)
      this.panel.fillRoundedRect(left, top + SHADOW_OFFSET, width, height, RADIUS)
      this.panel.fillStyle(fill)
      this.panel.fillRoundedRect(left, top, width, height, RADIUS)
    }
    if (stroke !== null) {
      this.panel.lineStyle(2, stroke)
      this.panel.strokeRoundedRect(left, top, width, height, RADIUS)
    }

    // Chip da tecla de atalho ────────────────────────────────────────────────
    if (this.keyCap && stroke !== null) {
      const capX = left + PADDING_X
      const capY = -CAP_SIZE / 2
      this.panel.fillStyle(0x000000, 0.35)
      this.panel.fillRoundedRect(capX, capY, CAP_SIZE, CAP_SIZE, CAP_RADIUS)
      this.panel.lineStyle(1, stroke)
      this.panel.strokeRoundedRect(capX, capY, CAP_SIZE, CAP_SIZE, CAP_RADIUS)
    }
  }
}
