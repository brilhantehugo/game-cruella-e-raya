import Phaser from 'phaser'
import { FONTS } from '../ui/typography'
import { KEYS, GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { gameState, DogType } from '../GameState'
import { SoundManager } from '../audio/SoundManager'
import { ensureDogAnims } from '../entities/dogAnimations'
import { abilityCardsFor, AbilityCard } from '../data/characterAbilities'

interface DogMeta { key: string; name: string; color: number; hex: string; scale: number }

const DOGS: Record<DogType, DogMeta> = {
  raya:    { key: KEYS.RAYA,    name: 'RAYA',    color: 0xff8888, hex: '#ff8888', scale: 1.8 },
  cruella: { key: KEYS.CRUELLA, name: 'CRUELLA', color: 0xaaaaff, hex: '#aaaaff', scale: 2.6 },
}

const CARD_W = 236
const CARD_H = 320
const CARD_GAP = 16
const PREVIEW_H = 108

export class AbilitiesScene extends Phaser.Scene {
  private _selected: DogType = 'raya'
  private _from: string = KEYS.MENU
  private _cardLayer: Phaser.GameObjects.GameObject[] = []
  private _pillGfx: Record<DogType, Phaser.GameObjects.Graphics> = {} as never

  constructor() { super(KEYS.ABILITIES) }

  init(data: { from?: string }): void {
    this._from = data?.from ?? KEYS.MENU
    this._selected = gameState.activeDog ?? 'raya'
  }

  create(): void {
    ensureDogAnims(this)
    this.cameras.main.setBackgroundColor('#0a0a1a')
    const cx = GAME_WIDTH / 2

    // Título
    this.add.text(cx, 26, 'HABILIDADES', {
      fontSize: '24px', color: '#ff6b6b', fontFamily: FONTS.main,
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5)

    const rule = this.add.graphics()
    rule.lineStyle(1, 0xff6b6b, 0.2)
    rule.strokeLineShape(new Phaser.Geom.Line(40, 48, GAME_WIDTH - 40, 48))

    // Pílulas de personagem (retrato + nome)
    this._buildPill('raya',    cx - 95, 74)
    this._buildPill('cruella', cx + 95, 74)

    // Cards da cachorra selecionada
    this._renderCards()

    // Voltar
    const back = this.add.text(cx, GAME_HEIGHT - 16, '[ ESC — VOLTAR ]', {
      fontSize: '13px', color: '#aaaaff',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    const goBack = () => { SoundManager.play('swap'); this.scene.start(this._from) }
    back.on('pointerdown', goBack)
    this.input.keyboard!.once('keydown-ESC', goBack)
    this.input.keyboard!.once('keydown-BACKSPACE', goBack)
  }

  private _buildPill(dog: DogType, x: number, y: number): void {
    const meta = DOGS[dog]
    const w = 150, h = 40
    const g = this.add.graphics()
    this._pillGfx[dog] = g
    this._paintPill(dog)

    // retrato (sprite em miniatura)
    this.add.sprite(x - w / 2 + 24, y, meta.key, 0).setScale(1.1)
    // nome
    this.add.text(x - w / 2 + 48, y, meta.name, {
      fontSize: '15px', color: meta.hex, fontFamily: FONTS.main,
    }).setOrigin(0, 0.5)

    const hit = this.add.rectangle(x, y, w, h, 0, 0).setInteractive({ useHandCursor: true })
    hit.on('pointerdown', () => {
      if (this._selected === dog) return
      this._selected = dog
      SoundManager.play('swap')
      this._paintPill('raya'); this._paintPill('cruella')
      this._renderCards()
    })
  }

  private _paintPill(dog: DogType): void {
    const meta = DOGS[dog]
    const g = this._pillGfx[dog]
    const x = dog === 'raya' ? GAME_WIDTH / 2 - 95 : GAME_WIDTH / 2 + 95
    const y = 74, w = 150, h = 40
    const on = this._selected === dog
    g.clear()
    g.fillStyle(on ? 0x141432 : 0x0a0a18, 1)
    g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 20)
    g.lineStyle(on ? 2 : 1, on ? meta.color : 0x333355, on ? 1 : 0.8)
    g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 20)
  }

  private _renderCards(): void {
    this._cardLayer.forEach(o => o.destroy())
    this._cardLayer = []

    const meta = DOGS[this._selected]
    const cards = abilityCardsFor(this._selected)
    const totalW = cards.length * CARD_W + (cards.length - 1) * CARD_GAP
    const startX = (GAME_WIDTH - totalW) / 2
    const top = 102

    cards.forEach((card, i) => {
      const x = startX + i * (CARD_W + CARD_GAP)
      this._buildCard(card, meta, x, top)
    })
  }

  private _buildCard(card: AbilityCard, meta: DogMeta, x: number, top: number): void {
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this._cardLayer.push(o); return o }
    const cx = x + CARD_W / 2

    // Fundo do card
    const bg = add(this.add.graphics())
    bg.fillStyle(0x111124, 1)
    bg.fillRoundedRect(x, top, CARD_W, CARD_H, 12)
    bg.lineStyle(1, 0x333355, 0.9)
    bg.strokeRoundedRect(x, top, CARD_W, CARD_H, 12)

    // Palco de preview
    const stageBottom = top + PREVIEW_H
    const stage = add(this.add.graphics())
    stage.fillStyle(0x08080f, 1)
    stage.fillRoundedRect(x + 1, top + 1, CARD_W - 2, PREVIEW_H, 11)
    stage.lineStyle(2, meta.color, 0.4)
    stage.strokeLineShape(new Phaser.Geom.Line(x + 18, stageBottom - 12, x + CARD_W - 18, stageBottom - 12))

    // Efeito do Especial atrás do sprite
    if (card.special === 'aura') {
      const aura = add(this.add.graphics())
      aura.fillStyle(meta.color, 0.18)
      aura.fillCircle(cx, stageBottom - 34, 26)
      this.tweens.add({ targets: aura, alpha: 0.3, scaleX: 1.25, scaleY: 1.25, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    }

    // Sprite animado (loop forçado)
    const spr = add(this.add.sprite(cx, stageBottom - 20, meta.key, 0).setOrigin(0.5, 1).setScale(meta.scale))
    spr.play({ key: card.animKey, repeat: -1 })
    if (card.special === 'swapFlash') {
      this.tweens.add({ targets: spr, alpha: 0.4, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    }

    // Rótulo do slot
    add(this.add.text(x + 14, stageBottom + 10, card.slot.toUpperCase(), {
      fontSize: '10px', color: '#8888aa', fontFamily: FONTS.main,
    }))
    // Nome
    add(this.add.text(x + 14, stageBottom + 26, card.name, {
      fontSize: '16px', color: meta.hex, fontFamily: FONTS.main,
    }))
    // Descrição
    add(this.add.text(x + 14, stageBottom + 50, card.desc, {
      fontSize: '12px', color: '#cccccc', wordWrap: { width: CARD_W - 28 }, lineSpacing: 3,
    }))
    // Atributos (rodapé)
    const attrY = top + CARD_H - 26
    const sep = add(this.add.graphics())
    sep.lineStyle(1, 0x333355, 0.6)
    sep.strokeLineShape(new Phaser.Geom.Line(x + 14, attrY - 8, x + CARD_W - 14, attrY - 8))
    add(this.add.text(x + 14, attrY, card.attrs.join('   ·   '), {
      fontSize: '11px', color: '#99aacc',
    }))
  }
}
