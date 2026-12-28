import Phaser from 'phaser'
import { KEYS, TILE_SIZE } from '../constants'
import { CompiledSprite } from '../sprites/SpriteData'
import { profileManager } from '../storage/ProfileManager'

const FONT_WEIGHTS = [400, 600, 700]
const FONT_TIMEOUT_MS = 3000

export class BootScene extends Phaser.Scene {
  constructor() { super(KEYS.BOOT) }

  preload(): void {
    // Rede de segurança: se algum asset faltar, segue sem travar (arte procedural cobre).
    this.load.on('loaderror', () => { /* arquivo ausente: continua com fallback procedural */ })
    // NB: a BGM é 100% sintetizada em runtime (SoundManager.playProceduralBgm).
    // Não há arquivos de áudio no projeto — cargas de MP3 inexistentes foram removidas
    // (geravam erros de decode no console).

    // Spritesheets PNG gerados pelo Pixel Lab (substituem _makePixelSprite)
    this.load.spritesheet(KEYS.RAYA,          'sprites/raya.png',          { frameWidth: 48, frameHeight: 48 })
    this.load.spritesheet(KEYS.CRUELLA,       'sprites/cruella.png',       { frameWidth: 48, frameHeight: 48 })
    this.load.spritesheet(KEYS.GATO,          'sprites/gato.png',          { frameWidth: 48, frameHeight: 48 })
    this.load.spritesheet(KEYS.GATO_SELVAGEM, 'sprites/gato-selvagem.png', { frameWidth: 48, frameHeight: 48 })
    this.load.spritesheet(KEYS.POMBO,         'sprites/pombo.png',         { frameWidth: 48, frameHeight: 48 })
    this.load.spritesheet(KEYS.RATO,          'sprites/rato.png',          { frameWidth: 48, frameHeight: 48 })
    // Sprites estáticos dos NPCs (PNG único — leste)
    this.load.image(KEYS.BIGODES,   'sprites/bigodes.png')
    this.load.image(KEYS.HUGO,      'sprites/hugo.png')
    this.load.image(KEYS.HANNAH,    'sprites/hannah.png')
    this.load.image(KEYS.MORADOR,   'sprites/morador.png')
    this.load.image(KEYS.DONO,      'sprites/dono.png')
    this.load.image(KEYS.SEGURANCA, 'sprites/seguranca.png')
    this.load.image(KEYS.PORTEIRO,    'sprites/porteiro.png')
    this.load.image(KEYS.ZELADOR_BOSS, 'sprites/zelador-boss.png')
    // VFX pixel-art (12 frames 66×79, grade 4×3) — impacto "bonk" ao derrotar inimigo
    this.load.spritesheet(KEYS.VFX_BONK, 'sprites/vfx/bonk-impact-stars.png', { frameWidth: 66, frameHeight: 79 })
    // ASPIRADOR / DRONE / SEGURANCA_MOTO / ZELADOR: arte 100% procedural em create()
    // (desenhada com Graphics). Sem PNGs no disco → nada a carregar aqui.
  }

