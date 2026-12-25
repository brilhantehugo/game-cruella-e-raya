import Phaser from 'phaser'
import { GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { COLORS } from './theme'
import { FONTS } from './typography'

// Converte um token '#rrggbb' do tema para fills de Graphics.
const toNum = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color

export interface ScreenChromeOpts {
  /** Título centralizado no topo. */
  title: string
  /** Subtítulo opcional logo abaixo do título. */
  subtitle?: string
  /** Cor do título ('#rrggbb'). Padrão: COLORS.accent. */
  titleColor?: string
  /** Cor dos cantos/divisores (0xRRGGBB). Padrão: COLORS.raya. */
  accent?: number
  /** Texto da dica no rodapé. Padrão: '[ ESC — VOLTAR ]'. */
  hint?: string
  /** Se definido, liga ESC/BACKSPACE/clique na dica e limpa no shutdown. */
  onBack?: () => void
  /** Campo de estrelas de fundo (estático). Padrão: true. */
  stars?: boolean
  /** Divisor horizontal acima da dica do rodapé. Padrão: true. Desligue em
   *  telas densas cujo conteúdo chega perto do rodapé. */
  footerRule?: boolean
}

export interface ScreenChrome {
  /** Y sugerido para o conteúdo começar (abaixo do divisor do cabeçalho). */
  contentTop: number
  title: Phaser.GameObjects.Text
  hintText: Phaser.GameObjects.Text
}

/**
 * Desenha a moldura padrão das telas de menu/informação para dar coesão visual
 * (mesma linguagem do menu principal): fundo, campo de estrelas, cantos
 * decorados, cabeçalho com título + divisor e rodapé com dica.
 *
 * Mantém a identidade de cada tela via `titleColor`; a moldura em si é igual
 * em todas. Chame no início do `create()` e posicione o conteúdo a partir de
 * `contentTop`.
 */
/**
 * Só o pano de fundo coeso: cor de fundo + estrelas estáticas + cantos
 * decorados. Para telas com cabeçalho próprio (abas, barra de progresso) que
 * ainda assim devem compartilhar a moldura.
 */
export function drawScreenBackdrop(
  scene: Phaser.Scene,
  opts: { accent?: number; stars?: boolean } = {},
): void {
  const accent = opts.accent ?? COLORS.raya
  scene.cameras.main.setBackgroundColor(COLORS.bg)

  if (opts.stars !== false) {
    const stars = scene.add.graphics()
    for (let i = 0; i < 60; i++) {
      stars.fillStyle(toNum(COLORS.textHi), Phaser.Math.FloatBetween(0.05, 0.18))
      stars.fillCircle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.FloatBetween(0.5, 1.5),
      )
    }
  }

  const frame = scene.add.graphics()
  frame.lineStyle(2, accent, 0.5)
  const bx = 10, by = 10, bl = 24
  frame.strokePoints([{ x: bx + bl, y: by }, { x: bx, y: by }, { x: bx, y: by + bl }], false)
  frame.strokePoints([{ x: GAME_WIDTH - bx - bl, y: by }, { x: GAME_WIDTH - bx, y: by }, { x: GAME_WIDTH - bx, y: by + bl }], false)
  frame.strokePoints([{ x: bx, y: GAME_HEIGHT - by - bl }, { x: bx, y: GAME_HEIGHT - by }, { x: bx + bl, y: GAME_HEIGHT - by }], false)
  frame.strokePoints([{ x: GAME_WIDTH - bx, y: GAME_HEIGHT - by - bl }, { x: GAME_WIDTH - bx, y: GAME_HEIGHT - by }, { x: GAME_WIDTH - bx - bl, y: GAME_HEIGHT - by }], false)
}

export function drawScreenChrome(scene: Phaser.Scene, opts: ScreenChromeOpts): ScreenChrome {
  const cx = GAME_WIDTH / 2
  const accent = opts.accent ?? COLORS.raya
  const titleColor = opts.titleColor ?? COLORS.accent

  drawScreenBackdrop(scene, { accent, stars: opts.stars })

  // Cabeçalho: título + (subtítulo) + divisor.
  const title = scene.add.text(cx, 20, opts.title, {
    fontFamily: FONTS.main, fontSize: '24px', color: titleColor,
    shadow: { offsetX: 0, offsetY: 3, color: COLORS.bgDark, fill: true, stroke: false, blur: 0 },
  }).setOrigin(0.5, 0)

  let headerBottom = 52
  if (opts.subtitle) {
    scene.add.text(cx, 48, opts.subtitle, {
      fontFamily: FONTS.main, fontSize: '12px', color: COLORS.textLo,
    }).setOrigin(0.5, 0)
    headerBottom = 68
  }
  const headRule = scene.add.graphics()
  headRule.lineStyle(1, accent, 0.25)
  headRule.strokeLineShape(new Phaser.Geom.Line(40, headerBottom, GAME_WIDTH - 40, headerBottom))

  // Rodapé: divisor + dica pulsante.
  if (opts.footerRule !== false) {
    const footRule = scene.add.graphics()
    footRule.lineStyle(1, accent, 0.25)
    footRule.strokeLineShape(new Phaser.Geom.Line(40, GAME_HEIGHT - 34, GAME_WIDTH - 40, GAME_HEIGHT - 34))
  }

  const hintText = scene.add.text(cx, GAME_HEIGHT - 20, opts.hint ?? '[ ESC — VOLTAR ]', {
    fontFamily: FONTS.main, fontSize: '12px', color: COLORS.textMid,
  }).setOrigin(0.5)
  scene.tweens.add({ targets: hintText, alpha: 0.45, duration: 750, yoyo: true, repeat: -1 })

  if (opts.onBack) {
    const onBack = opts.onBack
    hintText.setInteractive({ useHandCursor: true }).on('pointerdown', onBack)
    const kb = scene.input.keyboard!
    kb.on('keydown-ESC', onBack)
    kb.on('keydown-BACKSPACE', onBack)
    scene.events.once('shutdown', () => {
      kb.off('keydown-ESC', onBack)
      kb.off('keydown-BACKSPACE', onBack)
    })
  }

  return { contentTop: headerBottom + 10, title, hintText }
}
