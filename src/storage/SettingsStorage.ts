import { gameState } from '../GameState'

/**
 * Persistência das preferências de áudio e acessibilidade em localStorage.
 * Antes disso, mudo/volume/reduzir-movimento zeravam a cada recarga da página.
 * Robusto a localStorage indisponível ou JSON corrompido (segue o padrão do
 * ProfileManager: try/catch em todo acesso).
 */

const STORAGE_KEY = 'rcgame_settings'

export interface PersistedSettings {
  sfxMuted: boolean
  musicMuted: boolean
  sfxVolume: number
  musicVolume: number
  reducedMotion: boolean
  screenShake: boolean
  highContrast: boolean
}

function clamp01(n: unknown, fallback: number): number {
  return typeof n === 'number' && isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback
}

function bool(n: unknown, fallback: boolean): boolean {
  return typeof n === 'boolean' ? n : fallback
}

/** Lê as preferências do localStorage e aplica ao gameState. No-op se ausente. */
export function loadSettings(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const s = JSON.parse(raw) as Partial<PersistedSettings>
    gameState.sfxMuted      = bool(s.sfxMuted, gameState.sfxMuted)
    gameState.musicMuted    = bool(s.musicMuted, gameState.musicMuted)
    gameState.sfxVolume     = clamp01(s.sfxVolume, gameState.sfxVolume)
    gameState.musicVolume   = clamp01(s.musicVolume, gameState.musicVolume)
    gameState.reducedMotion = bool(s.reducedMotion, gameState.reducedMotion)
    gameState.screenShake   = bool(s.screenShake, gameState.screenShake)
    gameState.highContrast  = bool(s.highContrast, gameState.highContrast)
  } catch {
    /* localStorage indisponível ou JSON inválido — mantém defaults */
  }
}

/** Grava as preferências atuais do gameState no localStorage. */
export function saveSettings(): void {
  try {
    const data: PersistedSettings = {
      sfxMuted:      gameState.sfxMuted,
      musicMuted:    gameState.musicMuted,
      sfxVolume:     gameState.sfxVolume,
      musicVolume:   gameState.musicVolume,
      reducedMotion: gameState.reducedMotion,
      screenShake:   gameState.screenShake,
      highContrast:  gameState.highContrast,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    /* localStorage indisponível (modo privado, cota) — ignora */
  }
}