  create(): void {
    // ── Pixel sprites ──────────────────────────────────────────────────────────
    // Animações para spritesheets Pixel Lab (17 frames: idle 0-1, walk 2-5, run 6-9, ...)
    for (const [texKey, prefix] of [
      [KEYS.GATO, 'gato'], [KEYS.GATO_SELVAGEM, 'gato_selvagem'],
      [KEYS.POMBO, 'pombo'], [KEYS.RATO, 'rato'],
    ] as [string, string][]) {
      this.anims.create({ key: `${prefix}_idle`, frames: this.anims.generateFrameNumbers(texKey, { start: 0, end: 1 }),  frameRate: 4,  repeat: -1 })
      this.anims.create({ key: `${prefix}_walk`, frames: this.anims.generateFrameNumbers(texKey, { start: 2, end: 5 }),  frameRate: 8,  repeat: -1 })
      this.anims.create({ key: `${prefix}_run`,  frames: this.anims.generateFrameNumbers(texKey, { start: 6, end: 9 }),  frameRate: 12, repeat: -1 })
    }

    // VFX "bonk" (one-shot) — só se o spritesheet carregou (senão o burst procedural cobre)
    if (this.textures.exists(KEYS.VFX_BONK)) {
      this.anims.create({
        key: KEYS.VFX_BONK,
        frames: this.anims.generateFrameNumbers(KEYS.VFX_BONK, { start: 0, end: 11 }),
        frameRate: 16,
        repeat: 0,
      })
    }

    // ── Graphics textures ──────────────────────────────────────────────────────
    const g = this.make.graphics({ x: 0, y: 0 })
    const gen = (key: string, w: number, h: number) => g.generateTexture(key, w, h)
    const clr = () => g.clear()

    // ── TILES ──────────────────────────────────────────────────────────────────
    // Ground tile: asphalt + edge
    clr()
    g.fillStyle(0x8b5e3c); g.fillRect(0, 0, TILE_SIZE, TILE_SIZE)
    g.fillStyle(0x7a4e2c); g.fillRect(0, 0, TILE_SIZE, 5)
    g.fillStyle(0x9a6e4c, 0.4)
    g.fillRect(4, 10, 24, 2); g.fillRect(8, 18, 20, 2); g.fillRect(2, 26, 28, 2)
    g.lineStyle(1, 0x5a3a1a); g.strokeRect(0, 0, TILE_SIZE, TILE_SIZE)
    gen(KEYS.TILE_GROUND, TILE_SIZE, TILE_SIZE)

    // Platform tile: grass on top, dirt underneath
    clr()
    g.fillStyle(0x6b7c3a); g.fillRect(0, 0, TILE_SIZE, TILE_SIZE / 2)
    g.fillStyle(0x88a050); g.fillRect(0, 0, TILE_SIZE, 5)
    g.fillStyle(0xa8c068); g.fillRect(2, 1, 4, 3); g.fillRect(10, 0, 3, 3); g.fillRect(20, 1, 4, 2)
    g.lineStyle(1, 0x3a5020); g.strokeRect(0, 0, TILE_SIZE, TILE_SIZE / 2)
    gen(KEYS.TILE_PLATFORM, TILE_SIZE, TILE_SIZE / 2)

    // ── BONE ──────────────────────────────────────────────────────────────────
    const drawBone = (key: string, col: number, dark: number, sz: number) => {
      clr()
      const k = Math.round(sz * 0.22)
      const rodY = Math.round((sz - sz * 0.33) / 2)
      const rodH = Math.round(sz * 0.33)
      g.fillStyle(dark)
      g.fillRect(k, rodY + 1, sz - k * 2, rodH)
      g.fillStyle(col)
      g.fillRect(k, rodY, sz - k * 2, rodH)
      for (const [cx, cy] of [[k, k], [sz - k, k], [k, sz - k], [sz - k, sz - k]] as [number,number][]) {
        g.fillStyle(dark); g.fillCircle(cx + 1, cy + 1, k)
        g.fillStyle(col);  g.fillCircle(cx, cy, k)
      }
      gen(key, sz, sz)
    }
    drawBone(KEYS.BONE,        0xf5f0d8, 0xc0b898, 22)
    drawBone(KEYS.GOLDEN_BONE, 0xffd700, 0xb8900a, 26)

    // ── HEARTS ────────────────────────────────────────────────────────────────
    const drawHeart = (key: string, col: number) => {
      clr()
      g.fillStyle(col)
      g.fillCircle(8, 9, 7); g.fillCircle(16, 9, 7)
      g.fillTriangle(2, 13, 22, 13, 12, 23)
      gen(key, 24, 24)
    }
    drawHeart(KEYS.HEART,       0xff3355)
    drawHeart(KEYS.HEART_EMPTY, 0x444444)

    // ── POWER-UPS ─────────────────────────────────────────────────────────────
    // PETISCO: pedaço de carne (speed)
    clr()
    g.fillStyle(0x8b1a1a); g.fillCircle(12, 11, 10)
    g.fillStyle(0xcd5c5c)
    g.fillCircle(9, 8, 5); g.fillRect(14, 6, 6, 4)
    g.fillStyle(0xff8888); g.fillCircle(8, 7, 2)
    gen(KEYS.PETISCO, 24, 22)

    // PIPOCA: popcorn in striped bucket (super jump)
    clr()
    // bucket
    g.fillStyle(0xff4444); g.fillRect(6, 16, 14, 10)
    g.fillStyle(0xffffff); g.fillRect(8, 16, 3, 10); g.fillRect(14, 16, 3, 10)
    g.lineStyle(1, 0xcc2222); g.strokeRect(6, 16, 14, 10)
    // popcorn blobs
    g.fillStyle(0xfff8dc)
    g.fillCircle(8, 14, 5); g.fillCircle(15, 13, 5); g.fillCircle(11, 10, 5)
    g.fillStyle(0xffee88)
    g.fillCircle(18, 15, 4); g.fillCircle(5, 16, 4)
    gen(KEYS.PIPOCA, 26, 26)

    // PIZZA: fatia de pizza (heal)
    clr()
    g.fillStyle(0xd4891a); g.fillTriangle(13, 0, 0, 24, 26, 24)  // crust
    g.fillStyle(0xff3300); g.fillTriangle(13, 3, 2, 23, 24, 23)  // sauce
    g.fillStyle(0xffdd44)  // cheese
    g.fillCircle(7, 18, 4); g.fillCircle(17, 17, 4); g.fillCircle(12, 11, 3)
    g.fillStyle(0xcc2200); g.fillCircle(9, 15, 2); g.fillCircle(15, 14, 2)  // pepperoni
    gen(KEYS.PIZZA, 26, 26)

    // CHURRASCO: carne na espeto (invincible)
    clr()
    g.fillStyle(0xa0522d); g.fillRect(2, 2, 3, 22)  // espeto (stick)
    g.fillStyle(0x8b0000); g.fillCircle(13, 13, 10)  // meat body
    g.fillStyle(0xcd5c5c); g.fillCircle(11, 10, 5)   // highlight
    g.fillStyle(0x3d1a00); g.fillCircle(15, 16, 3)   // grill marks
    gen(KEYS.CHURRASCO, 26, 26)

    // BOLA: tennis ball
    clr()
    g.fillStyle(0xb8f030); g.fillCircle(12, 12, 12)
    g.fillStyle(0x88c020); g.fillCircle(10, 10, 6)
    g.fillStyle(0xffffff)
    g.fillRect(5, 6, 3, 2); g.fillRect(4, 9, 2, 5); g.fillRect(5, 15, 3, 2)
    g.fillRect(15, 8, 3, 2); g.fillRect(17, 10, 2, 5); g.fillRect(15, 16, 3, 2)
    gen(KEYS.BOLA, 24, 24)

    // FRISBEE: disco voador
    clr()
    g.fillStyle(0x00bcd4); g.fillEllipse(15, 7, 30, 12)
    g.fillStyle(0x0097a7); g.fillEllipse(15, 5, 22, 7)
    g.fillStyle(0x80deea); g.fillEllipse(12, 4, 10, 4)
    g.lineStyle(1, 0x006064); g.strokeEllipse(15, 7, 30, 12)
    gen(KEYS.FRISBEE, 30, 14)

    // ── ACCESSORIES ───────────────────────────────────────────────────────────
    // LACO: laço de fita (bow)
    clr()
    g.fillStyle(0xff69b4)
    g.fillTriangle(0, 0, 10, 8, 0, 16)
    g.fillTriangle(22, 0, 12, 8, 22, 16)
    g.fillStyle(0xff1493); g.fillCircle(11, 8, 4)
    g.fillStyle(0xff8ac4); g.fillCircle(11, 8, 2)
    gen(KEYS.LACO, 22, 16)

    // COLEIRA: dog collar strip + tag
    clr()
    g.fillStyle(0xcd853f); g.fillRect(0, 3, 28, 8)
    g.fillStyle(0xa0652a); g.fillRect(0, 3, 28, 2)
    g.fillStyle(0xffd700); g.fillRect(11, 11, 6, 8)  // tag
    g.lineStyle(1, 0x8b5a1a); g.strokeRect(0, 3, 28, 8); g.strokeRect(11, 11, 6, 8)
    gen(KEYS.COLEIRA, 28, 20)

    // CHAPEU: party hat
    clr()
    g.fillStyle(0xff1493); g.fillTriangle(13, 0, 1, 22, 25, 22)
    g.fillStyle(0xffdd00); g.fillRect(1, 18, 24, 4)  // brim stripe
    g.fillStyle(0xff69b4); g.fillRect(5, 10, 4, 3); g.fillRect(12, 6, 4, 3)  // dots
    g.fillStyle(0xffffff); g.fillCircle(13, 1, 3)  // tip star/ball
    gen(KEYS.CHAPEU, 26, 24)

    // BANDANA
    clr()
    g.fillStyle(0xff4500); g.fillTriangle(0, 0, 26, 0, 13, 13)
    g.fillStyle(0xff7733)
    g.fillCircle(7, 4, 2); g.fillCircle(13, 4, 2); g.fillCircle(19, 4, 2)
    g.fillCircle(10, 8, 2); g.fillCircle(16, 8, 2)
    gen(KEYS.BANDANA, 26, 14)

    // COLLAR_GOLD: golden special collar
    clr()
    g.fillStyle(0xffd700); g.fillRect(0, 2, 28, 9)
    g.fillStyle(0xffec6e)
    g.fillRect(2, 3, 5, 7); g.fillRect(11, 3, 5, 7); g.fillRect(21, 3, 5, 7)
    g.lineStyle(2, 0xb8860b); g.strokeRect(0, 2, 28, 9)
    gen(KEYS.COLLAR_GOLD, 28, 14)

    // ── UI ────────────────────────────────────────────────────────────────────
    // HYDRANT: hidrante vermelho
    clr()
    g.fillStyle(0xff2200)
    g.fillRect(7, 5, 14, 22)   // corpo principal
    g.fillRect(4, 26, 20, 6)   // base
    g.fillRect(9, 1, 10, 6)    // topo
    g.fillStyle(0xcc1100)
    g.fillRect(2, 13, 6, 7)    // valvula esq
    g.fillRect(20, 13, 6, 7)   // valvula dir
    g.fillStyle(0xaaaaaa); g.fillCircle(14, 4, 4)  // tampao cinza
    g.lineStyle(1, 0xaa0000)
    g.strokeRect(7, 5, 14, 22); g.strokeRect(4, 26, 20, 6)
    gen(KEYS.HYDRANT, 28, 34)

    // EXIT_GATE: portao de saida
    clr()
    g.fillStyle(0x7a5c14)
    g.fillRect(0, 6, 10, 64)    // pilar esq
    g.fillRect(46, 6, 10, 64)   // pilar dir
    g.fillRect(0, 0, 56, 10)    // trave
    g.fillStyle(0xffd700)
    g.fillCircle(5, 3, 4); g.fillCircle(51, 3, 4)  // enfeites dourados
    g.fillStyle(0x1a2a4a)
    g.fillRect(10, 10, 36, 60)  // vao do portao
    g.fillStyle(0xffd700)
    g.fillCircle(28, 38, 6)     // estrela central
    g.fillCircle(20, 52, 3); g.fillCircle(36, 52, 3)
    gen(KEYS.EXIT_GATE, 56, 70)

    // SURPRISE_BLOCK: bloco surpresa
    clr()
    g.fillStyle(0xffd700); g.fillRect(0, 0, TILE_SIZE, TILE_SIZE)
    g.fillStyle(0xffee55)
    g.fillRect(2, 2, TILE_SIZE - 4, 4)
    g.fillRect(2, 2, 4, TILE_SIZE - 4)
    g.fillStyle(0xb8860b)
    g.fillRect(0, TILE_SIZE - 4, TILE_SIZE, 4)
    g.fillRect(TILE_SIZE - 4, 0, 4, TILE_SIZE)
    g.fillStyle(0xffffff)
    g.fillRect(12, 8, 8, 5); g.fillRect(14, 13, 4, 6); g.fillRect(14, 21, 4, 4)
    gen(KEYS.SURPRISE_BLOCK, TILE_SIZE, TILE_SIZE)

    // ── DECORAÇÕES ────────────────────────────────────────────────────────────
    // CASA: casa residencial
    clr()
    const cw = 64, ch = 76
    g.fillStyle(0xcc2200); g.fillTriangle(0, 30, 32, 0, 64, 30)      // telhado (brick red)
    g.fillStyle(0xf5deb3); g.fillRect(2, 28, cw - 4, ch - 28)         // paredes
    g.fillStyle(0xf0d090); g.fillRect(2, 28, cw - 4, 4)               // borda telhado
    // chaminé no topo-direito do telhado
    g.fillStyle(0x7a3a1a); g.fillRect(44, 12, 8, 18)                  // chaminé
    g.fillStyle(0x5a2a0a); g.fillRect(42, 10, 12, 4)                  // topo chaminé
    // calçada na base
    g.fillStyle(0xccbbaa); g.fillRect(20, ch - 4, 24, 4)              // caminho/calçada
    g.fillStyle(0x7a4e2c); g.fillRect(25, ch - 24, 14, 24)            // porta
    g.fillStyle(0xddaa22); g.fillCircle(36, ch - 13, 2)               // macaneta dourada
    g.fillStyle(0x87ceeb)
    g.fillRect(7, 36, 16, 14); g.fillRect(41, 36, 16, 14)             // janelas
    // cortinas nas janelas
    g.fillStyle(0xffffcc)
    g.fillRect(7, 36, 4, 14); g.fillRect(19, 36, 4, 14)               // cortinas janela esq
    g.fillRect(41, 36, 4, 14); g.fillRect(53, 36, 4, 14)              // cortinas janela dir
    g.fillStyle(0xffffff)
    g.lineBetween(7, 43, 23, 43); g.lineBetween(15, 36, 15, 50)       // cruz janela esq
    g.lineBetween(41, 43, 57, 43); g.lineBetween(49, 36, 49, 50)      // cruz janela dir
    g.lineStyle(1, 0x5a3a1a)
    g.strokeRect(7, 36, 16, 14); g.strokeRect(41, 36, 16, 14)
    g.lineStyle(2, 0x8a2010); g.strokeTriangle(0, 30, 32, 0, 64, 30) // borda telhado
    gen(KEYS.CASA, cw, ch)

    // ARVORE: arvore urbana
    clr()
    // tronco mais largo na base (efeito triangular)
    g.fillStyle(0x6b4226); g.fillRect(10, 56, 12, 18)                 // tronco base (mais largo)
    g.fillStyle(0x6b4226); g.fillRect(11, 52, 10, 6)                  // tronco superior
    g.fillStyle(0x8b5c2a); g.fillRect(10, 56, 12, 4)                  // brilho tronco
    g.fillStyle(0x1e7a1e); g.fillCircle(16, 46, 18)                   // copa base
    g.fillStyle(0x26a026); g.fillCircle(16, 35, 15)                   // copa meio
    g.fillStyle(0x3cc03c); g.fillCircle(16, 26, 12)                   // copa topo
    g.fillStyle(0x55d055); g.fillCircle(12, 22, 6); g.fillCircle(20, 24, 5)  // destaques
    g.fillStyle(0x6aaa3a); g.fillCircle(10, 38, 5); g.fillCircle(22, 32, 4); g.fillCircle(16, 20, 4)  // highlights camada extra
    gen(KEYS.ARVORE, 32, 74)

    // LOJA: loja de bairro
    clr()
    const lw = 80, lh = 68
    g.fillStyle(0xdce8e8); g.fillRect(0, 18, lw, lh - 18)             // fachada
    // placa acima do toldo
    g.fillStyle(0xffffff); g.fillRect(10, 0, 60, 7)                   // placa fundo branco
    g.lineStyle(2, 0x222222); g.strokeRect(10, 0, 60, 7)              // borda escura placa
    // toldo listrado (mais vívido)
    for (let i = 0; i < 5; i++) {
      g.fillStyle(i % 2 === 0 ? 0xff2200 : 0xffffff)
      g.fillRect(i * 16, 6, 16, 14)
    }
    g.fillStyle(0xcc0000); g.fillRect(0, 18, lw, 3)                    // borda toldo mais escura
    // vitrine
    g.fillStyle(0xb8e4ff); g.fillRect(8, 26, lw - 16, 22)
    g.fillStyle(0x88ccff); g.fillRect(10, 28, lw - 20, 8)             // reflexo vidro
    // produtos na vitrine (3 itens coloridos)
    g.fillStyle(0xff4444); g.fillRect(14, 32, 10, 12)                 // produto 1 (vermelho)
    g.fillStyle(0x44cc44); g.fillRect(34, 34, 8, 10)                  // produto 2 (verde)
    g.fillStyle(0x4488ff); g.fillRect(52, 31, 10, 13)                 // produto 3 (azul)
    g.lineStyle(2, 0x4a6a7a); g.strokeRect(8, 26, lw - 16, 22)
    g.lineStyle(1, 0x4a6a7a); g.lineBetween(lw / 2, 26, lw / 2, 48)  // divisor vitrine
    // porta
    g.fillStyle(0x8b6914); g.fillRect(lw / 2 - 8, lh - 22, 16, 22)
    g.fillStyle(0xffd700); g.fillCircle(lw / 2 + 5, lh - 12, 2)      // macaneta
    g.lineStyle(1, 0x888888); g.strokeRect(0, 18, lw, lh - 18)
    gen(KEYS.LOJA, lw, lh)

    // POSTE: poste de luz
    clr()
    g.fillStyle(0x555566); g.fillRect(5, 12, 5, 62)                   // haste
    g.fillStyle(0x444455); g.fillRect(2, 70, 11, 4)                   // base
    g.fillRect(5, 12, 22, 4)                                           // braco horizontal
    g.fillStyle(0xffee88); g.fillEllipse(24, 12, 14, 8)               // lampada
    g.fillStyle(0xffffcc); g.fillEllipse(24, 11, 8, 5)                // brilho central
    g.fillStyle(0x333344); g.fillRect(20, 8, 8, 4)                    // carcaca lampada
    gen(KEYS.POSTE, 38, 74)

    // PLACA: placa de rua (sinal sobre poste) — usada em World1/World2
    clr()
    g.fillStyle(0x556070); g.fillRect(18, 22, 4, 52)                  // poste
    g.fillStyle(0x444c58); g.fillRect(14, 70, 12, 4)                  // base
    g.fillStyle(0x2a6fb0); g.fillRect(2, 4, 36, 20)                   // placa (fundo azul)
    g.fillStyle(0x1e5590); g.fillRect(2, 4, 36, 4)                    // topo mais escuro
    g.lineStyle(2, 0xffffff); g.strokeRect(3, 5, 34, 18)             // borda branca
    g.fillStyle(0xffffff); g.fillRect(8, 12, 24, 3); g.fillRect(8, 17, 16, 3) // "texto"
    gen(KEYS.PLACA, 40, 74)

    // ── DECORAÇÕES — APARTAMENTO ──────────────────────────────────────────
    // CADEIRA: cadeira simples de sala
    clr()
    g.fillStyle(0x8b5c2a); g.fillRect(8, 30, 16, 28)   // assento
    g.fillStyle(0x7a4e1a); g.fillRect(8, 26, 16, 6)    // encosto
    g.fillRect(6, 18, 4, 44); g.fillRect(22, 18, 4, 44)// pernas traseiras
    g.fillRect(6, 58, 4, 16); g.fillRect(22, 58, 4, 16)// pernas dianteiras
    g.fillRect(26, 18, 4, 44);                          // segundo par
    g.fillStyle(0xd4a05a); g.fillRect(9, 27, 14, 5)    // detalhe encosto
    gen(KEYS.CADEIRA, 34, 74)

    // MESA: mesa de jantar vista de frente
    clr()
    g.fillStyle(0x7a4e1a); g.fillRect(0, 0, 80, 8)     // tampo
    g.fillStyle(0x9a6830); g.fillRect(2, 0, 76, 4)     // brilho tampo
    g.fillStyle(0x7a4e1a)
    g.fillRect(4, 8, 8, 48)                             // perna esq
    g.fillRect(68, 8, 8, 48)                            // perna dir
    g.fillStyle(0x8b5c2a); g.fillRect(4, 26, 72, 4)    // travessa
    gen(KEYS.MESA, 80, 56)

    // GRADE: grade de janela (barras verticais)
    clr()
    g.fillStyle(0x666677)
    g.fillRect(0, 0, 40, 4)                              // barra top
    g.fillRect(0, 60, 40, 4)                             // barra bot
    for (let bx = 4; bx < 38; bx += 9) {
      g.fillRect(bx, 0, 5, 64)                          // barras verticais
    }
    g.fillStyle(0x888899)
    for (let bx = 5; bx < 38; bx += 9) {
      g.fillRect(bx, 2, 2, 60)                          // brilho nas barras
    }
    gen(KEYS.GRADE, 40, 64)

    // VASO: vaso de planta
    clr()
    g.fillStyle(0xc65c28); g.fillRect(10, 30, 30, 28)  // vaso
    g.fillStyle(0xe0701a); g.fillRect(12, 32, 8, 6)    // detalhe
    g.fillStyle(0xaa4818); g.fillRect(8, 52, 34, 6)    // base
    g.fillStyle(0x3a8a2a); g.fillCircle(25, 22, 18)    // folhagem base
    g.fillStyle(0x4aaa3a); g.fillCircle(20, 12, 12); g.fillCircle(30, 15, 11)
    g.fillStyle(0x5acc4a); g.fillCircle(25, 8, 8)
    gen(KEYS.VASO, 50, 58)

    // ESTANTE: estante de livros
    clr()
    g.fillStyle(0x7a4e1a); g.fillRect(0, 0, 72, 68)    // corpo
    g.fillStyle(0x9a6830); g.fillRect(0, 0, 72, 4)     // topo
    g.fillStyle(0x5a3a0a); g.fillRect(0, 32, 72, 4)    // prateleira meio
    g.fillStyle(0x5a3a0a); g.fillRect(0, 64, 72, 4)    // base
    // Livros prateleira superior
    const bkCols1 = [0xd43030, 0x3064d4, 0x30a030, 0xd4a030, 0x8830d4, 0xd47030]
    bkCols1.forEach((c, i) => {
      g.fillStyle(c); g.fillRect(4 + i * 11, 4, 9, 28)
    })
    // Livros prateleira inferior
    const bkCols2 = [0x30d4a0, 0xd43090, 0x606060, 0xd4c030, 0x3090d4, 0xa04010]
    bkCols2.forEach((c, i) => {
      g.fillStyle(c); g.fillRect(4 + i * 11, 36, 9, 28)
    })
    gen(KEYS.ESTANTE, 72, 68)

    // ── DECORAÇÕES — APARTAMENTO (COZINHA) ────────────────────────────────────
    // FOGÃO: fogão de 4 bocas visto de frente
    clr()
    g.fillStyle(0x555566); g.fillRect(0, 0, 48, 60)        // corpo cinza
    g.fillStyle(0x444455); g.fillRect(0, 0, 48, 12)        // painel superior
    g.fillStyle(0x777788); g.fillRect(2, 2, 44, 8)         // frente painel
    // 4 bocas do fogão
    ;[[10,6],[30,6],[10,20],[30,20]].forEach(([bx,by]) => {
      g.fillStyle(0x222233); g.fillCircle(bx, by, 5)
      g.fillStyle(0x888899); g.fillCircle(bx, by, 3)
      g.fillStyle(0x444455); g.fillCircle(bx, by, 1)
    })
    // porta do forno
    g.fillStyle(0x333344); g.fillRect(4, 28, 40, 26)
    g.fillStyle(0x555566); g.fillRect(6, 30, 36, 22)
    g.fillStyle(0x222233); g.fillRect(10, 34, 28, 14)      // vidro forno
    g.fillStyle(0x778899); g.fillRect(12, 36, 24, 10)      // reflexo vidro
    g.fillStyle(0x888899); g.fillRect(14, 56, 20, 4)       // pé
    gen(KEYS.FOGAO, 48, 60)

    // GELADEIRA: geladeira vertical com freezer no topo
    clr()
    g.fillStyle(0xdde8ee); g.fillRect(0, 0, 38, 80)        // corpo branco-azulado
    g.fillStyle(0xc8d8e4); g.fillRect(2, 2, 34, 76)        // face frontal
    // separação freezer / geladeira
    g.fillStyle(0x8899aa); g.fillRect(0, 22, 38, 3)
    // alça freezer
    g.fillStyle(0x667788); g.fillRect(28, 8, 4, 10)
    g.fillStyle(0x778899); g.fillRect(29, 9, 2, 8)
    // alça geladeira
    g.fillStyle(0x667788); g.fillRect(28, 32, 4, 18)
    g.fillStyle(0x778899); g.fillRect(29, 33, 2, 16)
    // detalhe logo
    g.fillStyle(0xaabbcc); g.fillRect(6, 50, 16, 6)
    g.fillStyle(0x8899aa); g.fillRect(7, 51, 12, 4)
    // pezinhos
    g.fillStyle(0x778899); g.fillRect(4, 76, 8, 4); g.fillRect(26, 76, 8, 4)
    gen(KEYS.GELADEIRA, 38, 80)

    // BALCÃO: bancada de cozinha com armário abaixo
    clr()
    g.fillStyle(0xf0ede0); g.fillRect(0, 0, 80, 10)        // tampo mármore claro
    g.fillStyle(0xe8e5d0); g.fillRect(0, 2, 78, 4)         // reflexo tampo
    g.fillStyle(0xddcaaa); g.fillRect(0, 0, 80, 2)         // borda frontal tampo
    // armário abaixo do balcão
    g.fillStyle(0xc8a878); g.fillRect(0, 10, 80, 46)       // corpo armário
    g.fillStyle(0xb89868); g.fillRect(2, 12, 76, 42)       // face
    // duas portas
    g.fillStyle(0xa88858); g.fillRect(2, 12, 36, 42)       // porta esq
    g.fillStyle(0xa88858); g.fillRect(42, 12, 36, 42)      // porta dir
    g.fillStyle(0xddbb88); g.fillRect(4, 14, 32, 38); g.fillRect(44, 14, 32, 38)
    // puxadores
    g.fillStyle(0x888877); g.fillRect(28, 30, 8, 4); g.fillRect(44, 30, 8, 4)
    // base/pé
    g.fillStyle(0x998855); g.fillRect(0, 52, 80, 4)
    gen(KEYS.BALCAO, 80, 56)

    // ── DECORAÇÕES — RUA (novos props temáticos) ──────────────────────────────

    // LIXEIRA: lixeira cilíndrica verde-escuro — 28×44
    clr()
    g.fillStyle(0x2d5a1b); g.fillRect(4, 8, 20, 28)           // corpo
    g.fillStyle(0x3d7a2a); g.fillEllipse(14, 8, 28, 12)       // tampa
    g.fillStyle(0x1d4a0b); g.fillRect(2, 34, 24, 4)           // anel base
    g.fillStyle(0xffffff, 0.12)                                // listras
    g.fillRect(4, 14, 20, 2); g.fillRect(4, 20, 20, 2); g.fillRect(4, 26, 20, 2)
    g.fillStyle(0x888888); g.fillRect(2, 11, 3, 4); g.fillRect(23, 11, 3, 4) // alças
    gen(KEYS.LIXEIRA, 28, 44)

    // BANCO: banco de praça de madeira — 52×36
    clr()
    g.fillStyle(0xc8a060); g.fillRect(0, 10, 52, 8)           // assento
    g.fillStyle(0xd4b070); g.fillRect(2, 10, 48, 3)           // brilho assento
    g.fillStyle(0xb89050); g.fillRect(4, 0, 44, 6)            // encosto
    g.fillStyle(0xa07840); g.fillRect(8, 0, 4, 18); g.fillRect(40, 0, 4, 18)  // suportes encosto
    g.fillStyle(0x8a6428)                                      // pernas
    g.fillRect(6, 18, 5, 18); g.fillRect(20, 18, 5, 18)
    g.fillRect(27, 18, 5, 18); g.fillRect(41, 18, 5, 18)
    g.fillStyle(0xa07840); g.fillRect(6, 28, 40, 3)           // travessa
    gen(KEYS.BANCO, 52, 36)

    // CANTEIRO: canteiro de flores — 64×30
    clr()
    g.fillStyle(0x6b4226); g.fillRect(0, 10, 64, 20)          // moldura solo
    g.fillStyle(0x8b5a30); g.fillRect(2, 12, 60, 16)          // terra
    g.fillStyle(0x9b7a4a); g.fillRect(0, 10, 64, 3)           // borda topo
    ;[[8, 0xdd2222, 0xff6600], [20, 0xffdd00, 0xff6600],
      [36, 0xdd2222, 0xffff00], [50, 0xffdd00, 0xff6600]].forEach(([fx, pc, cc]) => {
      g.fillStyle(0x3a7a20); g.fillRect(fx + 2, 8, 2, 8)     // caule
      g.fillStyle(pc);       g.fillCircle(fx + 3, 8, 4)       // pétalas
      g.fillStyle(cc);       g.fillCircle(fx + 3, 8, 2)       // centro
    })
    gen(KEYS.CANTEIRO, 64, 30)

    // BARRACA: barraca de feira com toldo listrado — 80×56
    clr()
    g.fillStyle(0xffffff); g.fillRect(0, 0, 80, 14)           // toldo base branco
    // listras vermelhas a cada 20px
    ;[0, 20, 40, 60].forEach(sx => {
      g.fillStyle(0xdd2222); g.fillRect(sx, 0, 10, 14)
    })
    g.fillStyle(0xbb1111); g.fillRect(0, 12, 80, 4)           // borda inferior toldo
    g.fillStyle(0xc8903a); g.fillRect(0, 14, 80, 10)          // balcão madeira
    g.fillStyle(0xa07020); g.fillRect(0, 22, 80, 4)           // frente balcão
    g.fillStyle(0x8a6020)                                      // pernas
    g.fillRect(4, 26, 8, 30); g.fillRect(36, 26, 8, 30); g.fillRect(68, 26, 8, 30)
    // "mercadorias" no balcão
    const goodColors = [0xff8c00, 0x228b22, 0xcc2200, 0xffd700]
    goodColors.forEach((gc, i) => {
      g.fillStyle(gc); g.fillRect(6 + i * 12, 16, 6, 6)
    })
    gen(KEYS.BARRACA, 80, 56)

    // SACO_LIXO: saco de lixo preto — 32×38
    clr()
    g.fillStyle(0x1a1a1a); g.fillRoundedRect(2, 6, 28, 30, 6) // corpo saco
    g.fillStyle(0x333333); g.fillEllipse(16, 8, 18, 8)        // amarração topo
    g.fillStyle(0x252525)                                       // volumes
    g.fillCircle(10, 20, 8); g.fillCircle(22, 22, 7)
    g.fillStyle(0x3a3a3a); g.fillRect(5, 10, 6, 4)            // brilho
    gen(KEYS.SACO_LIXO, 32, 38)

    // CARRO: carro estacionado, vista lateral — 80×44
    clr()
    // Cabine / teto
    g.fillStyle(0x3355aa); g.fillRect(16, 2, 48, 14)              // teto cabine
    g.fillStyle(0x4466cc); g.fillRect(18, 4, 44, 8)               // brilho teto
    // Janelas
    g.fillStyle(0x99ccff, 0.55)
    g.fillRect(20, 5, 18, 9)    // janela esq
    g.fillRect(42, 5, 18, 9)    // janela dir
    // Carroceria (corpo)
    g.fillStyle(0x2244aa); g.fillRect(6, 14, 68, 18)              // corpo
    g.fillStyle(0x3355bb); g.fillRect(6, 14, 68, 4)               // reflexo lateral
    // Detalhes carroceria
    g.fillStyle(0x7788aa); g.fillRect(6, 28, 68, 4)               // friso inferior
    // Faróis / lanternas
    g.fillStyle(0xffffcc); g.fillRect(4, 17, 6, 7)                // farol frente
    g.fillStyle(0xff3333); g.fillRect(70, 17, 6, 7)               // lanterna traseira
    // Para-choques
    g.fillStyle(0x888899); g.fillRect(4, 24, 4, 8); g.fillRect(72, 24, 4, 8)
    // Rodas (pneu + aro + cubo)
    g.fillStyle(0x1a1a1a); g.fillCircle(20, 37, 9); g.fillCircle(60, 37, 9)  // pneu
    g.fillStyle(0x555566); g.fillCircle(20, 37, 6); g.fillCircle(60, 37, 6)  // aro
    g.fillStyle(0x9999aa); g.fillCircle(20, 37, 2); g.fillCircle(60, 37, 2)  // cubo
    gen(KEYS.CARRO, 80, 46)

    // DIRT_BALL: projétil do Aspirador — torrão de terra 12×12
    clr()
    g.fillStyle(0x5a3a1a); g.fillCircle(6, 6, 6)
    g.fillStyle(0x7a5a2a); g.fillCircle(4, 4, 3)
    g.fillStyle(0x3a2010); g.fillCircle(8, 8, 2)
    gen(KEYS.DIRT_BALL, 12, 12)

    // BLADE: pá giratória do Wall-E — cruz ciana 12×12
    clr()
    g.lineStyle(2.5, 0x22ccff, 1)
    g.beginPath(); g.moveTo(2, 6); g.lineTo(10, 6); g.strokePath()   // linha horizontal
    g.beginPath(); g.moveTo(6, 2); g.lineTo(6, 10);  g.strokePath()  // linha vertical
    g.lineStyle(1, 0x88eeff, 0.7)
    g.beginPath(); g.moveTo(3, 3); g.lineTo(9, 9);   g.strokePath()  // diagonal
    g.beginPath(); g.moveTo(9, 3); g.lineTo(3, 9);   g.strokePath()  // diagonal
    gen(KEYS.BLADE, 12, 12)

    // BOMB: projétil do Drone — círculo preto com faísca laranja 10×10
    clr()
    g.fillStyle(0x111111); g.fillCircle(5, 5, 5)
    g.lineStyle(1, 0x333333); g.strokeCircle(5, 5, 5)
    g.fillStyle(0xff8800); g.fillTriangle(7, 0, 10, 4, 5, 2)
    g.fillStyle(0xffcc00); g.fillTriangle(8, 1, 10, 3, 7, 1)
    gen(KEYS.BOMB, 10, 10)

    // LASER: projétil do Drone — linha vermelha fina 16×4
    clr()
    g.fillStyle(0xff0000); g.fillRect(0, 1, 16, 2)
    g.fillStyle(0xff6666); g.fillRect(0, 1, 4, 2)
    g.fillStyle(0xffaaaa); g.fillRect(0, 1, 2, 2)
    gen(KEYS.LASER, 16, 4)

    // ── PARALLAX BACKGROUNDS ───────────────────────────────────────────────────

    // bg_rua_1: céu azul — gradiente 2 stops + 1 nuvem
    clr()
    g.fillStyle(0x87ceeb); g.fillRect(0, 0, 200, 320)
    g.fillStyle(0xd4eeff); g.fillRect(0, 320, 200, 130)
    g.fillStyle(0xffffff, 0.7); g.fillEllipse(90, 90, 120, 36)
    gen(KEYS.BG_RUA_1, 200, 450)

    // bg_rua_2: 2 fachadas de prédio com janelas e sacadas (400px)
    clr()
    // Prédio A (esquerda)
    g.fillStyle(0x8a9aaa); g.fillRect(0, 100, 185, 350)
    g.fillStyle(0x9aaabb); g.fillRect(0, 96, 185, 6)
    // Caixa d'água no topo
    g.fillStyle(0x6a7a88); g.fillRect(60, 60, 50, 40)
    g.fillStyle(0x5a6a78); g.fillRect(80, 54, 12, 8)
    // Janelas prédio A (3 colunas × 3 linhas)
    ;([[18,130],[68,130],[118,130],[18,210],[68,210],[118,210],[18,290],[68,290],[118,290]] as [number,number][]).forEach(([wx,wy]) => {
      g.fillStyle(0xffe8a0, 0.75); g.fillRect(wx, wy, 36, 52)
      g.fillStyle(0x7ab0d0, 0.3); g.fillRect(wx, wy, 36, 52)
      g.fillStyle(0x8a9aaa); g.fillRect(wx+18, wy, 2, 52)
      g.fillStyle(0x8a9aaa); g.fillRect(wx, wy+26, 36, 2)
    })
    // Sacada prédio A
    g.fillStyle(0x788898); g.fillRect(0, 270, 185, 6)
    ;[10,30,50,70,90,110,130,150,170].forEach((px: number) => {
      g.fillStyle(0x8898a8); g.fillRect(px, 276, 4, 24)
    })
    // Prédio B (direita)
    g.fillStyle(0x7a8a98); g.fillRect(200, 140, 200, 310)
    g.fillStyle(0x8a9aa8); g.fillRect(200, 136, 200, 6)
    // Janelas prédio B
    ;([[212,170],[268,170],[324,170],[212,250],[268,250],[324,250],[212,330],[268,330],[324,330]] as [number,number][]).forEach(([wx,wy]) => {
      g.fillStyle(0x6a9ab8, 0.8); g.fillRect(wx, wy, 40, 56)
      g.fillStyle(0x7a8a98); g.fillRect(wx+20, wy, 2, 56)
      g.fillStyle(0x7a8a98); g.fillRect(wx, wy+28, 40, 2)
    })
    // AC em algumas janelas
    g.fillStyle(0x556678); g.fillRect(212, 226, 18, 10)
    g.fillStyle(0x556678); g.fillRect(324, 306, 18, 10)
    gen(KEYS.BG_RUA_2, 400, 450)

    // bg_rua_3: calçada paralelepípedo + poste + grade baixa (400px)
    clr()
    // Calçada
    g.fillStyle(0xb8b8b8); g.fillRect(0, 395, 400, 55)
    g.fillStyle(0x909090); g.fillRect(0, 393, 400, 4)
    // Paralelepípedos — grade de blocos
    ;[0,1,2].forEach((row: number) => {
      const y = 397 + row * 17
      const offset = (row % 2) * 22
      ;[0,44,88,132,176,220,264,308,352,396].forEach((px: number) => {
        g.fillStyle(row % 2 === 0 ? 0xb0b0b0 : 0xb8b4b0)
        g.fillRect(px + offset, y, 42, 15)
        g.fillStyle(0x888888); g.fillRect(px + offset, y, 42, 1)
        g.fillStyle(0x888888); g.fillRect(px + offset + 42, y, 2, 15)
      })
    })
    // Guia / meio-fio
    g.fillStyle(0xfafafa); g.fillRect(0, 393, 400, 2)
    // Poste de luz esquerdo
    g.fillStyle(0x4a4a4a); g.fillRect(90, 280, 7, 115)
    g.fillStyle(0x3a3a3a); g.fillRect(76, 280, 34, 6)
    g.fillStyle(0x555555); g.fillRect(106, 295, 30, 5)
    g.fillStyle(0xffe880, 0.6); g.fillEllipse(122, 293, 40, 18)
    // Poste direito
    g.fillStyle(0x4a4a4a); g.fillRect(280, 300, 7, 95)
    g.fillStyle(0x3a3a3a); g.fillRect(266, 300, 34, 6)
    g.fillStyle(0x555555); g.fillRect(296, 313, 28, 5)
    g.fillStyle(0xffe880, 0.5); g.fillEllipse(311, 312, 36, 16)
    // Grade baixa de jardim (esquerda)
    g.fillStyle(0x3a3a3a); g.fillRect(0, 360, 60, 6)
    ;[0,12,24,36,48,60].forEach((px: number) => {
      g.fillStyle(0x4a4a4a); g.fillRect(px, 340, 4, 26)
    })
    gen(KEYS.BG_RUA_3, 400, 450)

    // bg_praca_1: céu azul claro — gradiente 2 stops + 1 nuvem
    clr()
    g.fillStyle(0xa8d8ea); g.fillRect(0, 0, 200, 300)
    g.fillStyle(0xd9eeff); g.fillRect(0, 300, 200, 150)
    g.fillStyle(0xffffff, 0.6); g.fillEllipse(80, 70, 100, 30)
    gen(KEYS.BG_PRACA_1, 200, 450)

    // bg_praca_2: colinas + cerca de madeira + árvores de copa redonda (400px)
    clr()
    // Colinas de fundo
    g.fillStyle(0x6a8a5a); g.fillEllipse(100, 470, 300, 130)
    g.fillStyle(0x7a9a6a); g.fillEllipse(300, 480, 320, 120)
    g.fillStyle(0x8aaa7a); g.fillEllipse(200, 490, 260, 100)
    // Cerca de madeira — 2 rails + postes
    g.fillStyle(0xa07840); g.fillRect(0, 310, 400, 10)
    g.fillStyle(0x906830); g.fillRect(0, 310, 400, 3)
    g.fillStyle(0xa07840); g.fillRect(0, 335, 400, 10)
    ;[0,30,60,90,120,150,180,210,240,270,300,330,360,390].forEach((px: number) => {
      g.fillStyle(0x886028); g.fillRect(px, 295, 14, 65)
      g.fillStyle(0xa07840); g.fillRect(px, 295, 14, 4)
    })
    // Árvore 1 (copa redonda)
    g.fillStyle(0x5a3a18); g.fillRect(58, 220, 8, 95)
    g.fillStyle(0x3a6830); g.fillEllipse(62, 210, 60, 70)
    g.fillStyle(0x4a7838); g.fillEllipse(55, 198, 40, 48)
    // Arbustos entre postes
    g.fillStyle(0x4a7a3a); g.fillEllipse(170, 312, 50, 32)
    g.fillStyle(0x5a8a4a); g.fillEllipse(162, 308, 34, 24)
    // Árvore 2
    g.fillStyle(0x5a3a18); g.fillRect(318, 215, 8, 100)
    g.fillStyle(0x3a6830); g.fillEllipse(322, 205, 64, 72)
    g.fillStyle(0x4a7838); g.fillEllipse(315, 194, 44, 50)
    // Arbusto direita
    g.fillStyle(0x4a7a3a); g.fillEllipse(360, 312, 56, 30)
    gen(KEYS.BG_PRACA_2, 400, 450)

    // bg_praca_3: gramado + trilha de terra + pedras + tufos (400px)
    clr()
    // Gramado base
    g.fillStyle(0x5a8a4a); g.fillRect(0, 390, 400, 60)
    g.fillStyle(0x4a7a3a); g.fillRect(0, 388, 400, 4)
    // Trilha de terra central
    g.fillStyle(0xb08848); g.fillRect(120, 390, 160, 60)
    g.fillStyle(0xa07838); g.fillRect(120, 388, 160, 4)
    // Pedras na trilha
    ;[130,160,195,228,260].forEach((px: number) => {
      g.fillStyle(0x989088); g.fillEllipse(px, 410, 12, 8)
    })
    ;[145,178,212,244].forEach((px: number) => {
      g.fillStyle(0x8a8278); g.fillEllipse(px, 425, 10, 7)
    })
    // Tufos de grama (esquerda da trilha)
    ;[10,45,80].forEach((px: number) => {
      g.fillStyle(0x4a8a3a); g.fillRect(px,    388, 4, 10)
      g.fillStyle(0x5a9a48); g.fillRect(px+6,  385, 4, 13)
      g.fillStyle(0x4a8a3a); g.fillRect(px+12, 389, 4, 9)
    })
    // Tufos de grama (direita da trilha)
    ;[300,340,375].forEach((px: number) => {
      g.fillStyle(0x4a8a3a); g.fillRect(px,    388, 4, 10)
      g.fillStyle(0x5a9a48); g.fillRect(px+6,  385, 4, 13)
      g.fillStyle(0x4a8a3a); g.fillRect(px+12, 389, 4, 9)
    })
    // Margem da trilha — sombra leve
    g.fillStyle(0x4a6a38, 0.5); g.fillRect(116, 388, 6, 62)
    g.fillStyle(0x4a6a38, 0.5); g.fillRect(278, 388, 6, 62)
    gen(KEYS.BG_PRACA_3, 400, 450)

    // bg_mercado_1: pôr do sol — 2 stops dessaturados
    clr()
    g.fillStyle(0xd08840); g.fillRect(0, 0, 200, 200)
    g.fillStyle(0xc8a040); g.fillRect(0, 200, 200, 250)
    gen(KEYS.BG_MERCADO_1, 200, 450)

    // bg_mercado_2: toldos listrados coloridos + fachada de loja (400px)
    clr()
    // Fachada da loja — madeira aquecida
    g.fillStyle(0x7a5a30); g.fillRect(0, 160, 400, 290)
    g.fillStyle(0x6a4a20); g.fillRect(0, 156, 400, 6)
    // Toldo 1 (vermelho/amarelo)
    ;[0,40,80,120,160].forEach((px: number) => {
      g.fillStyle(px % 80 === 0 ? 0xd03020 : 0xf0b020)
      g.fillRect(px, 100, 40, 62)
    })
    g.fillStyle(0x8a1a08); g.fillRect(0, 100, 200, 6)
    // Franjas do toldo 1
    ;[4,16,28,40,52,64,76,88,100,112,124,136,148,160,172,184,196].forEach((px: number) => {
      g.fillStyle(0xd03020); g.fillRect(px, 160, 6, 12)
    })
    // Toldo 2 (azul/branco)
    ;[200,240,280,320,360].forEach((px: number) => {
      g.fillStyle(px % 80 === 0 ? 0x2060c0 : 0xf0f0f0)
      g.fillRect(px, 120, 40, 42)
    })
    g.fillStyle(0x104890); g.fillRect(200, 120, 200, 6)
    ;[204,216,228,240,252,264,276,288,300,312,324,336,348,360,372,384,396].forEach((px: number) => {
      g.fillStyle(0x2060c0); g.fillRect(px, 160, 6, 10)
    })
    // Vitrine loja 1
    g.fillStyle(0x5a8898); g.fillRect(20, 175, 80, 100)
    g.fillStyle(0x4a7888); g.fillRect(60, 175, 2, 100)
    g.fillStyle(0x4a7888); g.fillRect(20, 225, 80, 2)
    // Produtos na vitrine 1
    g.fillStyle(0xd05030); g.fillRect(28, 235, 24, 32)
    g.fillStyle(0x30a050); g.fillRect(38, 230, 18, 38)
    g.fillStyle(0xf0c030); g.fillRect(68, 238, 22, 30)
    // Placa sobre vitrine 1
    g.fillStyle(0x9a7040); g.fillRect(18, 164, 86, 14)
    // Vitrine loja 2
    g.fillStyle(0x5a8898); g.fillRect(220, 190, 80, 100)
    g.fillStyle(0x4a7888); g.fillRect(260, 190, 2, 100)
    g.fillStyle(0x4a7888); g.fillRect(220, 240, 80, 2)
    // Produtos na vitrine 2
    g.fillStyle(0xe08020); g.fillRect(228, 248, 22, 34)
    g.fillStyle(0x6040c0); g.fillRect(252, 244, 18, 38)
    g.fillStyle(0xc03040); g.fillRect(278, 250, 16, 32)
    // Placa sobre vitrine 2
    g.fillStyle(0x9a7040); g.fillRect(218, 178, 86, 14)
    gen(KEYS.BG_MERCADO_2, 400, 450)

    // bg_mercado_3: piso cerâmico + borda de bancada de feira (400px)
    clr()
    // Piso de azulejo — grade 40×40
    ;[0,1,2,3,4,5,6,7,8,9,10].forEach((row: number) => {
      const y = 400 + row * 6  // comprimido: tile visual no near layer (base y=400)
      ;[0,1,2,3,4,5,6,7,8,9].forEach((col: number) => {
        const x = col * 40
        g.fillStyle(col % 2 === row % 2 ? 0xf4f0ea : 0xe8e4dc)
        g.fillRect(x, 400 + (row % 3) * 18, 38, 16)
        g.fillStyle(0xc8c4bc); g.fillRect(x, 400 + (row % 3) * 18, 38, 1)
        g.fillStyle(0xc8c4bc); g.fillRect(x + 38, 400 + (row % 3) * 18, 2, 16)
      })
    })
    // Piso principal — azulejos brancos/off-white (cobrindo y=397-450)
    ;[0,1,2].forEach((row: number) => {
      const y = 397 + row * 18
      ;[0,40,80,120,160,200,240,280,320,360].forEach((x: number) => {
        g.fillStyle(row === 1 ? 0xeceae4 : 0xf4f0ea)
        g.fillRect(x, y, 38, 16)
        g.fillStyle(0xbcb8b0); g.fillRect(x, y, 38, 1)
        g.fillStyle(0xbcb8b0); g.fillRect(x + 38, y, 2, 16)
      })
    })
    // Bancada de feira (borda inferior)
    g.fillStyle(0xd09050); g.fillRect(0, 350, 400, 14)
    g.fillStyle(0xc08040); g.fillRect(0, 348, 400, 4)
    g.fillStyle(0xe0a060); g.fillRect(0, 364, 400, 4)
    // Caixas de madeira sobre a bancada
    ;[20, 110, 220, 310].forEach((px: number) => {
      g.fillStyle(0x9a6828); g.fillRect(px, 310, 56, 42)
      g.fillStyle(0x7a5018); g.fillRect(px, 310, 56, 5)
      g.fillStyle(0x7a5018); g.fillRect(px, 335, 56, 4)
      g.fillStyle(0x7a5018); g.fillRect(px + 28, 310, 4, 42)
    })
    gen(KEYS.BG_MERCADO_3, 400, 450)

    // bg_boss_1: céu roxo-escuro + lua crescente + 3 estrelas
    clr()
    g.fillStyle(0x1a0a2e); g.fillRect(0, 0, 200, 280)
    g.fillStyle(0x2d1b4e); g.fillRect(0, 280, 200, 170)
    g.fillStyle(0xf0f0e0, 0.9); g.fillCircle(160, 60, 20)
    g.fillStyle(0x1a0a2e); g.fillCircle(152, 56, 16)
    g.fillStyle(0xffffff, 0.8)
    g.fillRect(30, 40, 2, 2); g.fillRect(80, 25, 2, 2); g.fillRect(50, 90, 2, 2)
    gen(KEYS.BG_BOSS_1, 200, 450)

    // bg_boss_2: parede de tijolos com tinta verde + graffiti (400px)
    clr()
    // Parede de tijolos — fileiras offset
    ;[0,1,2,3,4,5,6,7,8,9,10,11,12,13].forEach((row: number) => {
      const y = 0 + row * 32
      const offset = (row % 2) * 40
      const shade = row % 3 === 0 ? 0x3a2820 : row % 3 === 1 ? 0x352418 : 0x3e2c1e
      ;[-40,0,40,80,120,160,200,240,280,320,360,400].forEach((px: number) => {
        g.fillStyle(shade); g.fillRect(px + offset, y, 38, 14)
        g.fillStyle(0x281810, 0.4); g.fillRect(px + offset, y + 14, 38, 2)
        g.fillStyle(0x281810, 0.4); g.fillRect(px + offset + 38, y, 2, 14)
      })
    })
    // Tinta verde (metade inferior) sobre tijolos
    g.fillStyle(0x1e3020, 0.85); g.fillRect(0, 240, 400, 210)
    // Pintura descascando (bordas irregulares em tijolos mais escuros)
    ;[260,285,310].forEach((y: number) => {
      ;[30,110,210,320].forEach((x: number) => {
        g.fillStyle(0x3a2820, 0.6); g.fillRect(x, y, 38, 12)
      })
    })
    // Pichação — "X" grande
    g.fillStyle(0xd03820, 0.7)
    g.fillRect(60, 270, 6, 50); g.fillRect(60, 270, 50, 6)
    g.fillRect(104, 270, 6, 50); g.fillRect(60, 314, 50, 6)
    // Pichação linha horizontal
    g.fillStyle(0xf0f040, 0.5); g.fillRect(200, 295, 80, 5)
    g.fillStyle(0xf0f040, 0.5); g.fillRect(200, 310, 60, 4)
    // Cano enferrujado vertical
    g.fillStyle(0x8a4a20); g.fillRect(330, 140, 10, 310)
    g.fillStyle(0x7a3a10); g.fillRect(325, 200, 20, 8)
    g.fillStyle(0x7a3a10); g.fillRect(325, 310, 20, 8)
    gen(KEYS.BG_BOSS_2, 400, 450)

    // ── Apartamento backgrounds ──────────────────────────────────────────────

    // bg_apto_1: parede bege — gradiente 2 stops
    clr()
    g.fillStyle(0xf5e6c8); g.fillRect(0, 0, 200, 280)
    g.fillStyle(0xe8d4aa); g.fillRect(0, 280, 200, 170)
    gen(KEYS.BG_APTO_1, 200, 450)

    // bg_apto_2: parede apartamento — 2 janelas com cortinas + quadro + rodapé (400px)
    clr()
    // Janela esquerda
    g.fillStyle(0xc8b890); g.fillRect(20, 70, 110, 155)
    g.fillStyle(0x8ac0d8); g.fillRect(28, 78, 48, 141)
    g.fillStyle(0x8ac0d8); g.fillRect(80, 78, 48, 141)
    g.fillStyle(0xc8b890); g.fillRect(74, 78, 10, 141)
    g.fillStyle(0xc8b890); g.fillRect(20, 148, 110, 6)
    g.fillStyle(0xf5d890, 0.65); g.fillRect(20, 70, 20, 155)    // cortina esq
    g.fillStyle(0xf5d890, 0.65); g.fillRect(110, 70, 20, 155)   // cortina dir
    // Quadro central
    g.fillStyle(0x8a6840); g.fillRect(160, 90, 80, 108)
    g.fillStyle(0x70a868); g.fillRect(168, 98, 64, 92)
    g.fillStyle(0x507848); g.fillRect(168, 152, 64, 38)
    g.fillStyle(0x4a8ab0); g.fillRect(168, 98, 64, 42)
    g.fillStyle(0x3a6a30); g.fillRect(192, 145, 10, 45)
    // Janela direita
    g.fillStyle(0xc8b890); g.fillRect(280, 50, 110, 175)
    g.fillStyle(0x8ac0d8); g.fillRect(288, 58, 48, 161)
    g.fillStyle(0x8ac0d8); g.fillRect(340, 58, 48, 161)
    g.fillStyle(0xc8b890); g.fillRect(334, 58, 10, 161)
    g.fillStyle(0xc8b890); g.fillRect(280, 130, 110, 6)
    g.fillStyle(0xf5d890, 0.65); g.fillRect(280, 50, 20, 175)
    g.fillStyle(0xf5d890, 0.65); g.fillRect(370, 50, 20, 175)
    // Rodapé superior (chair rail)
    g.fillStyle(0xdecaa0); g.fillRect(0, 235, 400, 10)
    g.fillStyle(0xeedab0); g.fillRect(0, 231, 400, 5)
    gen(KEYS.BG_APTO_2, 400, 450)

    // bg_apto_3: piso parquet tábuas alternadas + rodapé (400px)
    clr()
    // Rodapé
    g.fillStyle(0xfaf2de); g.fillRect(0, 384, 400, 16)
    g.fillStyle(0xe0ccaa); g.fillRect(0, 384, 400, 4)
    g.fillStyle(0xf0e0c0); g.fillRect(0, 396, 400, 4)
    // Fileiras de tábuas — 3 cores alternadas, juntas staggered
    ;[
      { y: 400, color: 0x9a7230, shift: 0   },
      { y: 413, color: 0x876018, shift: 80  },
      { y: 426, color: 0xa07838, shift: 40  },
      { y: 439, color: 0x886020, shift: 120 },
    ].forEach(({ y, color, shift }) => {
      ;[-shift, 120-shift, 240-shift, 360-shift].forEach((px: number) => {
        g.fillStyle(color);            g.fillRect(px,       y,  118, 12)
        g.fillStyle(color + 0x080604); g.fillRect(px,       y,  118,  3)
        g.fillStyle(0x503810, 0.35);   g.fillRect(px + 118, y,    2, 12)
      })
    })
    gen(KEYS.BG_APTO_3, 400, 450)

    // bg_apto_boss_1: azulejos brancos + luz de janela
    clr()
    g.fillStyle(0xf0f0f0); g.fillRect(0, 0, 200, 450)
    ;[30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390, 420].forEach((y: number) => {
      g.fillStyle(0xdddddd); g.fillRect(0, y, 200, 1)
    })
    ;[30, 60, 90, 120, 150, 180].forEach((x: number) => {
      g.fillStyle(0xdddddd); g.fillRect(x, 0, 1, 450)
    })
    g.fillStyle(0xfffff8, 0.3); g.fillRect(140, 0, 60, 200)
    gen(KEYS.BG_APTO_BOSS_1, 200, 450)

    // bg_apto_boss_2: parede de estacionamento — concreto + colunas + numeração (400px)
    clr()
    // Parede de concreto escuro
    g.fillStyle(0x545860); g.fillRect(0, 0, 400, 450)
    // Faixas horizontais de textura
    ;[60,120,180,240,300,360].forEach((y: number) => {
      g.fillStyle(0x4a4e56); g.fillRect(0, y, 400, 2)
    })
    // Colunas de concreto (pilares)
    ;[0, 132, 264, 396].forEach((px: number) => {
      g.fillStyle(0x60646c); g.fillRect(px, 0, 28, 450)
      g.fillStyle(0x50545c); g.fillRect(px, 0, 4, 450)
      g.fillStyle(0x686c74); g.fillRect(px + 24, 0, 4, 450)
    })
    // Luminária no teto
    ;[66, 198, 330].forEach((px: number) => {
      g.fillStyle(0xd8dce0); g.fillRect(px, 0, 60, 10)
      g.fillStyle(0xfff8d0, 0.6); g.fillRect(px + 2, 2, 56, 6)
    })
    // Marcações de vaga na parede (números)
    // "P1" simplificado
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(46, 160, 6, 40)   // P vertical
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(46, 160, 20, 6)   // P topo
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(46, 178, 20, 6)   // P meio
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(66, 160, 6, 24)   // P arco
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(76, 160, 6, 40)   // 1
    // "P2"
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(178, 160, 6, 40)
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(178, 160, 20, 6)
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(178, 178, 20, 6)
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(198, 160, 6, 24)
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(178, 194, 26, 6)  // 2 base
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(198, 178, 6, 22)  // 2 diagonal
    g.fillStyle(0xf0f0c0, 0.8); g.fillRect(178, 178, 20, 6)  // 2 meio
    // Seta de direção no piso (simplificada)
    g.fillStyle(0xf0f040, 0.7); g.fillRect(290, 350, 8, 60)  // haste
    g.fillStyle(0xf0f040, 0.7); g.fillTriangle(286, 350, 302, 350, 294, 330)
    gen(KEYS.BG_APTO_BOSS_2, 400, 450)

    // bg_apto_boss_3: piso de asfalto + linhas amarelas de estacionamento (400px)
    clr()
    // Asfalto escuro base (cobre todo o canvas)
    g.fillStyle(0x383c40); g.fillRect(0, 0, 400, 450)
    // Textura de asfalto — granulação fina
    ;[40,90,140,190,240,290,340,390].forEach((y: number) => {
      ;[20,70,120,170,220,270,320,370].forEach((x: number) => {
        g.fillStyle(0x404448); g.fillRect(x, y, 18, 6)
      })
    })
    // Manchas de óleo
    g.fillStyle(0x2c3034, 0.6); g.fillEllipse(80, 340, 60, 20)
    g.fillStyle(0x2c3034, 0.6); g.fillEllipse(260, 410, 50, 16)
    // Linhas amarelas de vagas (verticais no near layer = horizontais no chão)
    ;[0, 133, 266, 399].forEach((px: number) => {
      g.fillStyle(0xf0d020); g.fillRect(px, 380, 6, 70)
    })
    // Linha branca de limite (borda superior do near layer)
    g.fillStyle(0xe8e8e8); g.fillRect(0, 375, 400, 6)
    // Zebrado de entrada de vaga
    ;[0,20,40,60,80,100].forEach((i: number) => {
      g.fillStyle(i % 2 === 0 ? 0xf0d020 : 0x383c40)
      g.fillRect(i * 6, 368, 6, 8)
    })
    gen(KEYS.BG_APTO_BOSS_3, 400, 450)

    // ── BACKGROUNDS — EXTERIOR DO PRÉDIO ──────────────────────────────────────
    // BG_EXT_1: céu noturno azul-escuro + lua cheia
    clr()
    g.fillStyle(0x0a1628); g.fillRect(0, 0, 480, 280)
    g.fillStyle(0x1a2a44); g.fillRect(0, 280, 480, 170)
    g.fillStyle(0xfffff0, 0.9); g.fillCircle(380, 70, 28)
    gen(KEYS.BG_EXT_1, 480, 450)

    // BG_EXT_2: fachada de prédio + 6 janelas iluminadas
    clr()
    g.fillStyle(0x404850); g.fillRect(100, 100, 280, 350)
    ;[
      [130, 140], [220, 140], [310, 140],
      [130, 230], [220, 230], [310, 230],
    ].forEach(([wx, wy]: number[]) => {
      g.fillStyle(0xffe8a0, 0.8); g.fillRect(wx, wy, 50, 70)
    })
    gen(KEYS.BG_EXT_2, 480, 450)

    // BG_EXT_3: grades + arbustos + calçada
    clr()
    g.fillStyle(0x606060); g.fillRect(0, 400, 480, 50)
    g.fillStyle(0x505050); g.fillRect(0, 398, 480, 4)
    ;[0, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400, 440].forEach((px: number) => {
      g.fillStyle(0x333333); g.fillRect(px, 300, 6, 102)
    })
    g.fillStyle(0x333333); g.fillRect(0, 300, 480, 6)
    g.fillStyle(0x2a3a1a); g.fillEllipse(80, 395, 80, 40)
    g.fillStyle(0x2a3a1a); g.fillEllipse(380, 395, 90, 42)
    gen(KEYS.BG_EXT_3, 480, 450)

    // ── BACKGROUNDS — PÁTIO INTERIOR ─────────────────────────────────────────
    // BG_PATIO_1: céu cinza-azul + 1 nuvem
    clr()
    g.fillStyle(0x5a6a7a); g.fillRect(0, 0, 480, 280)
    g.fillStyle(0x8a9aaa); g.fillRect(0, 280, 480, 170)
    g.fillStyle(0xcccccc, 0.5); g.fillEllipse(200, 80, 120, 32)
    gen(KEYS.BG_PATIO_1, 480, 450)

    // BG_PATIO_2: muro de tijolo — fiadas alternadas
    clr()
    const bH = 18, bW = 60, mortH = 3, mortW = 3
    let row = 0
    for (let y = 200; y < 450; y += bH + mortH) {
      const offset = (row % 2 === 0) ? 0 : bW / 2
      for (let x = -offset; x < 480; x += bW + mortW) {
        g.fillStyle(row % 2 === 0 ? 0x7a5a4a : 0x6a4a3a)
        g.fillRect(x, y, bW, bH)
      }
      row++
    }
    gen(KEYS.BG_PATIO_2, 480, 450)

    // BG_PATIO_3: paralelepípedo + varal com 2 peças de roupa
    clr()
    g.fillStyle(0x888888); g.fillRect(0, 400, 480, 50)
    ;[0, 48, 92, 140, 192, 240, 290, 340, 388, 438].forEach((px: number) => {
      g.fillStyle(0x666666); g.fillRect(px, 400, 2, 50)
    })
    ;[412, 430].forEach((py: number) => {
      g.fillStyle(0x666666); g.fillRect(0, py, 480, 2)
    })
    g.fillStyle(0x888888); g.fillRect(60, 300, 360, 3)
    g.fillStyle(0x555555); g.fillRect(60, 290, 4, 115)
    g.fillStyle(0x555555); g.fillRect(416, 290, 4, 115)
    g.fillStyle(0x4488cc); g.fillRect(140, 303, 30, 45)
    g.fillStyle(0xcc4444); g.fillRect(290, 303, 25, 40)
    gen(KEYS.BG_PATIO_3, 480, 450)

    // ── BACKGROUNDS — TELHADO ────────────────────────────────────────────────
    // BG_TELHADO_1: noturno profundo + lua + 8 estrelas
    clr()
    g.fillStyle(0x080818); g.fillRect(0, 0, 480, 300)
    g.fillStyle(0x141428); g.fillRect(0, 300, 480, 150)
    g.fillStyle(0xf0f0e0, 0.9); g.fillCircle(400, 80, 24)
    const tStars: number[][] = [[40,30],[120,60],[200,25],[280,50],[60,100],[160,80],[320,35],[440,65]]
    tStars.forEach(([sx, sy]: number[]) => { g.fillStyle(0xffffff, 0.7); g.fillRect(sx, sy, 2, 2) })
    gen(KEYS.BG_TELHADO_1, 480, 450)

    // BG_TELHADO_2: caixa d'água + 2 antenas de TV
    clr()
    g.fillStyle(0x3a3a4a); g.fillRect(60, 240, 70, 60)
    g.fillStyle(0x2a2a3a); g.fillRect(60, 240, 70, 6)
    g.fillStyle(0x2a2a3a); g.fillRect(88, 220, 14, 22)
    g.fillStyle(0x2a2a2a); g.fillRect(260, 200, 4, 120)
    g.fillStyle(0x2a2a2a); g.fillRect(240, 210, 44, 3)
    g.fillStyle(0x2a2a2a); g.fillRect(360, 220, 4, 100)
    g.fillStyle(0x2a2a2a); g.fillRect(344, 230, 36, 3)
    gen(KEYS.BG_TELHADO_2, 480, 450)

    // BG_TELHADO_3: superfície de telhas + calha
    clr()
    ;[0, 1, 2, 3].forEach((i: number) => {
      g.fillStyle(i % 2 === 0 ? 0x4a3a2a : 0x3a2a1a)
      g.fillRect(0, 380 + i * 20, 480, 20)
    })
    g.fillStyle(0x606060); g.fillRect(0, 358, 480, 14)
    g.fillStyle(0x505050); g.fillRect(0, 356, 480, 4)
    ;[0, 60, 120, 180, 240, 300, 360, 420].forEach((px: number) => {
      g.fillStyle(0x2a1a0a, 0.4); g.fillRect(px, 380, 2, 70)
    })
    gen(KEYS.BG_TELHADO_3, 480, 450)

    // bg_boss_3: concreto rachado + sacos de lixo + sarjeta (400px)
    clr()
    // Concreto escuro base
    g.fillStyle(0x2a2e32); g.fillRect(0, 0, 400, 450)
    // Textura de concreto — blocos irregulares
    ;[0,50,100,150,200,250,300,350].forEach((y: number) => {
      ;[0,60,130,200,275,340].forEach((x: number) => {
        g.fillStyle(0x262a2e); g.fillRect(x, y, 58, 48)
        g.fillStyle(0x303438); g.fillRect(x+2, y+2, 54, 44)
      })
    })
    // Rachaduras no concreto
    g.fillStyle(0x1a1e22); g.fillRect(40,  200, 2, 80)
    g.fillStyle(0x1a1e22); g.fillRect(42,  240, 30, 2)
    g.fillStyle(0x1a1e22); g.fillRect(180, 150, 2, 60)
    g.fillStyle(0x1a1e22); g.fillRect(182, 180, 20, 2)
    g.fillStyle(0x1a1e22); g.fillRect(310, 300, 2, 90)
    g.fillStyle(0x1a1e22); g.fillRect(290, 350, 25, 2)
    // Sarjeta (canal de dreno no fundo)
    g.fillStyle(0x1e2226); g.fillRect(0, 430, 400, 20)
    g.fillStyle(0x141618); g.fillRect(0, 432, 400, 4)
    ;[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390].forEach((px: number) => {
      g.fillStyle(0x282c30); g.fillRect(px, 430, 20, 20)
    })
    // Saco de lixo esquerdo
    g.fillStyle(0x1a2818); g.fillEllipse(60, 408, 56, 46)
    g.fillStyle(0x223220); g.fillEllipse(56, 394, 34, 22)
    g.fillStyle(0x1a2818); g.fillRect(54, 382, 10, 14)
    // Saco de lixo direito
    g.fillStyle(0x1a2818); g.fillEllipse(320, 414, 62, 42)
    g.fillStyle(0x223220); g.fillEllipse(316, 400, 38, 20)
    g.fillStyle(0x1a2818); g.fillRect(314, 388, 10, 14)
    // Puddle (poça escura)
    g.fillStyle(0x303840, 0.7); g.fillEllipse(190, 420, 70, 18)
    gen(KEYS.BG_BOSS_3, 400, 450)

    // ── Rua Noite backgrounds (World 3) ────────────────────────────────────────

    // BG_RUA_NOITE_1: céu roxo-azulado noturno + 2 estrelas + luar
    clr()
    g.fillStyle(0x0e0a1e); g.fillRect(0, 0, 480, 300)
    g.fillStyle(0x1a1232); g.fillRect(0, 300, 480, 150)
    g.fillStyle(0x8888cc, 0.15); g.fillEllipse(240, 330, 300, 60)
    g.fillStyle(0xffffff, 0.6); g.fillRect(60, 40, 2, 2); g.fillRect(300, 70, 2, 2)
    gen(KEYS.BG_RUA_NOITE_1, 480, 450)

    // BG_RUA_NOITE_2: prédios escuros com janelas iluminadas tênues
    clr()
    g.fillStyle(0x18141e); g.fillRect(0, 160, 130, 290)
    g.fillStyle(0xffe880, 0.5); g.fillRect(15, 185, 22, 30); g.fillRect(55, 185, 22, 30); g.fillRect(95, 185, 22, 30)
    g.fillStyle(0xffe880, 0.5); g.fillRect(15, 235, 22, 30); g.fillRect(95, 235, 22, 30)
    g.fillStyle(0x18141e); g.fillRect(150, 200, 150, 250)
    g.fillStyle(0xffe880, 0.5); g.fillRect(165, 225, 22, 30); g.fillRect(220, 225, 22, 30); g.fillRect(275, 225, 22, 30)
    g.fillStyle(0xffe880, 0.5); g.fillRect(165, 275, 22, 30)
    g.fillStyle(0x18141e); g.fillRect(315, 180, 165, 270)
    g.fillStyle(0xffe880, 0.5); g.fillRect(330, 205, 22, 30); g.fillRect(380, 205, 22, 30); g.fillRect(440, 205, 22, 30)
    g.fillStyle(0xffe880, 0.5); g.fillRect(330, 255, 22, 30); g.fillRect(440, 255, 22, 30)
    gen(KEYS.BG_RUA_NOITE_2, 480, 450)

    // BG_RUA_NOITE_3: calçada + poste com halo + grade baixa
    clr()
    g.fillStyle(0x4a4a5a); g.fillRect(0, 400, 480, 50)
    g.fillStyle(0x3a3a4a); g.fillRect(0, 398, 480, 4)
    g.fillStyle(0x888888, 0.9); g.fillRect(200, 300, 6, 102)
    g.fillStyle(0x888888, 0.9); g.fillRect(186, 300, 34, 5)
    g.fillStyle(0xffe080, 0.2); g.fillEllipse(220, 295, 70, 40)
    g.fillStyle(0x555565); g.fillRect(0, 380, 480, 6)
    ;[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390, 420, 450].forEach((px: number) => {
      g.fillStyle(0x555565); g.fillRect(px, 355, 5, 32)
    })
    gen(KEYS.BG_RUA_NOITE_3, 480, 450)

    if (!this.textures.exists(KEYS.ASPIRADOR)) {
      // ── ASPIRADOR: robô aspirador (disco branco, vista lateral) ──────────────
      // Inspirado em robô Xiaomi: corpo oval achatado, sensor LiDAR laranja,
      // câmera ciano, ventilação lateral, rodas embaixo
      clr()
      const AW = 36, AH = 20
      // Sombra suave embaixo
      g.fillStyle(0xcccccc, 0.4)
      g.fillEllipse(AW / 2 + 1, AH - 1, AW - 4, 5)
      // Corpo principal — oval branco-gelo
      g.fillStyle(0xf4f4f4)
      g.fillEllipse(AW / 2, AH / 2 - 1, AW - 2, AH - 6)
      // Faixa divisória cinza (lateral do disco — vista de lado)
      g.fillStyle(0xbbbbbb)
      g.fillRect(3, AH / 2 + 1, AW - 6, 3)
      // Sensor LiDAR (domo laranja/âmbar — posicionado no terço esquerdo do topo)
      g.fillStyle(0xee7700)
      g.fillCircle(11, 5, 5)
      g.fillStyle(0xffaa22)
      g.fillCircle(10, 4, 3)
      g.fillStyle(0xffcc66)
      g.fillCircle(9, 3, 1)       // reflexo brilhante
      // Base do sensor LiDAR
      g.fillStyle(0xdddddd)
      g.fillRect(7, 8, 8, 2)
      // Câmera/olho (círculo ciano pequeno — lado direito)
      g.fillStyle(0x00ccff)
      g.fillCircle(24, 7, 2)
      g.fillStyle(0x88eeff)
      g.fillCircle(23, 6, 1)      // reflexo
      // Botão power (retângulo arredondado — extremo direito)
      g.fillStyle(0xdddddd)
      g.fillRect(28, 7, 5, 3)
      g.lineStyle(0.5, 0xaaaaaa); g.strokeRect(28, 7, 5, 3)
      // Ventilação (listras escuras — lado esquerdo)
      g.fillStyle(0x999999)
      g.fillRect(2, 10, 4, 1)
      g.fillRect(2, 12, 4, 1)
      g.fillRect(2, 14, 4, 1)
      g.fillRect(2, 16, 3, 1)
      // Rodas (elipses escuras embaixo)
      g.fillStyle(0x444444)
      g.fillEllipse(9,       AH - 2, 8, 4)   // roda esquerda
      g.fillEllipse(AW - 9,  AH - 2, 8, 4)   // roda direita
      g.fillStyle(0x666666)
      g.fillEllipse(9,      AH - 3, 5, 2)    // brilho roda esq
      g.fillEllipse(AW - 9, AH - 3, 5, 2)    // brilho roda dir
      // Gloss — reflexo suave na metade superior do disco (acabamento brilhante)
      g.fillStyle(0xffffff, 0.35)
      g.fillEllipse(AW / 2 - 1, AH / 2 - 4, AW - 10, 4)
      // Contorno suave do corpo
      g.lineStyle(1, 0xaaaaaa, 0.6)
      g.strokeEllipse(AW / 2, AH / 2 - 1, AW - 2, AH - 6)
      gen(KEYS.ASPIRADOR, AW, AH)
    }

    if (!this.textures.exists(KEYS.DRONE)) {
      // DRONE: quadricóptero — hélices em blur, corpo escuro, lente ciana, LED 32×18
      clr()
      // Hélices (discos em movimento — translúcidos) sobre os motores
      g.fillStyle(0x99aacc, 0.45); g.fillEllipse(5, 5, 11, 3); g.fillEllipse(27, 5, 11, 3)
      // Braços + motores
      g.fillStyle(0x20273a); g.fillRect(3, 8, 26, 2)
      g.fillStyle(0x343c56); g.fillRect(1, 5, 7, 3); g.fillRect(24, 5, 7, 3)
      // Corpo
      g.fillStyle(0x333a4e); g.fillRect(10, 6, 12, 9)
      g.fillStyle(0x474f6c); g.fillRect(11, 6, 10, 3)       // brilho superior
      g.lineStyle(1, 0x5560aa); g.strokeRect(10, 6, 12, 9)
      // Gimbal + lente da câmera
      g.fillStyle(0x12161f); g.fillRect(13, 12, 6, 5)
      g.fillStyle(0x22ccff); g.fillCircle(16, 15, 2)
      g.fillStyle(0x9beeff); g.fillCircle(15, 14, 1)         // reflexo
      // LED vermelho
      g.fillStyle(0xff4444); g.fillRect(19, 8, 2, 2)
      gen(KEYS.DRONE, 32, 18)
    }

    // ZELADOR_BOSS → carregado via preload() como imagem Pixel Lab
    if (!this.textures.exists(KEYS.ZELADOR)) {
      // ── ZELADOR: humano com macacão azul + vassoura (68×68, igual aos NPCs) ──────
      // Canvas 68×68 e enquadramento compatível com HumanEnemy (scale 1.4):
      // personagem ~28×44px, centrado, pés perto da base.
      clr()
      const SKIN = 0xd9a066, SKIN_SH = 0xb87a46
      const DENIM = 0x3a5a8a, DENIM_SH = 0x2b466e
      // Vassoura (atrás da mão direita): cabo + cerdas
      g.fillStyle(0x9a6a3a); g.fillRect(50, 22, 3, 30)        // cabo de madeira
      g.fillStyle(0x7a4f28); g.fillRect(50, 22, 1, 30)        // sombra do cabo
      g.fillStyle(0xe0c060); g.fillRect(45, 50, 12, 8)        // cerdas
      g.fillStyle(0xc8a030)
      for (let i = 0; i < 6; i++) g.fillRect(46 + i * 2, 50, 1, 8)  // fios das cerdas
      // Boné
      g.fillStyle(0x2a7a7a); g.fillRect(25, 14, 17, 5)
      g.fillStyle(0x1f5e5e); g.fillRect(23, 18, 21, 2)        // aba
      // Cabeça
      g.fillStyle(SKIN);    g.fillRect(27, 19, 13, 10)
      g.fillStyle(SKIN_SH); g.fillRect(37, 19, 3, 10)         // sombra lateral
      g.fillStyle(0x2a2320); g.fillRect(30, 23, 2, 2); g.fillRect(35, 23, 2, 2)  // olhos
      // Pescoço
      g.fillStyle(SKIN_SH); g.fillRect(31, 28, 7, 2)
      // Torso / macacão
      g.fillStyle(DENIM);    g.fillRect(24, 30, 20, 17)
      g.fillStyle(DENIM_SH); g.fillRect(24, 30, 20, 2)        // topo
      g.fillStyle(0x4a6a9a); g.fillRect(27, 33, 11, 9)        // peitilho claro
      g.fillStyle(0xc8c860); g.fillRect(29, 35, 2, 2); g.fillRect(34, 35, 2, 2)  // botões
      // Braços + mãos
      g.fillStyle(DENIM);  g.fillRect(18, 31, 6, 13)
      g.fillStyle(SKIN);   g.fillRect(18, 43, 6, 4)           // mão esquerda
      g.fillStyle(DENIM);  g.fillRect(44, 31, 6, 12)
      g.fillStyle(SKIN);   g.fillRect(45, 42, 6, 4)           // mão direita (na vassoura)
      // Pernas
      g.fillStyle(DENIM_SH); g.fillRect(26, 47, 8, 11); g.fillRect(36, 47, 8, 11)
      g.fillStyle(DENIM);    g.fillRect(26, 47, 3, 11); g.fillRect(36, 47, 3, 11)  // brilho frontal
      // Botas
      g.fillStyle(0x3a2a1a); g.fillRect(25, 57, 10, 4); g.fillRect(35, 57, 10, 4)
      gen(KEYS.ZELADOR, 68, 68)
    }

    // CHAVE — chave metálica dourada/prata (projéctil do Zelador Boss)
    clr()
    g.fillStyle(0xd4af37); g.fillRect(0, 1, 8, 4)             // cabo da chave
    g.fillStyle(0xd4af37); g.fillRect(8, 0, 4, 6)             // cabeça da chave
    g.fillStyle(0xd4af37); g.fillRect(10, 2, 2, 2)             // dente 1
    g.fillStyle(0xc0c0c0); g.fillRect(1, 2, 6, 2)             // brilho prata no cabo
    gen(KEYS.CHAVE, 12, 6)

    // HUGO, SEGURANCA, PORTEIRO → carregados via preload() como imagens Pixel Lab

    if (!this.textures.exists(KEYS.SEGURANCA_MOTO)) {
      // ── VEÍCULO — SEGURANÇA EM MOTO (moto esportiva + rider + farol) ──────────
      // Vista lateral, apontando para a ESQUERDA (sentido do movimento). Sombreada
      // com brilhos para dar volume, aros com cubo/raios, feixe do farol e escape.
      clr()
      const WB = 18, WF = 46, WY = 38, WR = 10  // rodas: traseira x=18, dianteira x=46

      // Sombra no chão
      g.fillStyle(0x000000, 0.25); g.fillEllipse(32, 48, 48, 6)

      // Feixe do farol (cone amarelo suave para a esquerda)
      g.fillStyle(0xffee66, 0.18); g.fillTriangle(8, 22, 0, 12, 0, 34)

      // Rodas — pneu, aro, cubo e raios
      for (const wx of [WB, WF]) {
        g.fillStyle(0x0d0d0d); g.fillCircle(wx, WY, WR)       // pneu
        g.fillStyle(0x2c2c34); g.fillCircle(wx, WY, WR - 3)   // aro escuro
        g.lineStyle(1, 0x6a6a7a)
        g.lineBetween(wx - 6, WY, wx + 6, WY)                 // raios
        g.lineBetween(wx, WY - 6, wx, WY + 6)
        g.lineBetween(wx - 4, WY - 4, wx + 4, WY + 4)
        g.lineBetween(wx - 4, WY + 4, wx + 4, WY - 4)
        g.fillStyle(0x9aa0b0); g.fillCircle(wx, WY, 2)        // cubo metálico
      }

      // Chassis / corpo da moto (azul-escuro policial, com brilho superior)
      g.fillStyle(0x1a2238); g.fillRect(14, 24, 32, 12)      // bloco central do motor
      g.fillStyle(0x24314f); g.fillRect(8, 19, 40, 8)        // tanque/carenagem
      g.fillStyle(0x3a4e7e); g.fillRect(9, 19, 38, 2)        // brilho no topo do tanque
      // Rabeta traseira elevada
      g.fillStyle(0x24314f); g.fillRect(40, 16, 12, 6)
      g.fillStyle(0x3a4e7e); g.fillRect(40, 16, 12, 2)
      // Banco
      g.fillStyle(0x111117); g.fillRect(34, 17, 12, 4)
      // Escape (cano cromado para trás-direita)
      g.fillStyle(0x8a8a96); g.fillRect(46, 32, 10, 3)
      g.fillStyle(0xc0c0cc); g.fillRect(46, 32, 10, 1)       // brilho do cromado
      // Garfo dianteiro + guidão
      g.lineStyle(2, 0x3a3a46)
      g.lineBetween(46, 28, 42, 18)                          // garfo
      g.lineBetween(40, 18, 46, 16)                          // guidão

      // Farol (frente → esquerda)
      g.fillStyle(0xffee44); g.fillEllipse(8, 22, 10, 8)     // lente amarela
      g.fillStyle(0xffffff, 0.75); g.fillEllipse(7, 21, 4, 3) // brilho

      // ── Piloto (segurança) ──────────────────────────────────────────────────
      // Pernas dobradas sobre a moto
      g.fillStyle(0x1b2b40); g.fillRect(30, 22, 6, 10)       // coxa/perna
      g.fillStyle(0x111111); g.fillRect(28, 30, 6, 4)        // bota
      // Torso inclinado para frente (uniforme azul)
      g.fillStyle(0x2a3f5e); g.fillRect(24, 9, 15, 14)
      g.fillStyle(0x37527a); g.fillRect(24, 9, 15, 3)        // brilho no ombro
      g.fillStyle(0xcfd6e0); g.fillRect(26, 12, 4, 2)        // emblema/crachá
      // Braço estendido ao guidão
      g.fillStyle(0x2a3f5e); g.fillRect(34, 14, 9, 4)
      g.fillStyle(0x111111); g.fillRect(41, 15, 4, 4)        // luva na manopla
      // Capacete com visor
      g.fillStyle(0x15151c); g.fillCircle(30, 7, 6)          // casco
      g.fillStyle(0x0e0e14); g.fillRect(24, 6, 7, 4)         // queixeira
      g.fillStyle(0xffcc00); g.fillRect(25, 5, 7, 3)         // visor dourado
      g.fillStyle(0xffffff, 0.5); g.fillRect(25, 5, 3, 1)    // reflexo no visor
      gen(KEYS.SEGURANCA_MOTO, 60, 50)
    }

    // ── DECORAÇÕES NOVAS — APARTAMENTO INTERIOR ──────────────────────────────
    // QUADRO: quadro/pintura pendurado na parede (48×36)
    clr()
    g.fillStyle(0x6b3a10); g.fillRect(0, 0, 48, 36)          // moldura marrom
    g.fillStyle(0x8b5a30); g.fillRect(0, 0, 48, 4)           // topo moldura
    g.fillStyle(0x4a8a4a); g.fillRect(4, 4, 40, 28)          // fundo pintura (verde)
    g.fillStyle(0x6abccc); g.fillRect(4, 4, 40, 12)          // céu azul
    g.fillStyle(0x5a7a2a); g.fillRect(4, 16, 40, 10)         // colinas verdes
    g.fillStyle(0x4a6a1a); g.fillRect(4, 22, 40, 10)         // terra / base
    g.fillStyle(0x3a7a3a); g.fillCircle(16, 18, 5)           // árvore esq
    g.fillStyle(0x3a7a3a); g.fillCircle(30, 16, 4)           // árvore dir
    g.fillStyle(0xffee88); g.fillCircle(36, 7, 3)            // sol
    gen(KEYS.QUADRO, 48, 36)

    // PLANTA: vaso com planta grande (32×48)
    clr()
    g.fillStyle(0x8b5c2a); g.fillRect(6, 28, 20, 20)         // vaso
    g.fillStyle(0x6b3c0a); g.fillRect(4, 44, 24, 4)          // base vaso
    g.fillStyle(0xaa7040); g.fillRect(8, 30, 6, 4)           // detalhe vaso
    g.fillStyle(0x1a7a1a); g.fillCircle(16, 20, 14)          // folhagem base
    g.fillStyle(0x2a9a2a); g.fillCircle(11, 12, 9)           // folhagem esq
    g.fillStyle(0x2a9a2a); g.fillCircle(22, 14, 8)           // folhagem dir
    g.fillStyle(0x3aaa3a); g.fillCircle(16, 6, 7)            // topo folhagem
    g.fillStyle(0x55cc55); g.fillCircle(10, 8, 4); g.fillCircle(22, 7, 3) // destaques
    gen(KEYS.PLANTA, 32, 48)

    // TAPETE: tapete listrado no chão (60×12)
    clr()
    g.fillStyle(0xb03020); g.fillRect(0, 0, 60, 12)          // fundo vermelho
    g.fillStyle(0xf0c050); g.fillRect(4, 2, 52, 8)           // área dourada
    for (let i = 0; i < 5; i++) {
      g.fillStyle(i % 2 === 0 ? 0xc04030 : 0xe05040)
      g.fillRect(4 + i * 10, 3, 10, 2)                       // listras padrão
    }
    g.fillStyle(0x901010); g.fillRect(0, 0, 4, 12)           // borda esq
    g.fillStyle(0x901010); g.fillRect(56, 0, 4, 12)          // borda dir
    gen(KEYS.TAPETE, 60, 12)

    // ── DECORAÇÕES NOVAS — ESTACIONAMENTO ────────────────────────────────────
    // PILAR: pilar de concreto (24×80)
    clr()
    g.fillStyle(0x787878); g.fillRect(0, 0, 24, 80)          // corpo cinza
    g.fillStyle(0x909090); g.fillRect(2, 0, 4, 80)           // brilho lateral
    g.fillStyle(0x606060); g.fillRect(18, 0, 6, 80)          // sombra lateral
    g.fillStyle(0xffd040)                                      // listras amarelas de segurança
    for (let i = 0; i < 3; i++) {
      g.fillRect(0, i * 6, 24, 3)                             // faixas topo
    }
    g.fillStyle(0x505050); g.fillRect(0, 72, 24, 8)          // base
    gen(KEYS.PILAR, 24, 80)

    // BARREIRA: barreira plástica laranja (48×32)
    clr()
    g.fillStyle(0xff6600); g.fillRect(0, 4, 48, 20)          // corpo laranja
    g.fillStyle(0xffcc00); g.fillRect(0, 4, 48, 5)           // topo amarelo
    g.fillStyle(0xcc4400); g.fillRect(0, 24, 48, 8)          // base mais escura
    g.fillStyle(0xff8800); g.fillRect(2, 6, 10, 3)           // brilho
    gen(KEYS.BARREIRA, 48, 32)

    // ── DECORAÇÕES NOVAS — RUA ────────────────────────────────────────────────
    // ORELHAO: orelhão azul (24×56)
    clr()
    g.fillStyle(0x1a4a8a); g.fillRect(2, 4, 20, 6)           // arredondamento topo
    g.fillStyle(0x1a5a9a); g.fillRect(4, 8, 16, 44)          // corpo azul
    g.fillStyle(0x2a7add); g.fillRect(6, 10, 12, 36)         // face frontal
    g.fillStyle(0x88ccff); g.fillRect(7, 14, 10, 8)          // visor
    g.fillStyle(0xaaddff); g.fillRect(8, 15, 6, 4)           // reflexo visor
    g.fillStyle(0xffffff); g.fillRect(7, 26, 10, 14)         // teclado fundo
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        g.fillStyle(0x888888); g.fillRect(8 + c * 3, 27 + r * 4, 2, 3) // teclas
      }
    }
    g.fillStyle(0x1a4a8a); g.fillRect(8, 52, 8, 4)           // base
    gen(KEYS.ORELHAO, 24, 56)

    // SEMAFORO: semáforo de rua (16×64)
    clr()
    g.fillStyle(0x333333); g.fillRect(6, 20, 4, 44)          // poste
    g.fillStyle(0x444444); g.fillRect(4, 60, 8, 4)           // base
    g.fillStyle(0x222222); g.fillRect(2, 0, 12, 26)          // caixa luzes
    g.fillStyle(0x333333); g.fillRect(3, 1, 10, 24)          // face caixa
    g.fillStyle(0xff2222); g.fillCircle(8, 6, 4)             // vermelho
    g.fillStyle(0xffaa00); g.fillCircle(8, 13, 4)            // amarelo
    g.fillStyle(0x22cc22); g.fillCircle(8, 20, 4)            // verde
    gen(KEYS.SEMAFORO, 16, 64)

    // BANCA: banca de jornal (60×56)
    clr()
    g.fillStyle(0x8b5c2a); g.fillRect(0, 20, 60, 36)         // corpo madeira
    g.fillStyle(0x7a4e1a); g.fillRect(2, 22, 56, 32)         // face
    for (let i = 0; i < 4; i++) {                             // toldo listrado
      g.fillStyle(i % 2 === 0 ? 0xff2200 : 0xffffff)
      g.fillRect(i * 15, 10, 15, 12)
    }
    g.fillStyle(0xcc1100); g.fillRect(0, 20, 60, 2)          // borda toldo
    g.fillStyle(0xffffff); g.fillRect(4, 26, 52, 22)         // balcão branco
    g.fillStyle(0x3366cc); g.fillRect(6, 28, 10, 18)         // revista azul
    g.fillStyle(0xff4422); g.fillRect(18, 26, 10, 18)        // revista vermelha
    g.fillStyle(0x22aa44); g.fillRect(30, 28, 10, 18)        // revista verde
    g.fillStyle(0xff8800); g.fillRect(42, 27, 10, 18)        // revista laranja
    g.fillStyle(0x6b3c0a); g.fillRect(0, 52, 60, 4)          // base
    gen(KEYS.BANCA, 60, 56)

    // ── DECORAÇÕES NOVAS — PRAÇA ──────────────────────────────────────────────
    // FONTE: fonte de praça (64×48)
    clr()
    g.fillStyle(0xaaaaaa); g.fillRect(4, 24, 56, 16)         // borda base
    g.fillStyle(0x999999); g.fillRect(8, 20, 48, 8)          // topo borda
    g.fillStyle(0x4488cc); g.fillRect(10, 22, 44, 12)        // água
    g.fillStyle(0x66aaee); g.fillRect(12, 24, 40, 6)         // reflexo água
    g.fillStyle(0x88ccff); g.fillRect(30, 8, 4, 18)          // jato principal
    g.fillStyle(0x99ddff); g.fillRect(29, 6, 2, 4)           // topo jato
    g.fillStyle(0xaaddff); g.fillRect(24, 10, 2, 10)         // spray esq
    g.fillStyle(0xaaddff); g.fillRect(38, 10, 2, 10)         // spray dir
    g.fillStyle(0x888888); g.fillRect(12, 38, 40, 8)         // plataforma base
    gen(KEYS.FONTE, 64, 48)

    // FLOREIRA: canteiro com flores (56×28)
    clr()
    g.fillStyle(0x8b5c2a); g.fillRect(0, 12, 56, 16)         // canteiro madeira
    g.fillStyle(0x7a4e1a); g.fillRect(0, 24, 56, 4)          // base canteiro
    g.fillStyle(0x5a380a); g.fillRect(2, 14, 52, 2)          // detalhe canteiro
    g.fillStyle(0x4a2a0a); g.fillRect(2, 8, 52, 6)           // terra
    const floreiraData: [number, number][] = [[6,0xffcc00],[14,0xff4444],[22,0xee44ee],[30,0xff8800],[38,0xffffff],[46,0xff44aa]]
    for (const [fx, fc] of floreiraData) {
      g.fillStyle(0x2a8a2a); g.fillRect(fx + 2, 4, 2, 8)    // caule
      g.fillStyle(fc); g.fillCircle(fx + 3, 3, 4)            // flor
    }
    gen(KEYS.FLOREIRA, 56, 28)

    // ── DECORAÇÕES NOVAS — NOITE ──────────────────────────────────────────────
    // OUTDOOR: outdoor iluminado (80×56)
    clr()
    g.fillStyle(0x444444); g.fillRect(34, 36, 6, 20)         // poste central
    g.fillStyle(0x333333); g.fillRect(28, 52, 18, 4)         // base
    g.fillStyle(0x222222); g.fillRect(0, 0, 80, 38)          // moldura escura
    g.fillStyle(0xffffdd); g.fillRect(4, 4, 72, 30)          // painel iluminado
    g.fillStyle(0x3366cc); g.fillRect(6, 6, 24, 26)          // bloco esq (imagem)
    g.fillStyle(0x4488ee); g.fillRect(8, 8, 20, 16)          // foto
    g.fillStyle(0x222222); g.fillRect(34, 8, 38, 8)          // texto linha 1
    g.fillStyle(0x444444); g.fillRect(34, 20, 28, 6)         // texto linha 2
    g.fillStyle(0xff4400); g.fillRect(34, 30, 20, 6)         // destaque vermelho
    gen(KEYS.OUTDOOR, 80, 56)

    // BUEIRO: tampão de bueiro no chão (32×12)
    clr()
    g.fillStyle(0x555555); g.fillEllipse(16, 6, 30, 10)      // tampão oval
    g.fillStyle(0x444444); g.fillEllipse(16, 6, 26, 8)       // face
    g.fillStyle(0x555555); g.fillRect(4, 5, 24, 2)           // grade horizontal
    g.fillStyle(0x555555); g.fillRect(15, 1, 2, 10)          // grade vertical
    gen(KEYS.BUEIRO, 32, 12)

    // HANNAH → carregada via preload() como imagem Pixel Lab

    g.destroy()

    // Só sai do Boot com a fonte pronta (evita FOUT). Se falhar, segue com o fallback.
    this._loadFonts()
      .catch((err) => console.warn('[Boot] Pixelify Sans indisponível, usando sans-serif:', err))
      .then(() => this._startFirstScene())
  }

  private async _loadFonts(): Promise<void> {
    let timer: number | undefined
    const timeout = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error(`timeout de ${FONT_TIMEOUT_MS} ms`)), FONT_TIMEOUT_MS)
    })
    try {
      await Promise.race([
        Promise.all(FONT_WEIGHTS.map((w) => document.fonts.load(`${w} 16px "Pixelify Sans"`))),
        timeout,
      ])
    } finally {
      window.clearTimeout(timer)
    }
  }

  private _startFirstScene(): void {
    const next = profileManager.getActive() === null ? KEYS.PROFILE_SELECT : KEYS.MENU
    this.scene.start(next)
  }

  private _makePixelSprite(key: string, sprite: CompiledSprite): void {
    const { frameWidth, frameHeight, frames } = sprite
    const canvas = document.createElement('canvas')
    canvas.width  = frameWidth * frames.length
    canvas.height = frameHeight
    const ctx = canvas.getContext('2d')!

    frames.forEach((frame, fi) => {
      const offsetX = fi * frameWidth
      frame.forEach((rowPixels, ry) => {
        rowPixels.forEach((color, rx) => {
          if (color === null) return
          ctx.fillStyle = color
          ctx.fillRect(offsetX + rx, ry, 1, 1)
        })
      })
    })

    // Phaser aceita HTMLCanvasElement em runtime, mas os tipos declaram HTMLImageElement
    this.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, { frameWidth, frameHeight })
  }
}
