import Phaser from 'phaser'
import { KEYS, GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { SettingsOverlay } from '../ui/SettingsOverlay'
import { Button } from '../ui/Button'
import { COLORS } from '../ui/theme'
import { TYPE, textStyle } from '../ui/typography'

// Converte um token '#rrggbb' do tema para fills de Graphics.
const toNum = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color

// Cabe dentro do SettingsOverlay (500×320), que o cobre por inteiro quando aberto.
const PANEL_W = GAME_WIDTH * 0.55
const PANEL_H = 320
const PANEL_RADIUS = 12
const BUTTON_W = 240

export class PauseScene extends Phaser.Scene {
  constructor() { super(KEYS.PAUSE) }

  create(): void {
    const cx = GAME_WIDTH / 2
    const cy = GAME_HEIGHT / 2

    // ── Fundo escurecido + painel ────────────────────────────────────────
    this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, toNum(COLORS.bgDark), 0.6)

    const panel = this.add.graphics()
    panel.fillStyle(COLORS.panel, 0.95)
    panel.fillRoundedRect(cx - PANEL_W / 2, cy - PANEL_H / 2, PANEL_W, PANEL_H, PANEL_RADIUS)
    panel.lineStyle(2, COLORS.panelStroke)
    panel.strokeRoundedRect(cx - PANEL_W / 2, cy - PANEL_H / 2, PANEL_W, PANEL_H, PANEL_RADIUS)

    this.add.text(cx, cy - 128, 'PAUSADO',
      textStyle(TYPE.h1, { color: COLORS.textHi })).setOrigin(0.5)

    const controls = [
      '← → Mover',
      'ESPAÇO Pular (segurar = mais alto)',
      'SHIFT Habilidade especial',
      'TAB Trocar cachorra',
    ]
    controls.forEach((line, i) => {
      this.add.text(cx, cy - 88 + i * 22, line,
        textStyle(TYPE.body, { color: COLORS.textMid })).setOrigin(0.5)
    })

    this.add.text(cx, cy + 138, 'ESC — continuar   M — menu   S — config',
      textStyle(TYPE.small, { color: COLORS.accent })).setOrigin(0.5)

    // ── Settings overlay ─────────────────────────────────────────────────
    const settingsOverlay = new SettingsOverlay(this)

    const onEsc = () => {
      if (settingsOverlay.isVisible()) { settingsOverlay.hide(); return }
      this.scene.resume(KEYS.GAME)
      this.scene.stop()
    }

    const onMenu = () => {
      if (settingsOverlay.isVisible()) return
      this.scene.stop(KEYS.GAME)
      this.scene.stop(KEYS.UI)
      this.scene.stop()
      this.scene.start(KEYS.MENU)
    }

    const onS = () => { if (!settingsOverlay.isVisible()) settingsOverlay.show() }

    // ── Ações ────────────────────────────────────────────────────────────
    // Cada Button registra (e remove) a própria tecla.
    new Button(this, cx, cy + 20, 'Continuar', {
      variant: 'primary', key: 'ESC', width: BUTTON_W, onClick: onEsc,
    })
    new Button(this, cx, cy + 66, 'Menu', {
      variant: 'secondary', key: 'M', width: BUTTON_W, onClick: onMenu,
    })
    new Button(this, cx, cy + 106, 'Configurações', {
      variant: 'text', key: 'S', width: BUTTON_W, onClick: onS,
    })
  }
}
