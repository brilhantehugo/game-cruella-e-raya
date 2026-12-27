import Phaser from 'phaser'
import { FONTS } from './typography'
import { GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { gameState } from '../GameState'
import { SoundManager } from '../audio/SoundManager'
import { saveSettings } from '../storage/SettingsStorage'
import { sliderValueFromX } from './slider'

export class SettingsOverlay {
  private _container: Phaser.GameObjects.Container
  private _reduceBtn: Phaser.GameObjects.Text
  private _shakeBtn: Phaser.GameObjects.Text
  private _contrastBtn: Phaser.GameObjects.Text
  private _refreshers: Array<() => void> = []
  // Slider cujo knob está sendo arrastado no momento (null = nenhum).
  private _activeApply: ((pointerX: number) => void) | null = null

  constructor(scene: Phaser.Scene) {
    const cx = GAME_WIDTH / 2   // 400
    const cy = GAME_HEIGHT / 2  // 225
    const w = 520, h = 384
    const px = cx - w / 2       // left edge = 140
    const py = cy - h / 2       // top edge = 45

    const objects: Phaser.GameObjects.GameObject[] = []

    // 1. Background panel — blocks underlying scene clicks
    const bg = scene.add.rectangle(cx, cy, w, h, 0x000000, 0.86)
      .setStrokeStyle(1, 0x888888)
      .setInteractive()
    objects.push(bg)

    // 2. Title
    objects.push(scene.add.text(cx, py + 18, '⚙ CONFIGURAÇÕES', {
      fontSize: '18px', color: '#ffffff', fontFamily: FONTS.main,
    }).setOrigin(0.5, 0))

    // 3. Sliders de volume
    this._makeSlider(scene, 'Música', px + 24, py + 56,
      () => gameState.musicMuted ? 0 : gameState.musicVolume,
      (v) => {
        SoundManager.setMusicVolume(v)
        if (v === 0 && !gameState.musicMuted) SoundManager.setMusicMuted(true)
        else if (v > 0 && gameState.musicMuted) SoundManager.setMusicMuted(false)
      }, objects)

    this._makeSlider(scene, 'Efeitos', px + 24, py + 88,
      () => gameState.sfxMuted ? 0 : gameState.sfxVolume,
      (v) => {
        SoundManager.setSfxVolume(v)
        if (v === 0 && !gameState.sfxMuted) SoundManager.setSfxMuted(true)
        else if (v > 0 && gameState.sfxMuted) SoundManager.setSfxMuted(false)
      }, objects)

    // 4. Toggle — reduzir movimento
    this._reduceBtn = scene.add.text(px + 24, py + 124, this._reduceLabel(), {
      fontSize: '15px', color: this._reduceColor(),
    }).setInteractive({ useHandCursor: true })
    this._reduceBtn.on('pointerdown', () => {
      gameState.reducedMotion = !gameState.reducedMotion
      this._reduceBtn.setText(this._reduceLabel()).setColor(this._reduceColor())
      saveSettings()
    })
    objects.push(this._reduceBtn)

    // 4b. Toggle — screen shake (independente de reduzir movimento)
    this._shakeBtn = scene.add.text(px + 24, py + 148, this._shakeLabel(), {
      fontSize: '15px', color: this._shakeColor(),
    }).setInteractive({ useHandCursor: true })
    this._shakeBtn.on('pointerdown', () => {
      gameState.screenShake = !gameState.screenShake
      this._shakeBtn.setText(this._shakeLabel()).setColor(this._shakeColor())
      saveSettings()
    })
    objects.push(this._shakeBtn)

    // 4c. Toggle — alto-contraste (acessibilidade: clareia o Mundo 3 + contorna inimigos)
    this._contrastBtn = scene.add.text(px + 24, py + 172, this._contrastLabel(), {
      fontSize: '15px', color: this._contrastColor(),
    }).setInteractive({ useHandCursor: true })
    this._contrastBtn.on('pointerdown', () => {
      gameState.highContrast = !gameState.highContrast
      this._contrastBtn.setText(this._contrastLabel()).setColor(this._contrastColor())
      saveSettings()
    })
    objects.push(this._contrastBtn)

    // 5. Separator
    const sep = scene.add.graphics()
    sep.lineStyle(1, 0x555555, 1)
    sep.lineBetween(px + 24, py + 202, cx + w / 2 - 24, py + 202)
    objects.push(sep)

    // 6. Controls section
    objects.push(scene.add.text(px + 24, py + 212, 'CONTROLES', {
      fontSize: '13px', color: '#aaaaaa',
    }))
    const CONTROL_LINES = [
      '← →       Mover',
      'ESPAÇO    Pular',
      'SHIFT     Habilidade da Raya',
      'TAB       Trocar personagem',
      'ESC       Pausar / Fechar',
      'M         Silenciar tudo',
    ]
    CONTROL_LINES.forEach((line, i) =>
      objects.push(scene.add.text(px + 24, py + 230 + i * 18, line, {
        fontSize: '12px', color: '#cccccc',
      }))
    )

    // 7. Close button
    const closeBtn = scene.add.text(cx, cy + h / 2 - 20, '[ ESC — FECHAR ]', {
      fontSize: '13px', color: '#aaaaff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    closeBtn.on('pointerdown', () => this.hide())
    objects.push(closeBtn)

    // Drag global dos sliders (só enquanto um knob está "pego" e o overlay visível)
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this._activeApply && this.isVisible()) this._activeApply(p.x)
    })
    scene.input.on('pointerup', () => { this._activeApply = null })

    // Assemble container — hidden by default
    this._container = scene.add.container(0, 0, objects)
    // Note: setScrollFactor(0) on a Container is a no-op in Phaser 3 — it does not
    // propagate to children. Both host scenes (MenuScene, PauseScene) use fixed cameras,
    // so this is safe. If reused in a scrolling scene, set scrollFactor on each child.
    this._container.setDepth(50).setScrollFactor(0).setVisible(false)
  }

  /** Cria uma linha de slider (label + trilho + knob + valor %) e registra seu refresh. */
  private _makeSlider(
    scene: Phaser.Scene,
    label: string,
    labelX: number,
    rowY: number,
    get: () => number,
    set: (v: number) => void,
    objects: Phaser.GameObjects.GameObject[],
  ): void {
    const TRACK_X0 = labelX + 118
    const TRACK_W = 150
    const trackY = rowY + 9

    objects.push(scene.add.text(labelX, rowY, label, { fontSize: '14px', color: '#dddddd' }))

    const trackBg = scene.add.rectangle(TRACK_X0, trackY, TRACK_W, 6, 0x444444).setOrigin(0, 0.5)
    const fill = scene.add.rectangle(TRACK_X0, trackY, TRACK_W * get(), 6, 0x88ffaa).setOrigin(0, 0.5)
    const knob = scene.add.circle(TRACK_X0 + TRACK_W * get(), trackY, 8, 0xffffff).setStrokeStyle(2, 0x333333)
    const valTxt = scene.add.text(TRACK_X0 + TRACK_W + 16, rowY, `${Math.round(get() * 100)}%`, {
      fontSize: '13px', color: '#aaaaaa',
    })

    const refresh = () => {
      const v = get()
      fill.setSize(TRACK_W * v, 6)
      knob.x = TRACK_X0 + TRACK_W * v
      valTxt.setText(`${Math.round(v * 100)}%`)
    }
    const apply = (pointerX: number) => {
      set(sliderValueFromX(pointerX, TRACK_X0, TRACK_W))
      refresh()
      saveSettings()
    }

    // Área de toque generosa (altura 24) sobre o trilho
    const hit = scene.add.rectangle(TRACK_X0, trackY, TRACK_W, 24, 0x000000, 0)
      .setOrigin(0, 0.5)
      .setInteractive({ useHandCursor: true })
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => { this._activeApply = apply; apply(p.x) })

    objects.push(trackBg, fill, knob, valTxt, hit)
    this._refreshers.push(refresh)
  }

  private _reduceLabel(): string {
    return gameState.reducedMotion ? '♿  Reduzir movimento: ATIVADO' : '♿  Reduzir movimento: DESLIGADO'
  }
  private _reduceColor(): string {
    return gameState.reducedMotion ? '#88ffaa' : '#888888'
  }

  private _shakeLabel(): string {
    return gameState.screenShake ? '📳  Tremor de tela: ATIVADO' : '📳  Tremor de tela: DESLIGADO'
  }
  private _shakeColor(): string {
    return gameState.screenShake ? '#88ffaa' : '#888888'
  }

  private _contrastLabel(): string {
    return gameState.highContrast ? '🔆  Alto-contraste: ATIVADO' : '🔆  Alto-contraste: DESLIGADO'
  }
  private _contrastColor(): string {
    return gameState.highContrast ? '#88ffaa' : '#888888'
  }

  /** Refreshes all controls to current state, then shows the overlay. */
  show(): void {
    this._refreshers.forEach(fn => fn())
    this._reduceBtn.setText(this._reduceLabel()).setColor(this._reduceColor())
    this._shakeBtn.setText(this._shakeLabel()).setColor(this._shakeColor())
    this._contrastBtn.setText(this._contrastLabel()).setColor(this._contrastColor())
    this._container.setVisible(true)
  }

  hide(): void {
    this._activeApply = null
    this._container.setVisible(false)
  }

  isVisible(): boolean { return this._container.visible }
}
