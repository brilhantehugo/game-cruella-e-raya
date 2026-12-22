# Design System — Fundação + Telas Primárias (Nível 1)

**Data:** 2026-12-22
**Área:** Design & UX (item 1 do Nível 1 do roadmap consolidado)
**Status:** design para aprovação → depois `writing-plans`

---

## 1. Intenção e porquê

Hoje a UI do jogo renderiza em fonte padrão do navegador (175 `add.text`, zero
`BitmapText`, só 2 com `fontFamily`), tem 178 literais de cor hex espalhados por
17 cenas, "botões" que são texto entre colchetes (`[ ENTER — JOGAR ]`) sem estado
de hover/press/foco consistente, e ~40 navegações `scene.start`/`launch` em corte
seco. A revisão de Design cravou isso como o maior sinal de "abaixo do padrão de
mercado" na primeira impressão — e também que o trabalho pesado (o "juice":
partículas, shake, confete) **já existe**; falta um sistema compartilhado que o
unifique e o exponha.

**Porquê:** fazer o jogo parecer padrão de mercado na primeira impressão, com o
maior salto de qualidade percebida pelo menor esforço, construindo a fundação
(theme + tipografia + Button + transições) que destrava todo o resto da produção
de UI.

## 2. Goals / Non-goals / Anti-goals

**Goals**
- Uma **voz tipográfica** única (fonte pixel `Pixelify Sans`) carregada localmente,
  aplicada via escala de tipos.
- Uma **paleta central** (`theme.ts`) — fim dos hex soltos **nas telas migradas**.
- Um componente **`Button`** reutilizável com hover/press/foco/cursor e binding
  opcional de tecla.
- **Transições de cena** suaves (fade) num único helper, usadas nas telas migradas.
- Provar o sistema nas **5 telas primárias** (maior visibilidade): `MenuScene`,
  `ProfileSelectScene`, `GameOverScene`, `LevelCompleteScene`, `PauseScene`.

**Non-goals (follow-up explícito, fora desta fatia)**
- Migrar as outras 12 cenas (Gallery, Abilities, Achievements, EnemyInfo,
  WorldMap, IntroCrawl, Ending, HowToPlay, CharacterSelect, LevelIntro, BossIntro,
  UIScene/HUD). Ficam para a Fatia 2.
- Substituir emoji por ícones sprite (D-08), hit-stop de combate (D-12),
  acessibilidade/colorblind/remap (D-09/D-10), responsividade de HUD (D-11),
  dedupe do `Decor` (D-13). Todos são Fases 2–3 da revisão.

**Anti-goals (o que tornaria isto um fracasso mesmo "funcionando")**
- Trocar a fonte e as telas ficarem **ilegíveis** ou com texto estourando as caixas
  de 800×450.
- Um flash de fonte-padrão antes de `Pixelify Sans` carregar (FOUT) na primeira tela.
- Regressão: alguma tela migrada quebrar layout, navegação ou um fluxo existente
  (criar perfil, iniciar fase, pausar, game over, completar fase).

## 3. Constraints

- Phaser 3 + TypeScript, canvas fixo **800×450**, `Scale.FIT` + `autoCenter`.
- `backgroundColor` do jogo já é `#1a1a2e` (bate com `COLORS.bg`).
- Assets estáticos servidos de `public/` (ex.: `public/sprites/raya.png` →
  referência `'sprites/raya.png'`). Fontes irão em `public/fonts/`.
- `BootScene.create()` decide a 1ª cena (sem perfil → `PROFILE_SELECT`, senão
  `MENU`) nas linhas ~1434–1436 — a fonte **precisa estar pronta antes dessa
  transição**.
- Projeto tem gate de CI (typecheck + testes + build) — nada entra quebrando.
- Fontes devem ser **locais** (sem depender de CDN em runtime).
- `Pixelify Sans` é OFL (uso livre), fonte variável peso 400–700.

## 4. Approaches consideradas

**Escopo (quanto migrar agora)**
- (A) Fundação + 5 telas primárias — **ESCOLHIDA**. Entrega o maior salto visível
  rápido e prova o sistema; o resto vira follow-up claro.
- (B) Fundação + migração total das 17 cenas — rejeitada por ser muito maior e
  demorar a mostrar resultado; vira um PR gigante e arriscado.

