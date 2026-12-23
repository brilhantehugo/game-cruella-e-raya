import Phaser from 'phaser'
import { KEYS, GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { profileManager, PlayerProfile } from '../storage/ProfileManager'
import { DogType } from '../GameState'
import { SoundManager } from '../audio/SoundManager'
import { Button } from '../ui/Button'
import { SceneTransition } from '../ui/SceneTransition'
import { COLORS } from '../ui/theme'
import { TYPE, textStyle } from '../ui/typography'

// Converte um token '#rrggbb' do tema para fills de Graphics.
const toNum = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color

export class ProfileSelectScene extends Phaser.Scene {
  private _profiles: PlayerProfile[] = []
  private _creatingNew: boolean = false
  private _pendingDog: DogType = 'raya'
  private _nameInput: string = ''
  private _nameText!: Phaser.GameObjects.Text
  // Trava contra input durante o fade de saída (evita criar perfil em dobro).
  private _leaving: boolean = false

  constructor() { super(KEYS.PROFILE_SELECT) }

  create(): void {
    this._profiles = profileManager.getAll()
    this._creatingNew = false
    this._nameInput = ''
    this._leaving = false

    this.cameras.main.setBackgroundColor(COLORS.bg)
    const cx = GAME_WIDTH / 2

    // Título
    this.add.text(cx, 48, '🐾 ESCOLHA SEU PERFIL', textStyle(TYPE.h1, {
      color: COLORS.accent, stroke: COLORS.bgDark, strokeThickness: 4,
    })).setOrigin(0.5)

    this.add.text(cx, 82, 'Seus dados são salvos automaticamente',
      textStyle(TYPE.small, { color: COLORS.textLo })).setOrigin(0.5)

    this._renderSlots()
    this._setupKeyboard()
  }

  // Remove slots/formulário (tudo marcado com 'slot').
  private _clearDynamic(): void {
    this.children.list
      .filter(o => o.getData('slot') === true)
      .forEach(o => o.destroy())
  }

  private _renderSlots(): void {
    this._clearDynamic()

    const slots = 3
    const slotW = 480, slotH = 72
    const startY = 116

    for (let i = 0; i < slots; i++) {
      const profile = this._profiles[i]
      const y = startY + i * (slotH + 12)
      const x = GAME_WIDTH / 2 - slotW / 2

      const bg = this.add.graphics().setData('slot', true)

      if (!profile) {
        // Slot vazio — fundo recuado + botão de criar
        bg.fillStyle(COLORS.slotEmpty)
        bg.fillRoundedRect(x, y, slotW, slotH, 10)
        bg.lineStyle(1, toNum(COLORS.textFaint), 0.5)
        bg.strokeRoundedRect(x, y, slotW, slotH, 10)

        new Button(this, GAME_WIDTH / 2, y + slotH / 2, '＋  Novo Perfil', {
          variant: 'secondary', width: 200, onClick: () => this._startCreating(),
        }).setData('slot', true)
        continue
      }

      const isActive = profileManager.getActive()?.id === profile.id
      const dogColor = profile.dog === 'raya' ? COLORS.raya : COLORS.cruella
      const drawSlot = (hover: boolean) => {
        bg.clear()
        bg.fillStyle(isActive ? COLORS.slotActive : COLORS.slot)
        bg.fillRoundedRect(x, y, slotW, slotH, 10)
        // Faixa na cor da cachorra do perfil
        bg.fillStyle(dogColor)
        bg.fillRoundedRect(x + 6, y + 10, 4, slotH - 20, 2)
        bg.lineStyle(2, hover ? toNum(COLORS.textHi) : isActive ? toNum(COLORS.link) : toNum(COLORS.textFaint))
        bg.strokeRoundedRect(x, y, slotW, slotH, 10)
      }
      drawSlot(false)

      // Clique no slot seleciona (os botões, criados depois, ficam por cima)
      const hitArea = this.add.rectangle(x, y, slotW, slotH, 0, 0)
        .setOrigin(0).setInteractive({ useHandCursor: true }).setData('slot', true)
      hitArea.on('pointerdown', () => this._selectProfile(profile.id))
      hitArea.on('pointerover', () => drawSlot(true))
      hitArea.on('pointerout',  () => drawSlot(false))

      // Dog icon
      const dogEmoji = profile.dog === 'raya' ? '🐕' : '🐩'
      this.add.text(x + 22, y + slotH / 2, dogEmoji, textStyle(TYPE.h1))
        .setOrigin(0, 0.5).setData('slot', true)

      // Name + info
      const name = this.add.text(x + 68, y + 14, profile.name,
        textStyle(TYPE.h2, { color: COLORS.textHi })).setData('slot', true)
      name.setScale(Math.min(1, 205 / name.width)) // nomes largos não invadem o botão
      const levelCount = Object.values(profile.levels).filter(l => l.completed).length
      this.add.text(x + 68, y + 44, `${levelCount} fases · ${profile.totalScore} pts`,
        textStyle(TYPE.small, { color: COLORS.textLo })).setData('slot', true)

      // Active badge
      if (isActive) {
        this.add.text(x + slotW - 10, y + 8, 'ativo', textStyle(TYPE.small, {
          color: COLORS.link, backgroundColor: COLORS.bgDark, padding: { x: 6, y: 2 },
        })).setOrigin(1, 0).setData('slot', true)
      }

      new Button(this, x + slotW - 150, y + slotH / 2, 'Jogar', {
        variant: isActive ? 'primary' : 'secondary', width: 90,
        onClick: () => this._selectProfile(profile.id),
      }).setData('slot', true)

      new Button(this, x + slotW - 50, y + slotH - 20, '✕ Excluir', {
        variant: 'text', onClick: () => this._confirmDelete(profile),
      }).setData('slot', true)
    }

    // Instrução
    this.add.text(GAME_WIDTH / 2, 388, 'Clique num perfil para jogar',
      textStyle(TYPE.small, { color: COLORS.textLo })).setOrigin(0.5).setData('slot', true)
  }

  private _selectProfile(id: string): void {
    if (this._leaving) return
    profileManager.setActive(id)
    SoundManager.play('checkpoint')
    this._goToMenu()
  }

  private _goToMenu(): void {
    this._leaving = true
    SceneTransition.fadeTo(this, KEYS.MENU)
  }

  private _startCreating(): void {
    if (this._leaving) return
    this._creatingNew = true
    this._nameInput = ''
    this._pendingDog = 'raya'
    this._showCreateForm()
  }

  private _showCreateForm(): void {
    // Remove slots e exibe formulário
    this._clearDynamic()

    const cx = GAME_WIDTH / 2
    this.add.text(cx, 126, 'Nome do Jogador:',
      textStyle(TYPE.body, { color: COLORS.textMid })).setOrigin(0.5).setData('slot', true)

    // Background do campo de texto
    const inputBg = this.add.graphics().setData('slot', true)
    inputBg.fillStyle(COLORS.slotEmpty)
    inputBg.lineStyle(2, toNum(COLORS.link))
    inputBg.fillRoundedRect(cx - 130, 144, 260, 40, 8)
    inputBg.strokeRoundedRect(cx - 130, 144, 260, 40, 8)

    this._nameText = this.add.text(cx, 164, this._nameInput + '_',
      textStyle(TYPE.h2, { color: COLORS.textHi })).setOrigin(0.5).setData('slot', true)

    this.add.text(cx, 208, 'Escolha sua cachorra:',
      textStyle(TYPE.body, { color: COLORS.textMid })).setOrigin(0.5).setData('slot', true)

    // Botões de cachorra; a escolhida ganha um fundo na cor dela
    const dogs: { dog: DogType; label: string; x: number; color: number }[] = [
      { dog: 'raya',    label: '🐕 Raya',    x: cx - 75, color: COLORS.raya },
      { dog: 'cruella', label: '🐩 Cruella', x: cx + 75, color: COLORS.cruella },
    ]
    dogs.forEach(({ dog, label, x, color }) => {
      if (dog === this._pendingDog) {
        const mark = this.add.graphics().setData('slot', true)
        mark.fillStyle(COLORS.slotActive)
        mark.fillRoundedRect(x - 68, 224, 136, 46, 10)
        mark.lineStyle(2, color)
        mark.strokeRoundedRect(x - 68, 224, 136, 46, 10)
      }
      new Button(this, x, 247, label, {
        variant: 'secondary', width: 128,
        onClick: () => {
          this._pendingDog = dog
          this._showCreateForm()
        },
      }).setData('slot', true)
    })

    // Sem `key`: o ENTER já é tratado em _setupKeyboard (evita disparo duplo).
    new Button(this, cx, 305, 'ENTER · Criar Perfil', {
      variant: 'primary', width: 240, onClick: () => this._confirmCreate(),
    }).setData('slot', true)

    new Button(this, cx, 350, 'Cancelar', {
      variant: 'text',
      onClick: () => {
        if (this._leaving) return
        this._creatingNew = false
        this._renderSlots()
      },
    }).setData('slot', true)
  }

  private _confirmCreate(): void {
    if (this._leaving) return
    const name = this._nameInput.trim() || 'Jogador'
    try {
      profileManager.create(name, this._pendingDog)
      this._goToMenu()
    } catch (e) {
      // limite atingido — não deveria acontecer se UI estiver correta
    }
  }

  private _confirmDelete(profile: { id: string; name: string }): void {
    if (this._leaving) return
    // Confirmação simples via texto
    const cx = GAME_WIDTH / 2
    // Interativo para bloquear cliques nos slots atrás do modal
    const overlay = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, toNum(COLORS.bgDark), 0.9)
      .setOrigin(0).setDepth(10).setInteractive()
    const title = this.add.text(cx, 180, `Excluir "${profile.name}"?`,
      textStyle(TYPE.h2, { color: COLORS.danger })).setOrigin(0.5).setDepth(11)
    const warning = this.add.text(cx, 215, 'Esta ação não pode ser desfeita',
      textStyle(TYPE.small, { color: COLORS.textLo })).setOrigin(0.5).setDepth(11)

    // Sem `key`: S/N são tratados pelos handlers transitórios abaixo.
    const yesBtn = new Button(this, cx - 95, 262, 'S · Excluir', {
      variant: 'secondary', width: 170, onClick: () => onDelete(),
    }).setDepth(11)
    const noBtn = new Button(this, cx + 95, 262, 'N · Cancelar', {
      variant: 'secondary', width: 170, onClick: () => doCleanup(),
    }).setDepth(11)

    const kb = this.input.keyboard!
    let closed = false
    const doCleanup = () => {
      if (closed) return
      closed = true
      overlay.destroy()
      title.destroy()
      warning.destroy()
      yesBtn.destroy()
      noBtn.destroy()
      kb.off('keydown-S', onDelete)
      kb.off('keydown-N', doCleanup)
    }
    const onDelete = () => {
      doCleanup()
      profileManager.delete(profile.id)
      this._profiles = profileManager.getAll()
      this._renderSlots()
    }
    kb.once('keydown-S', onDelete)
    kb.once('keydown-N', doCleanup)
  }

  private _setupKeyboard(): void {
    this.input.keyboard!.on('keydown', (ev: KeyboardEvent) => {
      if (!this._creatingNew || this._leaving) return

      if (ev.key === 'Backspace') {
        this._nameInput = this._nameInput.slice(0, -1)
      } else if (ev.key === 'Enter') {
        this._confirmCreate()
        return
      } else if (ev.key.length === 1 && this._nameInput.length < 16) {
        this._nameInput += ev.key
      }

      if (this._nameText) {
        this._nameText.setText((this._nameInput || '') + '_')
      }
    })
  }
}
