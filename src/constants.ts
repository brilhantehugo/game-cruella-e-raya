export const GAME_WIDTH = 800
export const GAME_HEIGHT = 450
export const TILE_SIZE = 32

export const KEYS = {
  // personagens
  RAYA: 'raya',
  CRUELLA: 'cruella',
  // inimigos
  GATO: 'gato',
  POMBO: 'pombo',
  RATO: 'rato',
  DONO: 'dono',
  BIGODES: 'bigodes',
  // itens
  BONE: 'bone',
  GOLDEN_BONE: 'golden_bone',
  PETISCO: 'petisco',
  PIPOCA: 'pipoca',
  PIZZA: 'pizza',
  CHURRASCO: 'churrasco',
  BOLA: 'bola',
  FRISBEE: 'frisbee',
  // acessórios
  LACO: 'laco',
  COLEIRA: 'coleira',
  CHAPEU: 'chapeu',
  BANDANA: 'bandana',
  // tiles e ui
  TILE_GROUND: 'tile_ground',
  TILE_PLATFORM: 'tile_platform',
  HYDRANT: 'hydrant',
  EXIT_GATE: 'exit_gate',
  SURPRISE_BLOCK: 'surprise_block',
  HEART: 'heart',
  HEART_EMPTY: 'heart_empty',
  COLLAR_GOLD: 'collar_gold',
  // scenes
  BOOT: 'BootScene',
  MENU: 'MenuScene',
  GAME: 'GameScene',
  UI: 'UIScene',
  GAME_OVER: 'GameOverScene',
  LEVEL_COMPLETE: 'LevelCompleteScene',
  PAUSE: 'PauseScene',
  GALLERY: 'GalleryScene',
  HOW_TO_PLAY: 'HowToPlayScene',
  ABILITIES: 'AbilitiesScene',
  INTRO_CRAWL: 'IntroCrawlScene',
  CHARACTER_SELECT: 'CharacterSelectScene',
  ENEMY_INFO: 'EnemyInfoScene',
  LEVEL_INTRO: 'LevelIntroScene',
  PROFILE_SELECT: 'ProfileSelectScene',
  WORLD_MAP:      'WorldMapScene',
  ENDING:         'EndingScene',
  // projéteis de boss
  DIRT_BALL: 'dirt_ball',
  BLADE:     'blade',
  // decorações de cenário — estacionamento
  CARRO:     'carro',
  // decorações de cenário — rua
  CASA:      'casa',
  ARVORE:    'arvore',
  LOJA:      'loja',
  POSTE:     'poste',
  LIXEIRA:   'lixeira',
  BANCO:     'banco',
  CANTEIRO:  'canteiro',
  BARRACA:   'barraca',
  SACO_LIXO: 'saco_lixo',
  // decorações de cenário — apartamento (sala)
  CADEIRA:   'cadeira',
  MESA:      'mesa',
  GRADE:     'grade',
  VASO:      'vaso',
  ESTANTE:   'estante',
  // decorações de cenário — apartamento (cozinha)
  FOGAO:     'fogao',
  GELADEIRA: 'geladeira',
  BALCAO:    'balcao',
  // decorações de cenário — novos tipos
  QUADRO:    'quadro',
  PLANTA:    'planta',
  TAPETE:    'tapete',
  PILAR:     'pilar',
  BARREIRA:  'barreira',
  ORELHAO:   'orelhao',
  SEMAFORO:  'semaforo',
  BANCA:     'banca',
  FONTE:     'fonte',
  FLOREIRA:  'floreira',
  OUTDOOR:   'outdoor',
  BUEIRO:    'bueiro',
  PLACA:     'placa',
  // inimigos world-0
  ASPIRADOR: 'aspirador',
  // NPCs world-0
  HUGO:    'hugo',
  HANNAH:  'hannah',
  ZELADOR: 'zelador',
  MORADOR: 'morador',
  // parallax de fundo
  BG_RUA_1:     'bg_rua_1',
  BG_RUA_2:     'bg_rua_2',
  BG_RUA_3:     'bg_rua_3',
  BG_PRACA_1:   'bg_praca_1',
  BG_PRACA_2:   'bg_praca_2',
  BG_PRACA_3:   'bg_praca_3',
  BG_MERCADO_1: 'bg_mercado_1',
  BG_MERCADO_2: 'bg_mercado_2',
  BG_MERCADO_3: 'bg_mercado_3',
  BG_BOSS_1:    'bg_boss_1',
  BG_BOSS_2:    'bg_boss_2',
  BG_BOSS_3:    'bg_boss_3',
  // parallax — apartamento
  BG_APTO_1:    'bg_apto_1',
  BG_APTO_2:    'bg_apto_2',
  BG_APTO_3:    'bg_apto_3',
  // parallax — boss aspirador
  BG_APTO_BOSS_1: 'bg_apto_boss_1',
  BG_APTO_BOSS_2: 'bg_apto_boss_2',
  BG_APTO_BOSS_3: 'bg_apto_boss_3',
  // parallax — exterior do prédio
  BG_EXT_1:       'bg_ext_1',
  BG_EXT_2:       'bg_ext_2',
  BG_EXT_3:       'bg_ext_3',
  // parallax — pátio interior
  BG_PATIO_1:     'bg_patio_1',
  BG_PATIO_2:     'bg_patio_2',
  BG_PATIO_3:     'bg_patio_3',
  // parallax — telhado
  BG_TELHADO_1:   'bg_telhado_1',
  BG_TELHADO_2:   'bg_telhado_2',
  BG_TELHADO_3:   'bg_telhado_3',
  BG_RUA_NOITE_1: 'bg_rua_noite_1',
  BG_RUA_NOITE_2: 'bg_rua_noite_2',
  BG_RUA_NOITE_3: 'bg_rua_noite_3',
  // projéteis do boss Drone
  BOMB:  'bomb',
  LASER: 'laser',
  // boss Drone sprite
  DRONE: 'drone',
  ZELADOR_BOSS: 'zelador_boss',
  GATO_SELVAGEM:  'gato_selvagem',
  SEGURANCA:      'seguranca',
  PORTEIRO:       'porteiro',
  SEGURANCA_MOTO: 'seguranca_moto',
  CHAVE:        'chave',
  // VFX pixel-art (spritesheet gerado pelo Pixel Lab vfx_workbench)
  VFX_BONK:     'vfx_bonk',
  // NB: não há chaves de áudio — a BGM é sintetizada em runtime (SoundManager).
} as const