**Tecnologia de fonte**
- `FontFace`/`@font-face` com `.woff2` + `Text` normal — **ESCOLHIDA**. Mantém as
  175 chamadas `add.text` válidas; só aplica tokens de tipografia. Pequeno risco de
  borrão em escalas não inteiras, mitigado por `Scale.FIT` em 800×450 e tamanhos
  de fonte escolhidos para o fator de escala.
- `BitmapText` (atlas de fonte bitmap) — rejeitada: mais nítida, mas obrigaria
  reescrever as 175 chamadas uma a uma e gerar atlas; custo desproporcional.

**Família de fonte** (mockups mostrados e escolhidos pelo dono)
- `Pixelify Sans` (pixel moderno amigável) — **ESCOLHIDA**: combina com o tom "cães
  no bairro", legível em títulos e corpo numa única família (pesos 400/600/700).
- `Press Start 2P` (8-bit puro) e `Press Start 2P + VT323` — rejeitadas: a 1ª é
  pesada para corpo; o dono preferiu a voz mais amigável de C.

## 5. Decisões de "como fazer"

### 5.1 Fonte — carregamento com gate (sem FOUT)
- Vendorizar `Pixelify Sans` como `.woff2` (pesos 400/600/700 — ou o variável) em
  `public/fonts/`.
- Declarar `@font-face` em `index.html` (ou CSS importado), `font-display: block`.
- Em `BootScene`, antes da transição em `create()`, aguardar
  `document.fonts.load('700 10px "Pixelify Sans"')` + demais pesos (e/ou
  `document.fonts.ready`) e só então `scene.start(...)`. Gate com timeout de
  segurança (~3 s): se a fonte falhar, segue com fallback `sans-serif` e loga —
  nunca travar o boot.

### 5.2 `src/ui/theme.ts` — paleta central
Tokens nomeados (os valores validados nos mockups):
```ts
export const COLORS = {
  // Marca
  raya: 0xff6b6b, rayaText: '#ff6b6b',      // vermelho (velocidade)
  cruella: 0x6b6bff, cruellaText: '#6b6bff',// azul (controle)
  // Superfícies
  bg: '#1a1a2e', bgDark: '#0a0a1a', bgDanger: '#1a0000', bgWin: '#001a00',
  panel: 0x12122a, panelStroke: 0x33aa55,
  slot: 0x16213e, slotActive: 0x1a3a5a, slotEmpty: 0x0d1420,
  // Texto
  textHi: '#ffffff', textMid: '#cccccc', textLo: '#888899', textFaint: '#555566',
  // Acentos / estado
  gold: '#ffd700', silver: '#c0d8f0', bronze: '#e0a060',
  success: '#44ff88', warning: '#f97316', danger: '#ef4444',
  accent: '#ffdd88', link: '#88ccff',
} as const
```
Versões `0x`/`'#'` conforme o consumo (fills de `Graphics` usam number; estilos de
`Text` usam string). **Regra:** nenhuma tela migrada usa hex cru — sempre `COLORS.*`.

### 5.3 `src/ui/typography.ts` — escala de tipos
```ts
export const FONTS = { main: '"Pixelify Sans", sans-serif' }
export const TYPE = {
  title:  { fontFamily: FONTS.main, fontSize: '44px', fontStyle: 'bold' },
  h1:     { fontFamily: FONTS.main, fontSize: '28px', fontStyle: 'bold' },
  h2:     { fontFamily: FONTS.main, fontSize: '20px', fontStyle: 'bold' },
  body:   { fontFamily: FONTS.main, fontSize: '16px' },
  small:  { fontFamily: FONTS.main, fontSize: '13px' },
  button: { fontFamily: FONTS.main, fontSize: '18px', fontStyle: 'bold' },
} as const
```
Helper opcional `textStyle(TYPE.body, { color: COLORS.textMid })` que mescla token
+ overrides, retornando `Phaser.Types.GameObjects.Text.TextStyle`. Tamanhos finais
podem ser afinados 1–2px na implementação para ficarem crisp no fator de escala —
decisão do builder, documentada no PR.

