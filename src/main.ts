import Phaser from 'phaser'
import { BootScene } from './scenes/BootScene'
import { MenuScene } from './scenes/MenuScene'
import { GameScene } from './scenes/GameScene'
import { UIScene } from './scenes/UIScene'
import { GameOverScene } from './scenes/GameOverScene'
import { LevelCompleteScene } from './scenes/LevelCompleteScene'
import { PauseScene } from './scenes/PauseScene'
import { GalleryScene } from './scenes/GalleryScene'
import { HowToPlayScene } from './scenes/HowToPlayScene'
import { AbilitiesScene } from './scenes/AbilitiesScene'
import { IntroCrawlScene } from './scenes/IntroCrawlScene'
import { CharacterSelectScene } from './scenes/CharacterSelectScene'
import { EnemyInfoScene } from './scenes/EnemyInfoScene'
import { LevelIntroScene } from './scenes/LevelIntroScene'
import { ProfileSelectScene } from './scenes/ProfileSelectScene'
import { WorldMapScene } from './scenes/WorldMapScene'
import { EndingScene } from './scenes/EndingScene'
import { AchievementsScene } from './scenes/AchievementsScene'
import { GAME_WIDTH, GAME_HEIGHT, PHYSICS } from './constants'
import { SoundManager } from './audio/SoundManager'
import { gameState } from './GameState'
import { installDefaultFont } from './ui/defaultFont'
import { loadSettings, saveSettings } from './storage/SettingsStorage'

// Pixelify Sans como fonte padrão de todo texto (antes de criar qualquer cena).
installDefaultFont()

// Preferências de áudio/acessibilidade persistidas — aplica antes de qualquer cena.
loadSettings()

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  backgroundColor: '#1a1a2e',
  parent: 'game-container',   // div fixo que ocupa 100vw × 100vh
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: PHYSICS.GRAVITY },
      debug: false,
    },
  },
  scene: [
    BootScene,
    MenuScene,
    GameScene,
    UIScene,
    GameOverScene,
    LevelCompleteScene,
    PauseScene,
    GalleryScene,
    HowToPlayScene,
    AbilitiesScene,
    IntroCrawlScene,
    CharacterSelectScene,
    EnemyInfoScene,
    LevelIntroScene,
    ProfileSelectScene,
    WorldMapScene,
    EndingScene,
    AchievementsScene,
  ],
}

new Phaser.Game(config)

// ── Tecla M global para silenciar/reativar música em qualquer cena ────────────
window.addEventListener('keydown', (e: KeyboardEvent) => {
  if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
    SoundManager.setMuted(!gameState.muted)
    saveSettings()
  }
})
