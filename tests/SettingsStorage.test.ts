import { describe, it, expect, beforeEach } from 'vitest'
import { loadSettings, saveSettings } from '../src/storage/SettingsStorage'
import { gameState } from '../src/GameState'

// Mock localStorage para ambiente Node
const storage: Record<string, string> = {}
const localStorageMock = {
  getItem:    (k: string) => storage[k] ?? null,
  setItem:    (k: string, v: string) => { storage[k] = v },
  removeItem: (k: string) => { delete storage[k] },
  clear:      () => { Object.keys(storage).forEach(k => delete storage[k]) },
}
Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true })

function resetSettings() {
  gameState.sfxMuted = false
  gameState.musicMuted = false
  gameState.sfxVolume = 1
  gameState.musicVolume = 1
  gameState.reducedMotion = false
  gameState.screenShake = true
  gameState.highContrast = false
}

describe('SettingsStorage', () => {
  beforeEach(() => {
    localStorageMock.clear()
    resetSettings()
  })

  it('round-trip: salva e recarrega as preferências', () => {
    gameState.musicVolume = 0.3
    gameState.sfxVolume = 0.7
    gameState.musicMuted = true
    gameState.reducedMotion = true
    gameState.screenShake = false
    gameState.highContrast = true
    saveSettings()

    resetSettings()
    loadSettings()

    expect(gameState.musicVolume).toBeCloseTo(0.3)
    expect(gameState.sfxVolume).toBeCloseTo(0.7)
    expect(gameState.musicMuted).toBe(true)
    expect(gameState.reducedMotion).toBe(true)
    expect(gameState.screenShake).toBe(false)
    expect(gameState.highContrast).toBe(true)
  })

  it('loadSettings é no-op quando não há nada salvo', () => {
    loadSettings()
    expect(gameState.musicVolume).toBe(1)
    expect(gameState.screenShake).toBe(true)
  })

  it('ignora JSON corrompido mantendo defaults', () => {
    localStorage.setItem('rcgame_settings', '{not valid json')
    loadSettings()
    expect(gameState.sfxVolume).toBe(1)
    expect(gameState.reducedMotion).toBe(false)
  })

  it('clampa volumes fora de 0..1 ao carregar', () => {
    localStorage.setItem('rcgame_settings', JSON.stringify({ sfxVolume: 5, musicVolume: -2 }))
    loadSettings()
    expect(gameState.sfxVolume).toBe(1)
    expect(gameState.musicVolume).toBe(0)
  })
})