### 5.4 `src/ui/Button.ts` — componente
API:
```ts
new Button(scene, x, y, label, {
  variant?: 'primary' | 'secondary' | 'text',  // default 'secondary'
  key?: string,            // ex.: 'ENTER' — binding de teclado opcional
  onClick: () => void,
  width?: number,
})
```
- Desenha painel arredondado (`Graphics`/`NineSlice`) + label (`TYPE.button`).
- `primary`: fill `COLORS.gold`, texto escuro, "sombra" de 3px; uma ação dominante
  por tela. `secondary`: contorno, hover acende borda `panelStroke`. `text`: link.
- Fiação: `pointerover`/`pointerout` (scale/tint), `pointerdown`/`pointerup`,
  `useHandCursor: true`, anel de foco para navegação por teclado; `key` liga a
  tecla ao `onClick`.
- Respeita `reducedMotion` nos tweens (segue o padrão já usado em `cameraShake`).
- Expõe `setEnabled`, `destroy` limpa listeners/tweens/teclas.

### 5.5 `src/ui/SceneTransition.ts` — transições
```ts
SceneTransition.fadeTo(scene, key, data?)  // camera.fadeOut → scene.start → fadeIn
```
- Fade curto (~180 ms) via `camera.fadeOut/fadeIn`; sob `reducedMotion`, corta
  direto (sem fade) para não enjoar.
- Substitui os `scene.start` das 5 telas migradas (as demais seguem como estão
  nesta fatia).

### 5.6 Telas migradas (5) + correções pontuais
Migrar para `COLORS.*` + `TYPE.*` + `Button` + `SceneTransition`:
1. **`MenuScene`** — "JOGAR" vira `Button primary` dominante; as 7 entradas
   secundárias viram `Button secondary`/`text` numa grade/linha compacta. Corrige
   **D-17** (o `−` U+2212 no tween de bob do título → `-` real).
2. **`ProfileSelectScene`** — primeira tela: aplicar fonte/paleta, estilizar slots
   (não mais 3 caixas vazias idênticas), botões reais. (Redesenho visual leve; não
   inclui sprite de personagem novo — isso depende da sessão de sprites.)
3. **`GameOverScene`** — títulos/labels em `TYPE`, botões `Button`, cores `COLORS`.
4. **`LevelCompleteScene`** — idem; unificar os "4 dourados" em `COLORS.gold`.
5. **`PauseScene`** — reconstruir com paleta/tipografia/`Button`, tirar números
   mágicos crus (`400,225`).

## 6. Testes

- **Lógica pura (vitest, no estilo da suíte atual):**
  - `theme.test.ts` — tokens existem, sem duplicatas de papel, formatos `0x`/`#`
    coerentes.
  - `typography.test.ts` — `TYPE.*` referencia `FONTS.main`; helper `textStyle`
    mescla overrides sem perder o token.
  - `Button` só é testável de forma limitada sem Phaser; extrair a lógica pura de
    estado (resolver variante → cores, próximo estado em hover/press/disabled) para
    uma função testável (padrão já usado no projeto, ex.: `CombatResolver`,
    `DashHitTracker`) e testar essa função. O desenho/eventos Phaser ficam de fora
    do teste unitário.
- **Verificação visual no navegador** (como fizemos no bug do humano): abrir as 5
  telas no dev server e conferir fonte carregada, legibilidade, hover dos botões e
  as transições; capturar screenshots. É a prova do "look".
- Gate de CI (typecheck + testes + build) deve passar.

## 7. O que fica para o builder decidir

- Ajuste fino de tamanhos de fonte (1–2px) por tela para ficar crisp no fator de
  escala — documentar no PR.
- Formato exato do woff2 (variável único vs. 3 pesos estáticos) conforme o que
  renderiza melhor e pesa menos.
- Grid/linha exata das 7 entradas secundárias do Menu (contanto que "JOGAR" domine
  e caiba em 800×450).
- Implementação interna do `Button` (Graphics vs NineSlice) desde que a API e os
  estados acima sejam respeitados.

## 8. Entregável

1–2 PRs: a fundação (`theme`, `typography`, `Button`, `SceneTransition`, carregamento
de fonte, testes) e a migração das 5 telas. Branch a partir da `main` atualizada.
Ao final, as outras 12 cenas + itens de Fase 2–3 ficam listados como follow-up.
