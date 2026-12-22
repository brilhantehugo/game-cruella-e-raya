# Design — Tela de Habilidades Interativa (estilo Kleos)

**Data:** 2026-11-03
**Status:** Em revisão

## Intenção e o porquê

Hoje o tutorial (`HowToPlayScene`) é uma tela **estática de texto** listando controles e habilidades. Inspirado na tela "Deuses & Mobiles" do Kleos (kleosonline.com.br), queremos uma **vitrine visual e interativa das habilidades**: o jogador escolhe a cachorra (Raya/Cruella) e vê as habilidades dela em **cards com preview animado do sprite**, nome, descrição e atributos (tecla, cooldown). Dá vida ao kit e ensina as mecânicas mostrando, não só descrevendo.

Decisões do jogador (confirmadas no brainstorming):
- Seletor de personagem = **retrato + nome** (estilo Kleos), não só retrato.
- Preview de cada card = **sprite da cachorra animado** executando a habilidade.
- Mapa de 3 habilidades-assinatura por cachorra (abaixo), aprovado.

## Metas / Não-metas / Anti-metas

**Metas:**
- Tela com pílulas Raya/Cruella (retrato+nome) no topo; clicar troca os cards.
- 3 cards por cachorra: Habilidade 1 / Habilidade 2 / Especial, cada um com preview animado + nome + descrição + atributos.
- Reaproveitar sprites e animações existentes (sem novos assets).
- Acessível a partir do tutorial.

**Não-metas:**
- Novos sprites/arte. Tudo reusa `KEYS.RAYA`/`KEYS.CRUELLA` e as animações já criadas.
- Mudança em mecânica de gameplay. É tela informativa.
- i18n (é projeto à parte já discutido).

**Anti-metas:**
- Destruir o conteúdo de referência existente do `HowToPlayScene` (itens, avaliação por fase).
- Inventar valores — cooldowns/efeitos saem de `PHYSICS` e do código das entidades.

## Onde vive (decisão a confirmar na revisão)

**Recomendação:** uma **cena nova `AbilitiesScene`** (ex. `KEYS.ABILITIES = 'AbilitiesScene'`), a vitrine interativa, acessível por:
- um botão novo no `MenuScene` ("Habilidades", perto de "Como Jogar"), e
- um botão no `HowToPlayScene` ("Ver habilidades ↗") — assim o tutorial leva até ela sem perder o texto de referência (controles/itens/avaliação) que o HowToPlay já tem.

> Alternativa considerada: embutir no próprio `HowToPlayScene`. Descartada porque mistura um texto de referência denso com uma UI interativa de cards e arriscaria perder as seções de itens/avaliação. A cena dedicada separa responsabilidades e mantém ambas.

## Conteúdo dos cards (dados reais)

Fonte: `CharacterSelectScene` (`RAYA_SKILLS`/`CRUELLA_SKILLS`) + `PHYSICS` + entidades.

### Raya
| Card | Nome | Descrição | Atributos | Anim de preview |
|---|---|---|---|---|
| Habilidade 1 | Pulo duplo | Segundo pulo no ar para alcançar plataformas altas | Espaço ×2 | `raya-jump` |
| Habilidade 2 | Dash | Investida horizontal reta que atravessa e dá 1 de dano aos inimigos (+50 pts) | Shift · CD 0,8s | `raya-run` |
| Especial | Combo dash → troca | Após o dash, trocar (Tab) em 600ms dá impulso automático à Cruella | Shift → Tab · impulso 440px/s | `raya-run` + flash de troca |

### Cruella
| Card | Nome | Descrição | Atributos | Anim de preview |
|---|---|---|---|---|
| Habilidade 1 | Pulo | Salto simples para desviar e subir obstáculos | Espaço | `cruella-jump` |
| Habilidade 2 | Latido | Atordoa inimigos num raio próximo (raio 120px) por 500ms | Shift · CD 1,5s | `cruella-bark` |
| Especial | Intimidação | Inimigos próximos fogem espontaneamente quando ela está presente | Passiva | `cruella-idle` + pulso de aura |

> Os valores (0,8s / 1,5s / 120px / 500ms / 440px/s) vêm de `PHYSICS.DASH_COOLDOWN`, `barkCooldown` (Cruella.ts), `PHYSICS.BARK_RADIUS` e das constantes de impulso. Na implementação, importar de `PHYSICS` em vez de reescrever, quando a constante existir.

## Componentes e layout

Largura do jogo: `GAME_WIDTH` (800). Estilo: escuro/pixel do jogo (não o mockup claro).

1. **Título** "HABILIDADES" + regra, no padrão das outras telas.
2. **Pílulas de personagem** (topo): dois botões retrato+nome. Retrato = `this.add.sprite(x, y, KEYS.RAYA/ CRUELLA, 0)` em miniatura dentro de um chip arredondado; selecionado ganha borda destacada (mesmo padrão de highlight do `CharacterSelectScene`).
3. **Grade de 3 cards** (linha de 3, ~240px cada, cabe em 800px). Cada card:
   - **Preview** (topo): um mini-palco com uma cópia do sprite da cachorra rodando a animação da habilidade em loop (`sprite.play(animKey)`), sobre uma linha de "chão". Para o Especial, a animação base + um efeito representativo (flash de troca na Raya; pulso/aura na Cruella).
   - **Rótulo** (Habilidade 1 / 2 / Especial).
   - **Nome** da habilidade.
   - **Descrição** curta.
   - **Atributos**: tecla + cooldown/efeito.
4. **Botão voltar** (ESC → cena de origem: Menu ou HowToPlay, conforme quem abriu).

**Interação:** clicar na pílula da outra cachorra re-renderiza os 3 cards (destrói os sprites de preview antigos, cria os novos) e atualiza o destaque. Mesmo modelo do seletor do Kleos.

## Dados compartilhados

Criar `src/data/characterAbilities.ts` exportando a lista canônica por cachorra:
```typescript
export interface AbilityCard {
  slot: 'Habilidade 1' | 'Habilidade 2' | 'Especial'
  name: string
  desc: string
  attrs: string[]      // ex.: ['Shift', 'CD 0,8s']
  animKey: string      // anim existente para o preview
  special?: 'swapFlash' | 'aura'  // efeito extra do Especial
}
export const RAYA_ABILITIES: AbilityCard[]
export const CRUELLA_ABILITIES: AbilityCard[]
```
A `AbilitiesScene` consome esse módulo. **Fora de escopo (opcional, follow-up):** migrar `CharacterSelectScene` para a mesma fonte — hoje ele tem seu próprio array de 4 itens; não será tocado nesta entrega.

## Estados e limpeza

- Sprites de preview são `add.sprite` com animação em loop; ao trocar de cachorra ou sair da cena, destruí-los (evitar leak de tweens/anims). Usar o evento `shutdown` da cena para limpar.
- Cena sem física (UI only). Câmera fixa.

## Testes

- Função pura testável: um helper `abilityCardsFor(dog): AbilityCard[]` (retorna a lista certa por cachorra) — teste Vitest cobrindo raya/cruella e a contagem (3).
- O resto é Phaser visual: rede de segurança é `npm run build` + suíte (457 testes) verde + smoke manual (abrir a tela, trocar cachorra, ver animações).

## O que fica para o builder decidir

- Dimensões/espaçamento exatos dos cards e do mini-palco de preview (seguir o visual das telas existentes).
- Escala dos sprites no preview (Raya e Cruella têm escalas diferentes no CharacterSelect: 2.4 e 3.8).
- Efeito visual exato do "flash de troca" e da "aura" do Especial (reusar `EffectsManager`/`SWAP_COLORS` se couber).
