import { describe, it, expect, beforeEach } from 'vitest'
import { GameState, gameState, IFRAME_MS } from '../src/GameState'
import { POWER_UP_DURATION } from '../src/constants'

describe('GameState', () => {
  let state: GameState

  beforeEach(() => {
    state = new GameState()
  })

  it('começa com 3 corações e raya ativa', () => {
    expect(state.hearts).toBe(3)
    expect(state.activeDog).toBe('raya')
    expect(state.score).toBe(0)
  })

  it('troca de cachorra e define cooldown', () => {
    const swapped = state.swap(0)
    expect(swapped).toBe(true)
    expect(state.activeDog).toBe('cruella')
    expect(state.canSwap(1000)).toBe(false)
    expect(state.canSwap(1500)).toBe(true)
  })

  it('não troca antes do cooldown expirar', () => {
    state.swap(0)
    const swapped = state.swap(1000)
    expect(swapped).toBe(false)
    expect(state.activeDog).toBe('cruella')
  })

  it('takeDamage reduz coração e retorna true', () => {
    const lost = state.takeDamage(0)
    expect(lost).toBe(true)
    expect(state.hearts).toBe(2)
  })

  it('laço absorve um hit sem perder coração', () => {
    state.equippedAccessory = 'laco'
    const lost = state.takeDamage(0)
    expect(lost).toBe(false)
    expect(state.hearts).toBe(3)
    expect(state.equippedAccessory).toBeNull()
  })

  it('i-frames duram exatamente IFRAME_MS (lógica e blink usam a mesma fonte)', () => {
    expect(IFRAME_MS).toBe(1200)
    const t0 = 1000                                       // base > 0 (lastHitAt=0 é sentinela)
    state.takeDamage(t0)                                  // perde 1º coração
    expect(state.hearts).toBe(2)
    expect(state.takeDamage(t0 + IFRAME_MS - 1)).toBe(false) // ainda invulnerável
    expect(state.hearts).toBe(2)
    expect(state.takeDamage(t0 + IFRAME_MS)).toBe(true)      // janela expirou → leva dano
    expect(state.hearts).toBe(1)
  })

  it('isDead retorna true com 0 corações', () => {
    state.hearts = 0
    expect(state.isDead()).toBe(true)
    state.hearts = 1
    expect(state.isDead()).toBe(false)
  })

  it('bloqueia troca após levar dano', () => {
    state.takeDamage(0)
    expect(state.canSwap(1000)).toBe(false)
    expect(state.canSwap(2000)).toBe(true)
  })

  it('power-up expira após 10s', () => {
    state.applyPowerUp('petisco', 0)
    expect(state.hasPowerUp('petisco', 5000)).toBe(true)
    expect(state.hasPowerUp('petisco', 10001)).toBe(false)
    expect(state.hasAnyPowerUp(10001)).toBe(false)
  })

  it('hasPowerUp retorna false para tipo errado', () => {
    state.applyPowerUp('petisco', 0)
    expect(state.hasPowerUp('pipoca', 5000)).toBe(false)
  })

  it('múltiplos power-ups ficam ativos simultaneamente', () => {
    state.applyPowerUp('petisco', 0)
    state.applyPowerUp('pipoca', 0)
    expect(state.hasPowerUp('petisco', 5000)).toBe(true)
    expect(state.hasPowerUp('pipoca', 5000)).toBe(true)
    expect(state.getActivePowerUps(5000).length).toBe(2)
  })

  it('aplicar o mesmo tipo renova a expiração, não duplica', () => {
    state.applyPowerUp('petisco', 0)
    state.applyPowerUp('petisco', 3000)
    expect(state.getActivePowerUps(5000).length).toBe(1)
    expect(state.hasPowerUp('petisco', 12000)).toBe(true)
    expect(state.hasPowerUp('petisco', 13001)).toBe(false)
  })

  it('getActivePowerUps retorna ordem de inserção e exclui expirados', () => {
    state.applyPowerUp('petisco', 0)
    state.applyPowerUp('churrasco', 6000)
    const active = state.getActivePowerUps(11000)
    expect(active.map(p => p.type)).toEqual(['churrasco'])
  })

  it('addScore acumula pontos', () => {
    state.addScore(10)
    state.addScore(50)
    expect(state.score).toBe(60)
  })

  it('restoreHeart não ultrapassa 3', () => {
    state.restoreHeart()
    expect(state.hearts).toBe(3)
    state.hearts = 2
    state.restoreHeart()
    expect(state.hearts).toBe(3)
  })

  it('reset limpa todo o estado', () => {
    state.hearts = 1
    state.score = 999
    state.activeDog = 'cruella'
    state.collarOfGold = true
    state.reset()
    expect(state.hearts).toBe(3)
    expect(state.score).toBe(0)
    expect(state.activeDog).toBe('raya')
    expect(state.collarOfGold).toBe(false)
  })

  it('setCheckpoint armazena posição', () => {
    state.setCheckpoint(400, 300)
    expect(state.checkpointReached).toBe(true)
    expect(state.checkpointX).toBe(400)
    expect(state.checkpointY).toBe(300)
  })

  describe('resetAtCheckpoint', () => {
    it('restaura corações para 3, limpa power-ups e acessório', () => {
      state.hearts = 0
      state.equippedAccessory = 'laco'
      state.applyPowerUp('petisco', 90000)
      state.swapBlockedUntil = 5000
      state.lastHitAt = 1000
      state.resetAtCheckpoint()
      expect(state.hearts).toBe(3)
      expect(state.equippedAccessory).toBeNull()
      expect(state.hasAnyPowerUp(0)).toBe(false)
      expect(state.swapBlockedUntil).toBe(0)
      expect(state.lastHitAt).toBe(0)
    })

    it('restaura score do checkpoint e mantém checkpoint', () => {
      state.score = 999
      state.setCheckpoint(400, 300)
      state.score = 1500
      state.hearts = 0
      state.resetAtCheckpoint()
      expect(state.score).toBe(999)
      expect(state.checkpointReached).toBe(true)
      expect(state.checkpointX).toBe(400)
      expect(state.checkpointY).toBe(300)
    })
  })

  it('muted começa false', () => {
    expect(state.muted).toBe(false)
  })

  it('muted é true só quando sfx e música silenciados', () => {
    state.sfxMuted = true
    expect(state.muted).toBe(false)   // música ainda ativa
    state.musicMuted = true
    expect(state.muted).toBe(true)    // ambos → master mutado
  })

  describe('score por fase e ossos por tentativa', () => {
    it('resetLevel zera score e levelBones, preserva runScore', () => {
      state.runScore = 400
      state.score = 300
      state.ensureLevelBones(3)
      state.collectLevelBone(0)
      state.setCheckpoint(1, 2)
      state.resetLevel()
      expect(state.score).toBe(0)
      expect(state.levelBones).toEqual([])
      expect(state.checkpointScore).toBe(0)
      expect(state.checkpointBones).toEqual([])
      expect(state.runScore).toBe(400)
    })

    it('reset zera runScore', () => {
      state.runScore = 400
      state.reset()
      expect(state.runScore).toBe(0)
    })

    it('ensureLevelBones é idempotente', () => {
      state.ensureLevelBones(4)
      state.collectLevelBone(1)
      state.ensureLevelBones(4)
      expect(state.levelBones).toEqual([false, true, false, false])
    })

    it('collectLevelBone ignora índices fora do intervalo', () => {
      state.ensureLevelBones(2)
      state.collectLevelBone(5)
      state.collectLevelBone(-1)
      expect(state.levelBones).toEqual([false, false])
    })

    it('resetAtCheckpoint restaura score e ossos do checkpoint (cópias)', () => {
      state.score = 300
      state.ensureLevelBones(3)
      state.collectLevelBone(0)
      state.setCheckpoint(10, 20)
      state.score = 900
      state.collectLevelBone(2)
      state.resetAtCheckpoint()
      expect(state.score).toBe(300)
      expect(state.levelBones).toEqual([true, false, false])
      state.collectLevelBone(1)
      expect(state.checkpointBones).toEqual([true, false, false])
    })

    it('commitLevelScore acumula no runScore entre tentativas', () => {
      state.score = 500
      state.commitLevelScore()
      state.resetLevel()
      state.score = 200
      state.commitLevelScore()
      expect(state.runScore).toBe(700)
    })
  })

  describe('resetLevel', () => {
    it('restaura corações, limpa checkpoint e power-ups', () => {
      state.hearts = 0
      state.equippedAccessory = 'bandana'
      state.applyPowerUp('pipoca', 90000)
      state.setCheckpoint(200, 100)
      state.resetLevel()
      expect(state.hearts).toBe(3)
      expect(state.equippedAccessory).toBeNull()
      expect(state.hasAnyPowerUp(0)).toBe(false)
      expect(state.checkpointReached).toBe(false)
      expect(state.checkpointX).toBe(0)
      expect(state.checkpointY).toBe(0)
    })

    it('zera score e limpa checkpoint', () => {
      state.score = 500
      state.setCheckpoint(400, 300)
      state.hearts = 0
      state.resetLevel()
      expect(state.score).toBe(0)
      expect(state.checkpointReached).toBe(false)
    })
  })

  describe('contadores de sessão', () => {
    it('começa zerados', () => {
      expect(state.sessionDeaths).toBe(0)
      expect(state.sessionEnemiesKilled).toBe(0)
      expect(state.sessionStartTime).toBe(0)
    })

    it('resetLevel zera contadores e define sessionStartTime', () => {
      state.sessionDeaths = 3
      state.sessionEnemiesKilled = 7
      const before = Date.now()
      state.resetLevel()
      const after = Date.now()
      expect(state.sessionDeaths).toBe(0)
      expect(state.sessionEnemiesKilled).toBe(0)
      expect(state.sessionStartTime).toBeGreaterThanOrEqual(before)
      expect(state.sessionStartTime).toBeLessThanOrEqual(after)
    })

    it('reset zera contadores de sessão', () => {
      state.sessionDeaths = 5
      state.sessionEnemiesKilled = 10
      state.sessionStartTime = 999999
      state.reset()
      expect(state.sessionDeaths).toBe(0)
      expect(state.sessionEnemiesKilled).toBe(0)
      expect(state.sessionStartTime).toBe(0)
    })
  })

  it('maxHearts começa em 3', () => {
    expect(state.maxHearts).toBe(3)
  })

  it('restoreHeart usa maxHearts como limite', () => {
    state.maxHearts = 4
    state.hearts = 3
    state.restoreHeart()
    expect(state.hearts).toBe(4)
    state.restoreHeart()
    expect(state.hearts).toBe(4)  // não ultrapassa maxHearts
  })

  it('reset restaura maxHearts para 3', () => {
    state.maxHearts = 4
    state.reset()
    expect(state.maxHearts).toBe(3)
    expect(state.hearts).toBe(3)
  })

  it('resetAtCheckpoint restaura hearts para maxHearts', () => {
    state.maxHearts = 4
    state.hearts = 1
    state.resetAtCheckpoint()
    expect(state.hearts).toBe(4)
  })

  it('resetLevel restaura hearts para maxHearts', () => {
    state.maxHearts = 4
    state.hearts = 0
    state.resetLevel()
    expect(state.hearts).toBe(4)
  })
})

describe('applyPowerUp usa POWER_UP_DURATION', () => {
  it('define expiração = now + POWER_UP_DURATION', () => {
    const gs = new GameState()
    gs.applyPowerUp('petisco', 5000)
    expect(gs.getActivePowerUps(5001).length).toBe(1)
    expect(gs.hasPowerUp('petisco', 5000 + POWER_UP_DURATION - 1)).toBe(true)
    expect(gs.hasPowerUp('petisco', 5000 + POWER_UP_DURATION)).toBe(false)
  })
})
