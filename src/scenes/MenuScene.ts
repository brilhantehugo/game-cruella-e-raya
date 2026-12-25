import Phaser from 'phaser'
import { KEYS, GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { gameState } from '../GameState'
import { SoundManager } from '../audio/SoundManager'
import { SettingsOverlay } from '../ui/SettingsOverlay'
import { Button } from '../ui/Button'
import { SceneTransition } from '../ui/SceneTransition'
import { COLORS } from '../ui/theme'
import { TYPE, textStyle } from '../ui/typography'

// Converte um token '#rrggbb' do tema para fills de Graphics.
const toNum = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color

export class MenuScene extends Phaser.Scene {
  constructor() { super(KEYS.MENU) }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.bg)

    // ── Starfield background ────────────────────────────────────────────
    const starGfx = this.add.graphics()
    const starData: { x: number; y: number; r: number; baseAlpha: number }[] = []
    for (let s = 0; s < 90; s++) {
      const x = Phaser.Math.Between(0, GAME_WIDTH)
      const y = Phaser.Math.Between(0, GAME_HEIGHT)
      const r = Phaser.Math.FloatBetween(0.5, 2)
      const a = Phaser.Math.FloatBetween(0.3, 0.9)
      starData.push({ x, y, r, baseAlpha: a })
    }
    // Redraw stars with a slow twinkle each frame
    let starT = 0
    this.events.on('update', (_: number, delta: number) => {
      starT += delta * 0.001
      starGfx.clear()
      starData.forEach((st, i) => {
        const a = Math.max(0, st.baseAlpha + Math.sin(starT * (1 + i % 4) + i) * 0.3)
        starGfx.fillStyle(toNum(COLORS.textHi), a)
        starGfx.fillCircle(st.x, st.y, st.r)
      })
    })

    // ── Decorative corner brackets ──────────────────────────────────────
    const frame = this.add.graphics()
    frame.lineStyle(2, COLORS.raya, 0.6)
    const bx = 12, by = 12, blen = 28
    // top-left
    frame.strokePoints([{ x: bx + blen, y: by }, { x: bx, y: by }, { x: bx, y: by + blen }], false)
    // top-right
    frame.strokePoints([{ x: GAME_WIDTH - bx - blen, y: by }, { x: GAME_WIDTH - bx, y: by }, { x: GAME_WIDTH - bx, y: by + blen }], false)
    // bottom-left
    frame.strokePoints([{ x: bx, y: GAME_HEIGHT - by - blen }, { x: bx, y: GAME_HEIGHT - by }, { x: bx + blen, y: GAME_HEIGHT - by }], false)
    // bottom-right
    frame.strokePoints([{ x: GAME_WIDTH - bx, y: GAME_HEIGHT - by - blen }, { x: GAME_WIDTH - bx, y: GAME_HEIGHT - by }, { x: GAME_WIDTH - bx - blen, y: GAME_HEIGHT - by }], false)

    // ── Horizontal rule lines ───────────────────────────────────────────
    const lineGfx = this.add.graphics()
    lineGfx.lineStyle(1, COLORS.raya, 0.25)
    lineGfx.strokeLineShape(new Phaser.Geom.Line(40, 155, GAME_WIDTH - 40, 155))
    lineGfx.strokeLineShape(new Phaser.Geom.Line(40, 400, GAME_WIDTH - 40, 400))

    // ── Floating bone decorations ───────────────────────────────────────
    const bonePositions = [
      { x: 160, y: 200 }, { x: 630, y: 200 },
      { x: 120, y: 330 }, { x: 675, y: 340 },
    ]
    bonePositions.forEach((pos, i) => {
      const bone = this.add.text(pos.x, pos.y, '🦴', textStyle(TYPE.body, { fontSize: '22px' })).setOrigin(0.5).setAlpha(0.35)
      this.tweens.add({
        targets: bone,
        y: pos.y - 10,
        duration: 1800 + i * 300,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: i * 200,
      })
    })

    // ── Paw print accents ───────────────────────────────────────────────
    const pawPositions = [
      { x: 55, y: 240 }, { x: 742, y: 240 },
      { x: 30, y: 340 }, { x: 769, y: 340 },
    ]
    pawPositions.forEach((pos, i) => {
      const paw = this.add.text(pos.x, pos.y, '🐾', textStyle(TYPE.body, { fontSize: i < 2 ? '28px' : '18px' }))
        .setOrigin(0.5).setAlpha(0.2)
      this.tweens.add({
        targets: paw,
        alpha: 0.45,
        duration: 1200 + i * 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: i * 300,
      })
    })

    // ── Hidrante decorativo (baixo-esquerda e baixo-direita) ─────────────
    const hydrantGfx = this.add.graphics()
    const drawHydrant = (hx: number) => {
      hydrantGfx.fillStyle(toNum(COLORS.danger), 0.3)
      hydrantGfx.fillRect(hx + 3, GAME_HEIGHT - 55, 10, 18)
      hydrantGfx.fillRect(hx, GAME_HEIGHT - 40, 16, 5)
      hydrantGfx.fillRect(hx + 5, GAME_HEIGHT - 60, 6, 7)
      hydrantGfx.fillStyle(toNum(COLORS.danger), 0.2)
      hydrantGfx.fillRect(hx - 3, GAME_HEIGHT - 50, 5, 5)
      hydrantGfx.fillRect(hx + 14, GAME_HEIGHT - 50, 5, 5)
    }
    drawHydrant(22)
    drawHydrant(GAME_WIDTH - 38)

    // ── Character sprites (with bob animation) ──────────────────────────
    // Cruella fica à esquerda, Raya à direita
    const cruellaSprite = this.add.sprite(72, 270, KEYS.CRUELLA, 0).setScale(4).setFlipX(false)
    const rayaSprite    = this.add.sprite(728, 270, KEYS.RAYA, 0).setScale(4).setFlipX(true)

    this.tweens.add({ targets: cruellaSprite, y: 262, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    this.tweens.add({ targets: rayaSprite,    y: 262, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 200 })

    // ── Glow halo behind title ──────────────────────────────────────────
    const haloGfx = this.add.graphics()
    haloGfx.fillStyle(COLORS.raya, 0.08)
    haloGfx.fillEllipse(GAME_WIDTH / 2, 120, 520, 90)

    // ── Title (floats) ──────────────────────────────────────────────────
    // Sem contorno branco grosso: ele fechava a abertura do "C" (lia-se ORUELLA).
    // Usamos uma sombra dura em pixel para dar peso sem fechar os glyphs.
    const title = this.add.text(GAME_WIDTH / 2, 120, 'CRUELLA & RAYA', textStyle(TYPE.title, {
      color: COLORS.rayaText,
      shadow: { offsetX: 0, offsetY: 4, color: '#0a0a1a', fill: true, stroke: false, blur: 0 },
    })).setOrigin(0.5)

    this.tweens.add({
      targets: [title, haloGfx],
      y: '-=10',
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    this.add.text(GAME_WIDTH / 2, 185, 'Aventura no Bairro',
      textStyle(TYPE.h2, { color: COLORS.textMid })).setOrigin(0.5)

    // ── Version / subtitle tag ──────────────────────────────────────────
    this.add.text(GAME_WIDTH / 2, 209, '— uma história de coragem e latidos —',
      textStyle(TYPE.small, { color: COLORS.textFaint })).setOrigin(0.5)

    // ── Settings overlay (depth próprio: fica acima dos botões) ──────────
    const settingsOverlay = new SettingsOverlay(this)

    // ── Navigation ──────────────────────────────────────────────────────
    // Trava contra segundo input durante o fade (evita iniciar duas cenas).
    let leaving = false
    const goTo = (key: string, data?: object) => () => {
      if (leaving) return
      leaving = true
      SceneTransition.fadeTo(this, key, data)
    }

    // Cada Button registra (e remove) a própria tecla.
    new Button(this, GAME_WIDTH / 2, 254, 'JOGAR', {
      variant: 'primary', key: 'ENTER', width: 240, onClick: goTo(KEYS.INTRO_CRAWL),
    })

    // Grade 3×2 entre os dois sprites
    const entries = [
      { key: 'G', label: 'Galeria',       onClick: goTo(KEYS.GALLERY) },
      { key: 'H', label: 'Como Jogar',    onClick: goTo(KEYS.HOW_TO_PLAY) },
      { key: 'A', label: 'Habilidades',   onClick: goTo(KEYS.ABILITIES, { from: KEYS.MENU }) },
      { key: 'I', label: 'Personagens',   onClick: goTo(KEYS.ENEMY_INFO) },
      { key: 'P', label: 'Trocar Perfil', onClick: goTo(KEYS.PROFILE_SELECT) },
      { key: 'C', label: 'Conquistas',    onClick: goTo('AchievementsScene') },
    ]
    const colW = 172, gap = 10
    entries.forEach(({ key, label, onClick }, i) => {
      const x = GAME_WIDTH / 2 + (i % 3 - 1) * (colW + gap)
      const y = 308 + Math.floor(i / 3) * 48
      new Button(this, x, y, label, { variant: 'secondary', key, keyCap: key, width: colW, onClick })
    })

    new Button(this, GAME_WIDTH / 2, 423, 'S · Configurações', {
      variant: 'text',
      key: 'S',
      onClick: () => { if (!settingsOverlay.isVisible()) settingsOverlay.show() },
    })

    // ── Overlay / mute keys ─────────────────────────────────────────────
    const kb = this.input.keyboard!
    const onEsc = () => { if (settingsOverlay.isVisible()) settingsOverlay.hide() }
    const onM   = () => {
      SoundManager.setMuted(!gameState.muted)
      if (settingsOverlay.isVisible()) settingsOverlay.show() // refresh mute label
    }

    kb.on('keydown-ESC', onEsc)
    kb.on('keydown-M',   onM)

    this.events.once('shutdown', () => {
      kb.off('keydown-ESC', onEsc)
      kb.off('keydown-M',   onM)
      SoundManager.stopBgm()
    })

    // ── Procedural BGM ──────────────────────────────────────────────────
    SoundManager.playProceduralBgm('menu')

  }
}
