# Design — Tornar Raya e Cruella visualmente distintas em escala de jogo

Data: 2026-11-08
Autor: sessão de sprites (brilhantehugo + Claude)

## Intenção e o porquê

O jogador controla duas cachorras e alterna entre elas com **Tab**. Hoje as
duas são cães peludos preto-e-branco e, na escala de gameplay, ficam quase
idênticas — depois de um swap, o jogador não consegue dizer num relance "quem
estou controlando agora?". Esse é o fracasso real a corrigir: **legibilidade
instantânea de identidade** em movimento, não "arte mais bonita".

A `AbilitiesScene` (menu → tecla A), que mostra as duas lado a lado animadas,
tornou o problema óbvio.

## Metas

- Raya e Cruella **distinguíveis num relance** em escala de jogo (48×48 a
  `setScale(1.4)`), em movimento e paradas.
- Distinção **consistente nos 17 frames** (idle 0-1, walk 2-5, run 6-9,
  jump 10-11, bark 12-13, stun 14, death 15-16) — sem flicker, sem um frame
  "trocar" de personagem.
- Reforçar (não brigar com) a identidade já estabelecida no jogo:
  Raya = pequena & ágil, quente; Cruella = grande & poderosa, fria/vilã.

## Não-metas

- Não redesenhar as poses nem a animação. As poses dos 17 frames atuais são
  boas; preservamos o layout e a ordem.
- Não mexer no sistema de animação (`dogAnimations.ts`) nem nas físicas.
- Não criar sprites novos para NPCs/inimigos.

## Anti-metas (o que seria fracasso mesmo "funcionando")

- Qualquer frame em que as duas ainda se confundam a 2× de distância.
- Flicker: o acessório ou a mancha "pular" entre frames.
- Quebrar o mapeamento de frames (sheet deixar de ser 816×48 / 17 frames) e
  estourar as animações ou os testes.

## Restrições (verificadas no código)

- **Spritesheet fixo:** `public/sprites/raya.png` e `cruella.png` são
  **816×48 = 17 frames de 48×48**, carregados em `BootScene.ts:18-19` com
  `frameWidth/Height: 48`. Devo manter exatamente essa geometria.
- **Escala de gameplay é idêntica para as duas:** `Raya.ts:23` e
  `Cruella.ts:22` usam `setScale(1.4)`, corpo `setSize(28,26)`. Ou seja, **a
  diferença de "porte" não existe em gameplay hoje** — ela só aparece na
  `AbilitiesScene` (scale 1.8 vs 2.6) e no texto. Portanto o porte precisa ser
  **desenhado dentro do frame** (ou um ajuste leve de escala no código).
- **Baseline dos pés** deve ficar na mesma altura (as duas e todos os frames),
  senão a colisão/afundar no chão muda. Mantenho os pés onde já estão.
- **Teste `tests/SpriteData.test.ts`** só checa existência + tamanho >1KB (não
  valida dimensão). Mesmo assim mantenho 816×48 para não quebrar o jogo. Os
  461 testes devem continuar passando.
- Fundo transparente, pixel-art alinhado ao grid, sem anti-aliasing (padrão do
  projeto, ver `docs/sprite-prompts.md`).

## Direção visual escolhida

Três canais de separação simultâneos (silhueta + cor + acessório), porque em
preto-e-branco a cor sozinha não basta e um canal só falha quando o frame é
pequeno:

| Canal | **Raya** (quente, ágil) | **Cruella** (fria, vilã) |
|---|---|---|
| Pelagem | mais **escura**, estilo husky (cinzas puxados pro quase-preto, barriga/focinho claros) | mais **branca**, estilo dálmata, com **manchas pretas** marcadas e poucas |
| Porte/silhueta | compacta, enxuta, baixa — ocupa menos do frame | mais **alta e encorpada** — peito/fluff largos, ocupa mais do frame |
| Acessório embutido | **bandana laranja** no pescoço (quente) | **coleira azul** com **plaquinha vermelha** (frio + toque de vilã) |

### Decisão de cor (o código se contradizia)

O texto de UI (Character Select, indicador de dog na `UIScene`) já codifica
**Raya = quente (laranja/vermelho)** e **Cruella = frio (azul)**. O FX de swap
em `constants.ts` usa o oposto. **Escolho a convenção voltada ao jogador**
(a mais vista): Raya quente, Cruella fria. A plaquinha vermelha na coleira azul
da Cruella entrega o "toque de vilã" sem inverter o código de cor. Não altero
`constants.ts` nesta tarefa (o FX de swap é um flash rápido; fora de escopo).

## Abordagens consideradas (como construir a arte)

**A. Transformar os frames existentes (ESCOLHIDA).**
Parto dos 17 frames atuais (que já têm as poses certas) e, frame a frame,
re-estilizo: recolorir a pelagem, carimbar bandana/coleira e manchas, ajustar
volume da silhueta. Preserva **todas as poses e o layout 816×48** perfeitamente.
Risco: consistência entre frames (acessório não pode tremer). Mitigação:
estampar o acessório/mancha de forma determinística e revisar os 17 frames.

**B. Regerar do zero (create_character + animações).** Arte nova limpa e porte
"de verdade", mas casar a ordem semântica exata dos 17 frames (bark, stun,
death) com os presets de animação do pixellab é frágil e pode quebrar o
mapeamento. **Rejeitada** por risco à fidelidade das poses.

**C. Só recolorir (sem acessório/porte).** Mais rápido, mas foi descartada na
conversa — um canal só não garante legibilidade. **Rejeitada.**

### Sobre o "porte" (silhueta)

Como a escala de gameplay é igual para as duas, o porte é expresso
**desenhando** Cruella mais encorpada (preenche mais a largura do frame, mais
alta) e Raya mais enxuta/baixa. **Opção barata adicional (a confirmar na
revisão):** subir `Cruella` para `setScale(~1.5)` e baixar `Raya` para `~1.3`
— diferença de tamanho real em gameplay com 2 linhas de código. Fica como
ajuste opcional, não obrigatório; se eu mexer, re-rodo os testes.

## Pipeline de implementação

1. Fatiar cada sheet em 17 frames (pixellab `split --grid 17x1`).
2. **Raya:** escurecer pelagem (husky), afinar silhueta, estampar bandana
   laranja no pescoço — consistente nos 17 frames.
3. **Cruella:** clarear pelagem, estampar manchas dálmata pretas, encorpar
   silhueta, estampar coleira azul + plaquinha vermelha — consistente.
4. Limpar flicker/bordas com o editor exato de pixels; checar fundo
   transparente e alinhamento ao grid.
5. Rejuntar em sheet 816×48 (17x1) e salvar por cima de
   `public/sprites/raya.png` e `cruella.png`.
6. Verificar na `AbilitiesScene` (menu → A) e `CharacterSelectScene`.
7. `npm run build` (0 erros TS) + `npx vitest run` (461 testes verdes).

## O que fica a cargo do builder

- Tons exatos da pelagem/acessórios (dentro da direção acima) e número/tamanho
  das manchas da Cruella, mirando legibilidade a 2×.
- Quanto de diferença de silhueta cabe sem estourar o frame/baseline.
- Se aplica ou não o ajuste opcional de `setScale` por personagem.
