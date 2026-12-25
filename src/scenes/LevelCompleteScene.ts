import Phaser from 'phaser'
import { KEYS, GAME_WIDTH, GAME_HEIGHT } from '../constants'
import { gameState } from '../GameState'
import { profileManager, LevelRecord, ProfileManager } from '../storage/ProfileManager'
import { SoundManager } from '../audio/SoundManager'
import { ALL_LEVELS } from '../levels'
import { maxLevelScore, levelsWithGoldenBones } from '../systems/LevelScoring'
import { Button } from '../ui/Button'
import { SceneTransition } from '../ui/SceneTransition'
import { COLORS } from '../ui/theme'
import { FONTS, TYPE, textStyle } from '../ui/typography'

// Converte um token '#rrggbb' do tema para fills de Graphics.
const toNum = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color

interface LevelCompleteData {
  score:         number
  time:          number       // ms
  goldenBones:   boolean[]
  deaths:        number
  enemiesKilled: number
  levelId:       string
  nextLevel:     string | null
}

export class LevelCompleteScene extends Phaser.Scene {
  constructor() { super(KEYS.LEVEL_COMPLETE) }

  create(data: LevelCompleteData): void {
    const score         = data?.score         ?? gameState.score
    const timeMs        = data?.time          ?? 0
    const deaths        = data?.deaths        ?? 0
    const enemiesKilled = data?.enemiesKilled ?? 0
    const levelId       = data?.levelId       ?? gameState.currentLevel
    const nextLevel     = data?.nextLevel     ?? null

    const levelData       = ALL_LEVELS[levelId]
    // Sem dados de ossos: slots false do tamanho da fase (nunca [] → ouro indevido)
    const goldenBones   = data?.goldenBones   ?? new Array(levelData?.goldenBones.length ?? 0).fill(false)
    const worldTransition = levelData?.worldTransition ?? null

    const elapsedSec    = Math.floor(timeMs / 1000)
    const maxScore      = levelData ? maxLevelScore(levelData) : 0
    const medal         = ProfileManager.calcMedal(score, goldenBones.filter(Boolean).length, goldenBones.length, deaths, maxScore)
    const existing      = profileManager.getActive()?.levels[levelId]
    const isNewRecord   = score > (existing?.bestScore ?? 0)

    const cx = GAME_WIDTH / 2

    this.cameras.main.setBackgroundColor(COLORS.bgWin)

    // ── Confetti particles ─────────────────────────────────────────────
    type Conf = { x: number; y: number; vx: number; vy: number; col: number; r: number; rot: number; rotV: number }
    const confGfx = this.add.graphics()
    const CONF_COLS = [0xffff00, 0xff88ff, 0x88ffff, 0xff8800, 0x88ff88, 0xff4466]
    const confs: Conf[] = []
    for (let i = 0; i < 70; i++) {
      confs.push({
        x:    Phaser.Math.Between(0, GAME_WIDTH),
        y:    Phaser.Math.Between(-40, -200),
        vx:   Phaser.Math.FloatBetween(-0.5, 0.5),
        vy:   Phaser.Math.FloatBetween(0.6, 1.8),
        col:  Phaser.Math.RND.pick(CONF_COLS),
        r:    Phaser.Math.FloatBetween(2.5, 5),
        rot:  0,
        rotV: Phaser.Math.FloatBetween(-3, 3),
      })
    }
    this.events.on('update', (_: number, delta: number) => {
      confGfx.clear()
      confs.forEach(c => {
        c.y += c.vy * delta * 0.07
        c.x += c.vx * delta * 0.04
        c.rot += c.rotV * delta * 0.003
        if (c.y > GAME_HEIGHT + 10) { c.y = -10; c.x = Phaser.Math.Between(0, GAME_WIDTH) }
        confGfx.fillStyle(c.col, 0.85)
        const hw = c.r, hh = c.r * 0.5
        const cos = Math.cos(c.rot), sin = Math.sin(c.rot)
        confGfx.fillTriangle(
          c.x + cos*hw - sin*hh, c.y + sin*hw + cos*hh,
          c.x - cos*hw - sin*hh, c.y - sin*hw + cos*hh,
          c.x - cos*hw + sin*hh, c.y - sin*hw - cos*hh,
        )
        confGfx.fillTriangle(
          c.x + cos*hw - sin*hh, c.y + sin*hw + cos*hh,
          c.x - cos*hw + sin*hh, c.y - sin*hw - cos*hh,
          c.x + cos*hw + sin*hh, c.y + sin*hw - cos*hh,
        )
      })
    })

    // ── Título ────────────────────────────────────────────────────────
    const titleTxt = this.add.text(cx, 46, 'FASE CONCLUÍDA! 🏠', textStyle(TYPE.title, {
      fontSize: '36px', color: COLORS.gold,
      stroke: COLORS.bgDark, strokeThickness: 4,
    })).setOrigin(0.5).setScale(0.4)
    this.tweens.add({ targets: titleTxt, scaleX: 1, scaleY: 1, duration: 400, ease: 'Back.easeOut' })

    this.add.text(cx, 82, `${levelId}`,
      textStyle(TYPE.small, { color: COLORS.success })).setOrigin(0.5)

    // ── Medalha animada ───────────────────────────────────────────────
    const medalMap: Record<string, string> = { gold: '🥇', silver: '🥈', bronze: '🥉' }
    const medalNameMap: Record<string, string> = { gold: 'MEDALHA DE OURO', silver: 'MEDALHA DE PRATA', bronze: 'MEDALHA DE BRONZE' }
    const gold = Phaser.Display.Color.HexStringToColor(COLORS.gold)
    const medalTxt = this.add.text(cx, 130, medal ? medalMap[medal] : '🏅', {
      fontFamily: FONTS.main, fontSize: '52px',
    }).setOrigin(0.5).setScale(0).setAlpha(0)

    this.tweens.add({
      targets: medalTxt, scaleX: 1, scaleY: 1, alpha: 1,
      delay: 300, duration: 500, ease: 'Back.easeOut',
      onComplete: () => {
        this.cameras.main.flash(120, gold.red, gold.green, gold.blue, false)
        this.tweens.add({ targets: medalTxt, scaleX: 1.08, scaleY: 1.08, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
      },
    })

    const medalNameTxt = this.add.text(cx, 180, medal ? medalNameMap[medal] : '', textStyle(TYPE.small, {
      color: medal === 'gold' ? COLORS.gold : medal === 'silver' ? COLORS.silver : COLORS.bronze,
      fontFamily: FONTS.main,
    })).setOrigin(0.5).setAlpha(0)
    this.tweens.add({ targets: medalNameTxt, alpha: 1, delay: 700, duration: 300 })

    // ── Golden Bones ──────────────────────────────────────────────────
    const boneY = 205
    // Um ícone por osso real da fase (0 em boss), centralizados
    for (let b = 0; b < goldenBones.length; b++) {
      const bx = cx + (b - (goldenBones.length - 1) / 2) * 50
      const collected = goldenBones[b] ?? false
      const boneTxt = this.add.text(bx, boneY, collected ? '⭐' : '☆', textStyle(TYPE.h1, {
        color: collected ? COLORS.gold : COLORS.textFaint,
      })).setOrigin(0.5).setAlpha(0)
      this.tweens.add({ targets: boneTxt, alpha: 1, delay: 900 + b * 150, duration: 250 })
    }

    // ── Painel de stats ───────────────────────────────────────────────
    const panelX = cx - 140, panelY = 238, panelW = 280, panelH = 100
    const panel = this.add.graphics()
    panel.fillStyle(toNum(COLORS.bgDark), 0.5)
    panel.fillRoundedRect(panelX, panelY, panelW, panelH, 10)
    panel.lineStyle(1, COLORS.panelStroke, 0.6)
    panel.strokeRoundedRect(panelX, panelY, panelW, panelH, 10)

    const rowStyle = (color: string) => textStyle(TYPE.small, { fontSize: '14px', color })
    const row = (label: string, finalVal: string, y: number, col: string) => {
      this.add.text(panelX + 16, y, label, rowStyle(COLORS.textLo))
      this.add.text(panelX + panelW - 16, y, finalVal, rowStyle(col)).setOrigin(1, 0)
    }

    const timeStr = `${Math.floor(elapsedSec/60)}:${String(elapsedSec%60).padStart(2,'0')}`
    // Label estático (replica o padrão de row())
    this.add.text(panelX + 16, panelY + 12, 'Pontuação', rowStyle(COLORS.textLo))
    // Valor animado
    const scoreValTxt = this.add.text(panelX + panelW - 16, panelY + 12, '0', rowStyle(COLORS.gold)).setOrigin(1, 0)
    this.tweens.addCounter({
      from: 0,
      to: score,
      duration: 1500,
      delay: 600,
      ease: 'Quad.easeOut',
      onUpdate: (tween) => {
        scoreValTxt.setText(Math.floor(tween.getValue() ?? 0).toString())
      },
    })
    row('Tempo',      timeStr,             panelY + 34, COLORS.link)
    row('Inimigos',   `${enemiesKilled}`,  panelY + 56, COLORS.warning)
    row('Mortes',     `${deaths}`,         panelY + 78, deaths === 0 ? COLORS.success : COLORS.danger)

    // Novo recorde
    if (isNewRecord) {
      const recordTxt = this.add.text(cx, panelY + panelH + 12, '🏆 Novo recorde! ↑', textStyle(TYPE.small, {
        color: COLORS.link, fontFamily: FONTS.main,
      })).setOrigin(0.5).setAlpha(0)
      this.tweens.add({ targets: recordTxt, alpha: 1, delay: 1800, duration: 400 })
    }

    // ── Personagens celebrando ────────────────────────────────────────
    const raya    = this.add.sprite(cx - 90, 370, KEYS.RAYA, 0).setScale(3.2)
    const cruella = this.add.sprite(cx + 90, 375, KEYS.CRUELLA, 0).setScale(3.2).setFlipX(true)
    this.tweens.add({ targets: raya,    y: 358, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    this.tweens.add({ targets: cruella, y: 362, duration: 550, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: 120 })

    // ── Save no ProfileManager ────────────────────────────────────────
    const record: LevelRecord = {
      completed: true,
      medal,
      bestScore: score,
      bestTime: elapsedSec,
      goldenBones,
      totalDeaths: deaths,
      totalEnemiesKilled: enemiesKilled,
      playCount: 1,
    }
    profileManager.saveLevel(levelId, record)
    if (nextLevel) profileManager.unlockLevel(nextLevel)

    // ── Badge de 100% do mundo ao completar boss ──────────────────────
    // Lido do perfil DEPOIS do saveLevel, para incluir os ossos desta tentativa
    const worldId = levelId.split('-')[0]
    const worldLvls = levelsWithGoldenBones(worldId)
    const isBoss = levelId.endsWith('boss')

    if (isBoss && worldLvls.length > 0) {
      const prof = profileManager.getActive()
      const allGolden = !!prof && worldLvls.every(id => {
        const bones = prof.levels[id]?.goldenBones
        return Array.isArray(bones) && bones.length > 0 && bones.every(Boolean)
      })
      if (allGolden) {
        const badgeBg = this.add.rectangle(cx, 340, 320, 36, toNum(COLORS.gold), 0.15)
          .setScrollFactor(0).setAlpha(0)
        const badgeTxt = this.add.text(cx, 340, `🏆 World ${worldId} — 100% completo!`, textStyle(TYPE.body, {
          fontSize: '15px', color: COLORS.gold, fontFamily: FONTS.main,
          stroke: COLORS.bgDark, strokeThickness: 2,
        })).setOrigin(0.5).setScrollFactor(0).setAlpha(0)
        this.tweens.add({ targets: badgeBg,  alpha: 0.15, delay: 800, duration: 600 })
        this.tweens.add({ targets: badgeTxt, alpha: 1,    delay: 800, duration: 600 })
      }
    }

    // ── Ações ─────────────────────────────────────────────────────────
    let _done = false
    let bgmTimer: Phaser.Time.TimerEvent | undefined
    const stopMusic = () => {
      bgmTimer?.remove() // senão o BGM pendente pode tocar durante o fade
      SoundManager.stopBgm()
    }

    const goMap = () => {
      if (_done) return
      _done = true
      stopMusic()
      SceneTransition.fadeTo(this, KEYS.WORLD_MAP)
    }

    const goNext = () => {
      if (_done) return
      _done = true

      if (worldTransition && worldTransition.length > 0) {
        // Show inline world-transition dialogue overlay, then navigate
        const overlay = this.add.rectangle(
          cx, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, toNum(COLORS.bgDark), 0.88,
        ).setDepth(10)
        void overlay  // used for visual effect only

        worldTransition.forEach((line, i) => {
          const t = this.add.text(cx, 130 + i * 52, line, textStyle(TYPE.body, {
            fontSize: '15px', color: COLORS.gold, fontFamily: FONTS.main,
            align: 'center', wordWrap: { width: GAME_WIDTH - 80 },
          })).setOrigin(0.5).setAlpha(0).setDepth(11)
          this.tweens.add({ targets: t, alpha: 1, delay: i * 600, duration: 300 })
        })

        let contDone = false
        const proceed = () => {
          if (contDone) return
          contDone = true
          gameState.currentLevel = nextLevel!
          gameState.resetLevel()
          stopMusic()
          SceneTransition.fadeTo(this, KEYS.GAME)
        }

        // Sem `key`: o ENTER é registrado abaixo com `once`, após o fade-in
        const contBtn = new Button(
          this, cx, 130 + worldTransition.length * 52 + 30, 'ENTER · Continuar',
          { variant: 'primary', onClick: proceed },
        ).setAlpha(0).setDepth(11)

        this.tweens.add({
          targets:  contBtn,
          alpha:    1,
          delay:    worldTransition.length * 600 + 200,
          duration: 300,
          onComplete: () => {
            this.tweens.add({ targets: contBtn, alpha: 0.35, duration: 650, yoyo: true, repeat: -1 })
            this.input.keyboard?.once('keydown-ENTER', proceed)
          },
        })
        return
      }

      if (nextLevel) {
        gameState.currentLevel = nextLevel
        gameState.resetLevel()
      }
      stopMusic()
      if (nextLevel) {
        SceneTransition.fadeTo(this, KEYS.GAME)
      } else {
        SceneTransition.fadeTo(this, KEYS.ENDING, { score: gameState.runScore, deaths, enemiesKilled })
      }
    }

    this.input.keyboard?.on('keydown-ENTER', goNext)
    this.input.keyboard?.on('keydown-M',     goMap)

    // ── Botões ────────────────────────────────────────────────────────
    // Sem `key`: as teclas ficam nos handlers acima (goNext re-registra ENTER)
    const btnY = GAME_HEIGHT - 22
    const mapBtn = new Button(this, cx - 125, btnY, 'M · Mapa', {
      variant: 'secondary', width: 130, onClick: goMap,
    })
    this.tweens.add({ targets: mapBtn, alpha: 0.35, duration: 650, yoyo: true, repeat: -1 })

    const nextLabel = worldTransition?.length
      ? 'ENTER · Próximo Mundo'
      : nextLevel
        ? 'ENTER · Próxima Fase'
        : 'ENTER · Fim do Jogo'
    const nextBtn = new Button(this, cx + 85, btnY, nextLabel, {
      variant: 'primary', width: 260, onClick: goNext,
    })
    this.tweens.add({ targets: nextBtn, alpha: 0.35, duration: 650, yoyo: true, repeat: -1, delay: 100 })

    this.events.once('shutdown', () => SoundManager.stopBgm())

    // ── Música ────────────────────────────────────────────────────────
    SoundManager.play('levelComplete')
    bgmTimer = this.time.delayedCall(400, () => SoundManager.playProceduralBgm('victory'))
  }
}
