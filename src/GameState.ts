import { PHYSICS, POWER_UP_DURATION } from './constants'
import { nextComboCount, comboMultiplier, comboExpired, FRENZY_COMBO, FRENZY_DURATION_MS } from './systems/combo'

/** Duração da invulnerabilidade após tomar dano (ms). Fonte única para a
 *  lógica de i-frames (GameState) e para o blink visual (Player). */
export const IFRAME_MS = 1200

export type DogType = 'raya' | 'cruella'
export type AccessoryType = 'laco' | 'coleira' | 'chapeu' | 'bandana' | null

export class GameState {
  hearts: number = 3
  maxHearts: number = 3
  score: number = 0              // pontos da fase atual (zera a cada tentativa/fase)
  runScore: number = 0           // total acumulado da corrida (fases concluídas)
  checkpointScore: number = 0    // score gravado no último checkpoint
  levelBones: boolean[] = []     // ossos dourados coletados nesta tentativa
  checkpointBones: boolean[] = [] // ossos gravados no último checkpoint
  activeDog: DogType = 'raya'
  swapBlockedUntil: number = 0
  lastHitAt: number = 0
  equippedAccessory: AccessoryType = null
  activePowerUps: Map<string, number> = new Map()
  collarOfGold: boolean = false
  checkpointReached: boolean = false
  checkpointX: number = 0
  checkpointY: number = 0
  currentLevel: string = '1-1'
  sfxMuted: boolean = false
  musicMuted: boolean = false
  sfxVolume: number = 1      // 0..1 — multiplicador de ganho dos efeitos
  musicVolume: number = 1    // 0..1 — multiplicador de ganho da música
  reducedMotion: boolean = false
  screenShake: boolean = true // tremor de câmera (independente de reducedMotion)
  highContrast: boolean = false // alto-contraste: clareia o Mundo 3 e contorna inimigos
  abilityUsedAt: number = 0      // timestamp do último uso da habilidade especial
  abilityCooldownMs: number = 800 // duração do cooldown em ms (800 Raya, 1500 Cruella)
  comboCount: number = 0          // abates consecutivos na janela de combo
  comboLastKillAt: number = 0     // timestamp do último abate
  frenzyUntil: number = 0         // fim do Modo Frenesi (0 = inativo)
  sessionDeaths: number = 0
  sessionEnemiesKilled: number = 0
  sessionStartTime: number = 0
  introSeen: Set<string> = new Set()

  /** Master mute derivado — true só quando ambos silenciados. Usado pela tecla M. */
  get muted(): boolean { return this.sfxMuted && this.musicMuted }

  canSwap(now: number): boolean {
    return now >= this.swapBlockedUntil
  }

  swap(now: number): boolean {
    if (!this.canSwap(now)) return false
    this.activeDog = this.activeDog === 'raya' ? 'cruella' : 'raya'
    this.swapBlockedUntil = now + PHYSICS.SWAP_COOLDOWN
    return true
  }

  takeDamage(now: number): boolean {
    if (this.lastHitAt > 0 && now - this.lastHitAt < IFRAME_MS) return false  // invincibility frames
    if (this.equippedAccessory === 'laco') {
      this.equippedAccessory = null
      this.lastHitAt = now
      this._blockSwap(now)
      return false
    }
    this.hearts--
    this.lastHitAt = now
    this._blockSwap(now)
    return true
  }

  private _blockSwap(now: number): void {
    this.swapBlockedUntil = Math.max(this.swapBlockedUntil, now + 2000)
  }

  isDead(): boolean {
    return this.hearts <= 0
  }

  addScore(points: number): void {
    this.score += points
  }

  /**
   * Registra um abate para o combo. Atualiza contador e janela, dispara o Modo
   * Frenesi ao cruzar o limiar e o renova enquanto o combo continua subindo.
   */
  registerKill(now: number): { count: number; multiplier: number; frenzyStarted: boolean } {
    this.comboCount = nextComboCount(this.comboCount, this.comboLastKillAt, now)
    this.comboLastKillAt = now
    const multiplier = comboMultiplier(this.comboCount)
    let frenzyStarted = false
    if (this.comboCount === FRENZY_COMBO) {
      this.frenzyUntil = now + FRENZY_DURATION_MS
      frenzyStarted = true
    } else if (this.comboCount > FRENZY_COMBO && this.isFrenzy(now)) {
      this.frenzyUntil = now + FRENZY_DURATION_MS   // renova enquanto o combo sobe
    }
    return { count: this.comboCount, multiplier, frenzyStarted }
  }

