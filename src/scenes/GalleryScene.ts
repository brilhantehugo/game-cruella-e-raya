import Phaser from 'phaser'
import { FONTS } from '../ui/typography'
import { KEYS, GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { profileManager } from '../storage/ProfileManager'
import { ALL_LEVELS } from '../levels'
import { levelsWithGoldenBones } from '../systems/LevelScoring'

export class GalleryScene extends Phaser.Scene {
  constructor() { super(KEYS.GALLERY) }

  create(): void {
    this.cameras.main.setBackgroundColor('#0a0a1a')

    const cx = GAME_WIDTH / 2

    this.add.text(cx, 28, 'GALERIA DE OSSOS DOURADOS', {
      fontSize: '26px', color: '#ffd700', fontFamily: FONTS.main,
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5)

    this.add.rectangle(cx, 52, GAME_WIDTH - 60, 1, 0x443300)

    // ── Ossos dourados por mundo (lidos do perfil ativo) ───────────────────────
    const profile = profileManager.getActive()
    let totalCollected = 0
    let totalBones = 0

    ;['0', '1', '2', '3'].forEach((worldId, wi) => {
      const y = 64 + wi * 24
      this.add.text(40, y, `Mundo ${worldId}`, {
        fontSize: '14px', color: '#ffffff', fontFamily: FONTS.main
      })

      levelsWithGoldenBones(worldId).forEach((levelId, li) => {
        const size = ALL_LEVELS[levelId].goldenBones.length
        const saved = profile?.levels[levelId]?.goldenBones ?? []
        const slots = Array.from({ length: size }, (_, i) => saved[i] === true)
        const count = slots.filter(Boolean).length
        totalCollected += count
        totalBones += size

        this.add.text(130 + li * 125, y, `${levelId} ${slots.map(c => c ? '●' : '○').join('')}`, {
          fontSize: '13px', color: count === size ? '#ffd700' : '#888888'
        })
      })
    })

    // Total
    const totalY = 64 + 4 * 24 + 8
    this.add.text(cx, totalY, `Total: ${totalCollected}/${totalBones}`, {
      fontSize: '15px', color: totalCollected === totalBones ? '#ffd700' : '#aaaaaa'
    }).setOrigin(0.5)

    this.add.rectangle(cx, totalY + 18, GAME_WIDTH - 60, 1, 0x333333)

    // ── Item codex ──────────────────────────────────────────────────────────────
    const codexY = totalY + 30
    this.add.text(cx, codexY, 'ITENS DO JOGO', {
      fontSize: '16px', color: '#ffff88', fontFamily: FONTS.main
    }).setOrigin(0.5)

    const items: Array<{ key: string; label: string; desc: string }> = [
      { key: KEYS.BONE,        label: 'Osso',          desc: '+10 pts' },
      { key: KEYS.GOLDEN_BONE, label: 'Osso Dourado',  desc: '+500 pts  (secreto)' },
      { key: KEYS.PETISCO,     label: 'Petisco',       desc: 'velocidade +' },
      { key: KEYS.PIPOCA,      label: 'Pipoca',        desc: 'pulo mais alto' },
      { key: KEYS.PIZZA,       label: 'Pizza',         desc: 'restaura coração' },
      { key: KEYS.CHURRASCO,   label: 'Churrasco',     desc: 'invencível 10s' },
      { key: KEYS.BOLA,        label: 'Bola',          desc: 'diversão' },
      { key: KEYS.FRISBEE,     label: 'Frisbee',       desc: 'diversão' },
      { key: KEYS.LACO,        label: 'Laço',          desc: 'absorve 1 hit' },
      { key: KEYS.COLEIRA,     label: 'Coleira',       desc: 'velocidade +' },
      { key: KEYS.CHAPEU,      label: 'Chapéu',        desc: 'estilo' },
      { key: KEYS.BANDANA,     label: 'Bandana',       desc: 'estilo' },
    ]

    const cols = 3
    const colW = (GAME_WIDTH - 80) / cols

    items.forEach((item, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const ix = 60 + col * colW
      const iy = codexY + 22 + row * 40

      this.add.image(ix + 12, iy + 12, item.key).setScale(1.4).setOrigin(0.5)
      this.add.text(ix + 28, iy, item.label, { fontSize: '12px', color: '#ffffff' })
      this.add.text(ix + 28, iy + 16, item.desc,  { fontSize: '11px', color: '#aaaaaa' })
    })

    // ── Back ────────────────────────────────────────────────────────────────────
    const backBtn = this.add.text(cx, GAME_HEIGHT - 20, '[ ESC / BACKSPACE — VOLTAR ]', {
      fontSize: '13px', color: '#ffffff'
    }).setOrigin(0.5).setInteractive()

    this.tweens.add({ targets: backBtn, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 })

    const goBack = () => { this.scene.start(KEYS.MENU) }
    const kb = this.input.keyboard!
    kb.on('keydown-BACKSPACE', goBack)
    kb.on('keydown-ESC', goBack)
    backBtn.on('pointerdown', goBack)

    this.events.once('shutdown', () => {
      kb.off('keydown-BACKSPACE', goBack)
      kb.off('keydown-ESC', goBack)
    })
  }
}
