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
}

const PADDING_X = 20
const PADDING_Y = 8
const RADIUS = 8
const SHADOW_OFFSET = 3
const TWEEN_MS = 80
const MIN_LABEL_SCALE = 0.7 // abaixo disso o texto fica ilegível

export class Button extends Phaser.GameObjects.Container {
  private readonly variant: ButtonVariant
  private readonly onClick: () => void
  private readonly panel: Phaser.GameObjects.Graphics
  private readonly label: Phaser.GameObjects.Text
  private readonly keyEvent?: string
  private visualState: ButtonVisualState = 'idle'
  private scaleTween?: Phaser.Tweens.Tween

  constructor(scene: Phaser.Scene, x: number, y: number, label: string, opts: ButtonOpts) {
    super(scene, x, y)
    this.variant = opts.variant ?? 'secondary'
    this.onClick = opts.onClick

    this.panel = scene.add.graphics()
    const { text: color } = buttonColors(this.variant, this.visualState)
    this.label = scene.add.text(0, 0, label, textStyle(TYPE.button, { color })).setOrigin(0.5)
    this.add([this.panel, this.label])

    // Largura fixa: encolhe o label (nunca amplia) para caber dentro do painel.
    if (opts.width !== undefined) {
      const available = opts.width - PADDING_X * 2
      this.label.setScale(Math.max(MIN_LABEL_SCALE, Math.min(1, available / this.label.width)))
    }

    this.setSize(opts.width ?? this.label.width + PADDING_X * 2, this.label.height + PADDING_Y * 2)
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

  private redraw(): void {
    const { fill, stroke, text } = buttonColors(this.variant, this.visualState)
    this.label.setColor(text)
    this.panel.clear()

    const { width, height } = this
    const left = -width / 2
    const top = -height / 2

    if (fill !== null) {
      if (this.variant === 'primary') {
        this.panel.fillStyle(0x000000, 0.4)
        this.panel.fillRoundedRect(left, top + SHADOW_OFFSET, width, height, RADIUS)
      }
      this.panel.fillStyle(fill)
      this.panel.fillRoundedRect(left, top, width, height, RADIUS)
    }
    if (stroke !== null) {
      this.panel.lineStyle(2, stroke)
      this.panel.strokeRoundedRect(left, top, width, height, RADIUS)
    }
  }
}