export const PHYSICS = {
  GRAVITY: 800,
  RAYA_SPEED: 240,
  CRUELLA_SPEED: 200,
  JUMP_VELOCITY: -350,
  DASH_VELOCITY: 600,
  DASH_DURATION: 200,
  DASH_COOLDOWN: 800,
  BARK_RADIUS: 120,
  SWAP_COOLDOWN: 1500,
  SWAP_BLOCK_AFTER_HIT: 2000,
  COLLAR_GOLD_SPEED_BONUS: 60,
}

export const POWER_UP_DURATION = 10000

export const SCORING = {
  BONE: 10,
  ENEMY_KILL: 50,
  GOLDEN_BONE: 500,
  BOSS_KILL: 1000,
} as const

export interface PowerUpLabel { text: string; color: string }

export const POWERUP_LABEL: Record<string, PowerUpLabel> = {
  petisco:   { text: '⚡ +10s vel!',   color: '#ff8800' },
  pipoca:    { text: '🦘 +10s pulo!',  color: '#ffff00' },
  churrasco: { text: '🥩 +10s força!', color: '#ff4400' },
  bola:      { text: '🎾 bola!',       color: '#44ff88' },
  frisbee:   { text: '🥏 frisbee!',    color: '#44ff88' },
}

export const SWAP_COLORS = {
  raya:    { hex: 0x44aaff, r: 68,  g: 170, b: 255, flash: 180 },
  cruella: { hex: 0xff4444, r: 255, g: 68,  b: 68,  flash: 180 },
} as const

export interface WorldDifficulty {
  speedMult:      number   // multiplica this.speed de cada inimigo no spawn
  aggressionMult: number   // fator inverso do cooldownDuration de HumanEnemy (< 1 = mais agressivo)
  packChase:      boolean  // inimigos próximos entram em chase juntos
  longChase:      boolean  // HumanEnemy persiste em chase (cooldown × 0.5)
}

export const WORLD_DIFFICULTY: Record<string, WorldDifficulty> = {
  '0': { speedMult: 1.00, aggressionMult: 1.00, packChase: false, longChase: false },
  '1': { speedMult: 1.15, aggressionMult: 0.90, packChase: false, longChase: false },
  '2': { speedMult: 1.30, aggressionMult: 0.75, packChase: true,  longChase: false },
  '3': { speedMult: 1.45, aggressionMult: 0.60, packChase: true,  longChase: true  },
}