  isFrenzy(now: number): boolean {
    return now < this.frenzyUntil
  }

  /** Zera o combo se a janela expirou. Retorna true se zerou agora. */
  clearComboIfExpired(now: number): boolean {
    if (comboExpired(this.comboCount, this.comboLastKillAt, now)) {
      this.comboCount = 0
      return true
    }
    return false
  }

  resetCombo(): void {
    this.comboCount = 0
    this.comboLastKillAt = 0
    this.frenzyUntil = 0
  }

  /** Inicializa os ossos da tentativa; idempotente se o tamanho já bate. */
  ensureLevelBones(count: number): void {
    if (this.levelBones.length !== count) {
      this.levelBones = new Array<boolean>(count).fill(false)
    }
  }

  collectLevelBone(index: number): void {
    if (index < 0 || index >= this.levelBones.length) return
    this.levelBones[index] = true
  }

  /** Soma o score da fase ao total da corrida. */
  commitLevelScore(): void {
    this.runScore += this.score
  }

  hasPowerUp(type: string, now: number): boolean {
    const exp = this.activePowerUps.get(type)
    if (exp === undefined) return false
    if (now >= exp) { this.activePowerUps.delete(type); return false }
    return true
  }

  hasAnyPowerUp(now: number): boolean {
    for (const [type, exp] of this.activePowerUps) {
      if (now >= exp) this.activePowerUps.delete(type)
    }
    return this.activePowerUps.size > 0
  }

  applyPowerUp(type: string, now: number): void {
    this.activePowerUps.set(type, now + POWER_UP_DURATION)
  }

  /** Power-ups ativos (não-expirados), em ordem de inserção. Para o HUD/aura. */
  getActivePowerUps(now: number): Array<{ type: string; expiresAt: number }> {
    const out: Array<{ type: string; expiresAt: number }> = []
    for (const [type, exp] of this.activePowerUps) {
      if (now < exp) out.push({ type, expiresAt: exp })
      else this.activePowerUps.delete(type)
    }
    return out
  }

  restoreHeart(): void {
    if (this.hearts < this.maxHearts) this.hearts++
  }

  equipAccessory(type: AccessoryType): void {
    this.equippedAccessory = type
  }

  setCheckpoint(x: number, y: number): void {
    this.checkpointReached = true
    this.checkpointX = x
    this.checkpointY = y
    this.checkpointScore = this.score
    this.checkpointBones = [...this.levelBones]
  }

  reset(): void {
    this.hearts = 3
    this.maxHearts = 3
    this.score = 0
    this.runScore = 0
    this.checkpointScore = 0
    this.levelBones = []
    this.checkpointBones = []
    this.activeDog = 'raya'
    this.swapBlockedUntil = 0
    this.lastHitAt = 0
    this.equippedAccessory = null
    this.activePowerUps.clear()
    this.collarOfGold = false
    this.checkpointReached = false
    this.checkpointX = 0
    this.checkpointY = 0
    this.abilityUsedAt = 0
    this.abilityCooldownMs = 800
    this.introSeen = new Set()
    this.resetCombo()
    this.sessionDeaths = 0
    this.sessionEnemiesKilled = 0
    this.sessionStartTime = 0
    // sfxMuted/musicMuted/sfxVolume/musicVolume são preferências de áudio — persistem
    // reducedMotion/screenShake são preferências de acessibilidade — persistem entre partidas
  }

  resetAtCheckpoint(): void {
    this.hearts = this.maxHearts
    this.equippedAccessory = null
    this.activePowerUps.clear()
    this.swapBlockedUntil = 0
    this.lastHitAt = 0
    this.score = this.checkpointScore
    this.levelBones = [...this.checkpointBones]
    this.resetCombo()
    // keeps: runScore, collarOfGold, checkpointReached, checkpointX/Y, currentLevel
  }

  resetLevel(): void {
    this.hearts = this.maxHearts
    this.equippedAccessory = null
    this.activePowerUps.clear()
    this.swapBlockedUntil = 0
    this.lastHitAt = 0
    this.checkpointReached = false
    this.checkpointX = 0
    this.checkpointY = 0
    this.sessionDeaths = 0
    this.sessionEnemiesKilled = 0
    this.sessionStartTime = Date.now()
    this.score = 0
    this.levelBones = []
    this.checkpointScore = 0
    this.checkpointBones = []
    this.resetCombo()
    // keeps: runScore, collarOfGold, currentLevel
  }
}

export const gameState = new GameState()
