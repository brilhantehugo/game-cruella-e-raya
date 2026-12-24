# Balões de fala dos humanos ao avistar o cão — Design

**Data:** 2026-12-22
**Área:** Gameplay / vida do mundo
**Status:** aprovado pelo dono ("siga") → segue para plano

## Intenção e porquê
Hoje, quando um humano avista a cachorra, ele só mostra um ícone `"!"` e parte para perseguir. Falta personalidade: o humano é um obstáculo mudo. Esta feature faz o humano **falar** no instante do avistamento ("Cruella, volta pra casa!"), dando vida ao bairro e caráter a cada tipo de humano. Maior ganho de personalidade pelo menor esforço, reaproveitando o gatilho de detecção que já existe.

## Goals / Non-goals
**Goals**
- No instante do avistamento, o humano exibe um balão de fala curto por ~2s.
- As frases **variam por tipo de humano** (tom próprio), sorteadas de um pool.
- Humanos "de casa" chamam a cachorra ativa pelo nome; estranhos falam genérico.
- Não poluir nem spammar (cooldown por humano).

**Non-goals**
- Não vale para inimigos animais (gato, pombo, rato) nem chefes.
- Sem áudio/voz (só texto).
- Sem localização além de PT-BR.
- Não altera a lógica de perseguição/ataque — só adiciona a fala no avistamento.

## Constraints
- Reaproveita o gatilho existente: `HumanEnemy` transita para `DETECT` e chama `_showDetectIcon()` ([HumanEnemy.ts:231](src/entities/enemies/HumanEnemy.ts:231)). O balão entra nesse ponto e **substitui** o ícone `"!"`.
- Nome da cachorra ativa: `gameState.activeDog` (`'raya' | 'cruella'`) → "Raya" / "Cruella".
- Tipos de humano existentes (`LevelData.EnemyType`): `hugo`, `hannah`, `dono`, `zelador`, `morador`, `porteiro`, `seguranca`.
- Canvas 800×450; o balão deve caber e seguir o humano (como o ícone atual segue a posição).
- Usa o design system: fonte `Pixelify Sans` via `TYPE`/`textStyle` e cores de `COLORS` (já disponíveis — Tasks 2/3 do design system concluídas).

## Abordagem escolhida
Hook no `DETECT` do `HumanEnemy`: ao entrar em DETECT, em vez de (ou além de, ver abaixo) o `"!"`, instanciar um **SpeechBubble** acima da cabeça com uma frase sorteada do pool do tipo do humano, respeitando um cooldown por instância.

- **Alternativa rejeitada:** um gatilho de "avistamento" novo e separado da máquina de estados — rejeitada: duplicaria a detecção de cone que o DETECT já faz.
- **Decisão (substituir o `!`):** o balão substitui o ícone `"!"` — a fala já comunica o alerta, com personalidade, e evita dois elementos sobre a cabeça. (Reversível: se ficar pouco claro, reintroduzir o `!` é trivial.)

## Design decidido

### Conteúdo — pools por tipo (`{nome}` = cachorra ativa)
"De casa" (usam o nome):
- **hugo:** "{nome}, quieta aí!" / "Cadê você indo, {nome}?" / "{nome}, não é hora de brincar!"
- **hannah:** "{nome}! Volta já aqui!" / "Ai, {nome}, de novo não!" / "Fica no corredor, {nome}!"
- **dono:** "{nome}, volta pra casa!" / "Minha cachorra! {nome}, para!" / "Não corre, {nome}!"

Estranhos (genéricos, sem nome):
- **zelador:** "Fora daqui, vira-lata!" / "Cachorro no prédio?! Xô!" / "Sai da minha área!"
- **morador:** "Ei! Um cachorro solto!" / "De onde saiu esse bicho?" / "Um cão aqui?!"
- **porteiro:** "Cachorro não entra aqui!" / "Ô, animal, volta!" / "Área restrita!"
- **seguranca:** "Parado aí, cachorro!" / "Peguei você!" / "Segura esse cão!"

Tipo sem pool definido → sem balão (fallback seguro, nunca quebra).

### Visual (SpeechBubble)
- Caixa arredondada clara com rabicho apontando para baixo (para a cabeça), acima do humano (~y-44).
- Texto `textStyle(TYPE.small, { color: <escuro> })`, auto-dimensionada ao texto, com padding.
- Fundo claro (ex. `COLORS.textHi`/branco) com leve contorno; cor do texto escura para contraste.
- Entra com pequeno "pop" (escala), some com fade após ~2000ms; segue o X do humano enquanto visível.
- Respeita `gameState.reducedMotion`: sem pop/tween, aparece e some direto.

### Comportamento / timing
- Dispara na transição para `DETECT`.
- Sorteia 1 frase do pool do tipo; aplica o nome quando for "de casa".
- **Cooldown por humano** (~6000ms): não reexibe antes disso, mesmo re-detectando.
- O balão se autodestrói ao fim do tempo, na troca de estado, ou no destroy do humano (sem vazamento de timer/objeto).

## O que fica para o builder
- Posição/tamanho exatos do rabicho e paddings (ajuste visual fino).
- Se o "pop" usa tween de escala ou alpha — desde que respeite reducedMotion.
- Onde colocar os pools: arquivo de dados próprio (ex. `src/entities/enemies/humanLines.ts`) com um seletor puro e testável.

## Testes
- Lógica pura testável (vitest): o seletor de frases — retorna uma frase do pool do tipo; aplica `{nome}` só para tipos "de casa"; tipo desconhecido → vazio/sem balão; (opcional) cooldown como função pura.
- SpeechBubble (render Phaser) e o hook no HumanEnemy: verificação no navegador (abrir fase, atrair um humano ao cone, ver o balão com o nome certo, confirmar cooldown e que some).

## Entregável
1 PR (ou parte do trabalho atual): `humanLines.ts` (+ teste), `SpeechBubble.ts`, e o hook em `HumanEnemy.ts` (DETECT + cooldown, substituindo o `!`).
