# 3D Geometric Visualizer · PGA

[English](../README.md) · [Español](../es/README.md) · **Português** <!-- idiomas -->

**Rotação e translação interativa de figuras 3D com Álgebra Geométrica Projetiva** · repositório `pga-3d-visualizer`

Gire e translade figuras 3D com **Álgebra Geométrica Projetiva (PGA)**, Cl(3,0,1). A CPU calcula
um **motor** de 8 números com [chasles](https://felipebeltraning.github.io/chasles/) e a GPU o aplica
a cada vértice em um shader do [Three.js](https://threejs.org/).

> **Experimente no navegador, sem instalar nada:**
> **<https://felipebeltraning.github.io/pga-3d-visualizer/pt/>**

![Visualizador: Suzanne girando 65° em torno de uma reta que não passa pela origem e transladando em X](../../public/capturas/pt/visualizador.jpg)

## O que você pode fazer

- **Girar em torno de qualquer reta**, não só dos eixos. Você escolhe a direção e um ponto por onde
  ela passa, e a PGA resolve com uma única fórmula, R = exp(−θ/2 · L).
- **Transladar** ao longo de X, Y ou Z, e combinar as duas coisas em um **motor** M = T · R.
- **Escolher entre 7 figuras feitas no Blender** (cubo, Suzanne, esfera, toro, nó, icosaedro e
  cone) e 6 cores.
- **Ver a matemática ao vivo:** a reta L, o rotor R, o translador T e o motor M aparecem
  enquanto você mexe nos controles.
- **Aprender com uma história guiada pela rolagem,** medir o desempenho com até 1.000.000 de
  figuras e ver experimentos que comparam a PGA com matrizes.
- **Tema claro e escuro,** navegação pela cena com W/A/S/D e o site em **inglês, espanhol e
  português**.

## Um passeio pelo site

| Início: a história é contada com a rolagem | Visualizador no tema claro |
|---|---|
| ![História: o motor M = T·R e seus 8 números](../../public/capturas/pt/historia.jpg) | ![Visualizador no tema claro com o nó girado −110°](../../public/capturas/pt/visualizador-claro.jpg) |
| **Laboratório:** matrizes contra motores com milhares de figuras | **Experimentos:** a malha não colapsa ao ser torcida |
| ![Laboratório de desempenho com 10.000 icosaedros](../../public/capturas/pt/laboratorio.jpg) | ![Experimento de torção: matrizes frente a motores PGA](../../public/capturas/pt/experimentos.jpg) |
| **Documentação:** diagramas e este README dentro do site | **Página inicial** |
| ![Fluxograma do algoritmo](../../public/capturas/pt/documentacion.jpg) | ![Página inicial do site](../../public/capturas/pt/inicio.jpg) |

As capturas de tela são geradas a partir do site publicado com `npm run capturas`
(`scripts/capturas.mjs`, que usa o Chrome sem janela), uma série por idioma.

## Em 30 segundos: como funciona

```text
Controles ──► CPU (chasles): reta L, rotor R, translador T, motor M = T·R   ← uma vez por mudança
                 │  8 números: (s, e23, e31, e12) e (e01, e02, e03, e0123)
                 ▼
          GPU (vertex shader): X' = M X M̃ em cada vértice                    ← a cada frame
```

- **Um ponto** é um trivetor: `P = x·e032 + y·e013 + z·e021 + e123`.
- **Uma reta** é um bivetor, e se move com o mesmo sanduíche que os pontos: `L = T L₀ T̃`.
- **Rotor:** `R = exp(−θ/2 · L)`; funciona igual mesmo que `L` não passe pela origem.
- **Translador:** `T = 1 − d/2 · (eixo · e0)`. **Motor:** `M = T · R`.

Detalhes em [Como funciona](#como-funciona) e [Convenções PGA](#convenções-pga). Os diagramas
de módulos, classes, fluxo e sequência estão em [DIAGRAMAS.md](DIAGRAMAS.md) e na página
Documentação do site.

## Tecnologias

| Peça | Uso |
|---|---|
| [chasles](https://felipebeltraning.github.io/chasles/) | Álgebra geométrica PGA na CPU e funções GLSL do motor |
| [Three.js](https://threejs.org/) + GLSL | Cena 3D e shaders que aplicam o motor na GPU |
| [Vite 8](https://vite.dev/) | Servidor de desenvolvimento e build das páginas |
| [Tailwind CSS 4](https://tailwindcss.com/) | Estilos e tema claro/escuro |
| [Mermaid](https://mermaid.js.org/) + [marked](https://marked.js.org/) | Diagramas e README dentro do site |
| [Blender](https://www.blender.org/) | As figuras 3D (`.glb`) |
| GitHub Actions + Pages | Testes em cada PR e publicação automática |

## Requisitos

- Node.js 20.19+ ou 22.12+ (exigido pelo Vite 8)

## Uso

```bash
npm install     # instalar as dependências
npm run dev     # servidor de desenvolvimento com recarga automática
npm test        # testes (node:test)
npm run build   # build de produção em dist/
npm run preview # servir o build localmente
npm run models  # regenerar as figuras de public/models/ com o Blender
npm run capturas # regenerar as capturas do README a partir do site publicado
npm run paginas # regenerar os .html de cada idioma depois de mudar um título ou uma descrição
```

## Integração contínua e publicação

Dois fluxos do GitHub Actions em `.github/workflows/`:

- **CI** (`ci.yml`): em cada pull request e em cada push para `main`, instala as dependências,
  roda `npm test` e faz o build. Se algo falhar, o PR mostra em vermelho.
- **Deploy** (`deploy.yml`): em cada push para `main`, roda os testes, compila o site com o
  caminho do repositório (`--base=/<repositório>/`) e o publica no GitHub Pages. Também pode ser
  disparado à mão pela aba Actions.

Para o deploy funcionar, o repositório precisa ter o GitHub Pages configurado com a opção
*Settings → Pages → Source: GitHub Actions*. Isso é feito uma única vez.

## Estrutura

```
├── index.html                     # Página inicial (inglês; as de es/ e pt/ são iguais)
├── visualizer.html                # Página do visualizador
├── laboratorio.html               # Laboratório de desempenho
├── experimentos.html              # Experimentos: vantagens da PGA
├── documentacion.html             # Documentação: diagramas e este README
├── es/, pt/                       # As mesmas 5 páginas em espanhol e em português (npm run paginas)
├── style.css                      # Tailwind v4 + cores do tema claro/escuro
├── vite.config.js                 # Plugins (Tailwind, GLSL) e páginas do site
├── docs/
│   ├── README.md                  # README em inglês (o que o GitHub mostra no repositório)
│   ├── DIAGRAMAS.md               # Diagramas em Mermaid (desenhados pelo GitHub e pelo site)
│   └── es/, pt/                   # README e diagramas em espanhol e em português (este documento)
├── public/                        # Arquivos estáticos servidos como estão
│   ├── capturas/              # Capturas do README (npm run capturas); es/ e pt/ por idioma
│   ├── models/                # Figuras .glb, todas do Blender
│   └── textures/texture.jpg
├── src/
│   ├── entries/                   # Inicialização de cada página (home, visualizer, lab, experiments, docs)
│   ├── i18n/                      # Idiomas: textos (en.js, es.js, pt.js), páginas e modelo HTML
│   ├── application/
│   │   ├── AppController.js       # Visualizador: controles → motor (CPU) → GPU; figura e cor
│   │   ├── StoryController.js     # Início: a rolagem move a cena da história
│   │   ├── LabController.js       # Laboratório: estatísticas ao vivo, medição e CSV
│   │   ├── ExperimentsController.js # Experimentos: cilindros, cubos e gráficos
│   │   ├── driftWorker.js         # Simulação de deriva em uma thread separada (Web Worker)
│   │   ├── story/steps.js         # Cena e fórmulas de cada passo da história
│   │   └── catalog.js             # Figuras e cores disponíveis
│   ├── core/                      # Matemática pura, sem dependências do DOM
│   │   ├── PgaEngine.js           # Pontos, rotores, transladores e sanduíche com chasles,
│   │   │                          # e texto legível de cada elemento
│   │   ├── MotionLogic.js         # Retas (createLine), eixos X/Y/Z e computeMotor()
│   │   ├── RigidMotionMath.js     # Matriz 4×4, 3×4 e motor em fórmulas fechadas (sem alocações)
│   │   └── experiments/           # skinning.js (torção) e drift.js (erro acumulado)
│   └── infrastructure/
│       ├── render/
│       │   ├── SceneManager.js    # Cena, câmera orbital, luzes e laço de renderização
│       │   ├── ReferenceAxes.js   # Eixos X/Y/Z (vermelho/verde/azul) com rótulos e grade
│       │   ├── KeyboardNavigation.js # Mover-se com W/A/S/D/Q/E
│       │   ├── ModelLoader.js     # Carregamento de modelos .glb (com cache) e cor
│       │   ├── PgaMotorEffect.js  # Injeta o motor PGA nos materiais do Three.js
│       │   ├── MotionGuides.js    # Desenha a reta de rotação L e a seta de translação
│       │   ├── BenchmarkScene.js  # Laboratório: N figuras com cada um dos 5 métodos
│       │   ├── ExperimentScenes.js # Experimentos: cilindros torcidos e cubos com deriva
│       │   └── shaders/
│       │       ├── pgaMotor.glsl         # Motor único como uniform (usa chs_applyPoint de chasles/glsl)
│       │       └── benchmarkMotion.glsl  # Motor por figura: vindo da CPU ou calculado na GPU
│       └── ui/
│           ├── SiteHeader.js      # Cabeçalho comum: logo, navegação, idioma e tema
│           ├── theme.js           # Tema claro/escuro (sistema + preferência salva)
│           ├── scrollSteps.js     # Passo ativo e avanço (0 a 1) conforme a rolagem
│           ├── lineChart.js       # Gráfico de linhas SVG acessível (legenda, tooltip, tabela)
│           ├── markdownView.js    # Markdown → HTML (marked) e diagramas (Mermaid, carga sob demanda)
│           ├── pages/             # Layout de cada página (HomePage, VisualizerPage...)
│           └── controls.js        # Painel: reta, ângulo, distância, animação, leitura de L/R/T/M
├── scripts/
│   ├── models.mjs                 # npm run models: encontra o Blender e gera as figuras
│   ├── capturas.mjs               # npm run capturas: capturas do README com o Chrome sem janela
│   ├── paginas.mjs                # npm run paginas: escreve os .html de cada página e idioma
│   └── blender/figuras.py         # Script do Blender que cria e exporta as figuras (.glb)
└── tests/
    ├── pga.test.js                # Testes: rotação, translação e fórmula do shader
    ├── rigid-motion.test.js       # Testes: matriz e motor do laboratório fazem o mesmo movimento
    ├── experiments.test.js        # Testes: torção (volume, rigidez) e deriva
    ├── i18n.test.js               # Testes: os três idiomas têm os mesmos textos e os .html estão em dia
    └── story.test.js              # Testes: a história não volta atrás e seus valores coincidem com o cálculo à mão
```

## Páginas

| Página | Arquivo | Conteúdo |
|---|---|---|
| Início | `index.html` | Apresentação, público do projeto, **história contada com a rolagem**, tecnologias e equipe |
| Visualizador | `visualizer.html` | O visor 3D interativo com o painel de controles |
| Laboratório | `laboratorio.html` | Comparação de desempenho: matrizes vs motores PGA com milhares de figuras |
| Experimentos | `experimentos.html` | Torção ao dobrar e erro acumulado: vantagens da PGA que se veem e se medem |
| Documentação | `documentacion.html` | Diagramas de módulos, classes, fluxo e sequência, e este README |

Para adicionar uma página: inclua-a em `PAGES` em `src/i18n/languages.js`, escreva seu título e sua
descrição em `meta` de `src/i18n/en.js`, `es.js` e `pt.js`, crie sua entrada em `src/entries/` e
rode `npm run paginas`, que cria seu `.html` em cada idioma. O build e a navegação a tomam dessa
lista.

## Idiomas

O site está em inglês (na raiz), espanhol (`/es/`) e português (`/pt/`), como o site do chasles.
Os nomes dos arquivos são os mesmos nos três idiomas, então os links já compartilhados continuam
funcionando. O seletor do cabeçalho leva à mesma página em outro idioma, e cada página declara suas
versões com `hreflang` e uma prévia para redes sociais (Open Graph).

- Os textos estão em `src/i18n/en.js`, `es.js` e `pt.js`, com as mesmas chaves (verificado por
  `tests/i18n.test.js`). As fórmulas não se traduzem: os textos as citam com `{marcadores}`.
- A documentação tem sua própria cópia por idioma: `docs/` (inglês), `docs/es/` e `docs/pt/`.
- Em português usam-se os termos habituais da literatura: motor, rotor, translador, reta,
  álgebra geométrica projetiva.

## História com rolagem (início)

A cena 3D fica fixa enquanto se percorrem 8 passos, com uma ideia cada: ponto, reta, rotor,
translador, motor, mover uma reta, girar em torno de qualquer reta e parafuso (teorema de Chasles).
O avanço da rolagem dentro de cada passo é a "barra de reprodução" da sua animação; uma barra
sobre a cena mostra o avanço de toda a história e o cartão mostra os valores ao vivo.

- As animações estão em `src/application/story/steps.js` e os textos em `src/i18n/` (em
  `story.steps`). Cada passo define `scene(t)` com t entre 0 e 1. A cena nunca volta atrás: o que
  se vê no fim de um passo deve coincidir com o início do seguinte (verificado por
  `tests/story.test.js`); o resto só aparece ou desaparece.
- O cubo é movido pela GPU (shader) e o ponto P pela CPU (chasles), com o mesmo motor.
- No celular e no tablet o cartão fica abaixo da cena e só aparece o do passo ativo.
- Com "reduzir movimento" ativado no sistema, cada passo mostra diretamente seu resultado.

## Laboratório de desempenho

Anima de 1.000 a 1.000.000 de figuras, cada uma girando em torno do próprio eixo, com cinco
métodos que produzem **exatamente o mesmo movimento** e usam o mesmo material:

| Método | Quem calcula | Dados CPU → GPU por frame |
|---|---|---|
| A. Matriz 4×4 (CPU) | A CPU, uma matriz 4×4 por figura | 64 bytes por figura |
| E. Matriz 3×4 (CPU) | A CPU, a matriz sem a linha (0, 0, 0, 1) | 48 bytes por figura |
| B. Motor PGA (CPU) | A CPU, um motor por figura | 32 bytes por figura |
| D. Matriz (GPU) | A GPU, a partir do tempo | 4 bytes no total |
| C. Motor PGA (GPU) | A GPU, a partir do tempo | 4 bytes no total |

Eles são comparados mudando uma só coisa de cada vez: **A, E e B** (representações calculadas na
CPU) e **D contra C** (matriz contra motor, calculados na GPU). Assim se separa quanto vem de usar
a GPU e quanto vem da PGA.

**Modo "Só transferência"** (desligar "Recalcular a cada frame"): as transformações são calculadas
uma vez e a cada frame só são reenviadas à GPU, como se viessem de um motor de física ou da rede.
Assim se mede apenas o custo de mover dados, que é onde importa o tamanho de cada representação.
C e D servem de referência (o que custa só desenhar). Convém usar icosaedros e muitas figuras para
que desenhar pese pouco.

**Rodadas**: com 3 ou 5 rodadas, a ordem dos métodos muda em cada uma (a rodada r começa pelo
método r) e a tabela mostra média ± desvio padrão. Um desvio grande indica uma medição pouco
confiável.

Sobre o tamanho, com honestidade: o motor ocupa metade de uma matriz 4×4, mas dois terços de uma
3×4, e o mesmo que um quatérnio dual (que também usa 8 números). Sua vantagem de tamanho é real
frente ao habitual em computação gráfica (4×4 ou 3×4); as outras vantagens da PGA são de
expressividade: uma única fórmula para pontos, retas e planos, e rotações em torno de qualquer reta.

- As fórmulas de A e E estão escritas à mão e sem criar objetos (`RigidMotionMath.js`); B usa
  `motor.fromRotationTranslation` do chasles, que também não cria objetos. Os testes verificam que
  os três fazem o mesmo movimento.
- "Medir todos os métodos" descarta 1 s de aquecimento e mede 4 s de cada um por rodada: FPS,
  ms por frame, pior frame (p95), ms de CPU e velocidade de envio à GPU. Os resultados podem ser
  copiados ou baixados em CSV.
- Para medir bem: janela visível (com a aba em segundo plano o navegador limita os FPS), sem mover
  a câmera, com o mesmo tamanho de janela e, em notebooks, com o carregador conectado. Os FPS não
  passam da taxa de atualização da tela: se todos chegarem ao teto, é preciso aumentar a quantidade
  de figuras.

## Experimentos: vantagens da PGA

Em velocidade pura PGA e matrizes empatam (o laboratório mostra). Estes experimentos medem
vantagens de outro tipo, sobre a **forma** dos objetos:

**1. Torção ao dobrar** (`core/experiments/skinning.js`). Um cilindro com dois ossos; cada vértice
mistura o movimento dos dois. Misturar matrizes ("linear blend skinning", o habitual em
videogames) não dá uma rotação: com 180° de torção o centro colapsa em uma linha (raio 0) e se
perde cerca de 20 % do volume. Misturar motores PGA (equivalente a "dual quaternion skinning") e
normalizar sempre dá um movimento rígido: a espessura se mantém em 100 % e o volume perto de
100 %. Ao dobrar muito, a mistura de motores pode inchar um pouco a articulação.

**2. Erro acumulado** (`core/experiments/drift.js`). Compõem-se até um milhão de rotações
pequenas arredondando a cada passo (float64, float32, e float16/bfloat16 simulados). Resultados:

- A matriz acumula **cisalhamento** (em bfloat16, mais de 40° depois de 100.000 passos: a figura se
  achata); o rotor tem cisalhamento **zero exato** com qualquer precisão, porque todo rotor não nulo
  é uma rotação vezes uma escala uniforme.
- O rotor **não** é mais preciso em tudo: seu erro de escala e de orientação pode ser igual ou maior
  (em float32 sua escala deriva mais que a da matriz). A vantagem é que seu erro é de um só tipo,
  inofensivo para a forma e fácil de corrigir.
- Corrigir: normalizar um rotor (1 raiz) é um pouco mais rápido que ortonormalizar uma matriz
  (Gram-Schmidt, 2 raízes): entre 1,2 e 1,8 vezes nos nossos testes, ambos sem criar objetos.

Os gráficos usam uma paleta validada para daltonismo e contraste nos dois temas (azul = PGA,
laranja = matrizes), com legenda, rótulos diretos e tabela com os dados.

## Tema claro e escuro

O botão do cabeçalho (ao lado do seletor de idioma) muda o tema em todo o site. Na primeira vez
usa-se o do sistema operacional; depois, lembra-se o escolhido (`localStorage`). As cores são
definidas pela sua função em `style.css` (`bg-panel`, `text-fg`, `border-edge`, `text-rotor`,
`text-recta`, `text-traslador`...), então um componente novo se adapta sozinho aos dois temas.
A cena 3D também muda: grade, eixos e guias usam tons que contrastam com cada fundo.

## Controles do visor

| Ação | Controle |
|---|---|
| Girar a câmera | Arrastar com o mouse |
| Zoom | Roda do mouse |
| Deslocar a câmera | Botão direito e arrastar |
| Mover-se pela cena | Clicar no visor e depois W / A / S / D |
| Descer / subir | Q / E |
| Mover-se mais rápido | Manter Shift |
| Voltar à vista inicial | R |

Os eixos seguem a convenção habitual: **X vermelho, Y verde, Z azul**. A reta de rotação `L`
é a linha âmbar tracejada e a seta rosa é a translação.

## Figuras

Todas as figuras vêm do **Blender**:

- `cube.glb` foi exportado à mão pela equipe.
- Esfera, toro, nó, icosaedro, cone e **Suzanne** (a macaca do Blender) são gerados pelo script
  `scripts/blender/figuras.py`. Ele usa primitivas, uma curva com perfil circular para o nó e
  subdivisão para a Suzanne; centraliza cada figura, a escala para 2 unidades e a exporta como
  `.glb`. A Suzanne é assimétrica, então dá para ver claramente para onde ela ficou virada depois
  de girar.

Para regenerá-las é preciso o Blender 4.1 ou superior:

```bash
npm run models                                    # procura o Blender no PATH e nos caminhos habituais
BLENDER="C:\caminho\para\blender.exe" npm run models # ou indicando o caminho
```

Para adicionar ou substituir uma figura do Blender à mão:

1. No Blender: *File → Export → glTF 2.0*, formato **glTF Binary (.glb)**.
   Convém que meça umas 2 unidades (de -1 a 1, como o cubo) e que esteja centrada na origem.
2. Copiar o arquivo para `public/models/`.
3. Adicionar ou editar sua entrada em `src/application/catalog.js` e seu nome em `catalog.figures`
   de `src/i18n/en.js`, `es.js` e `pt.js`.

## Como funciona

1. **Controles** (`controls.js`): o usuário escolhe eixo, ângulo e distância.
2. **CPU** (`MotionLogic.js` + chasles): o motor `M = T·R` é calculado uma vez por mudança.
   Só 8 números: o rotor `(s, e23, e31, e12)` e a parte ideal `(e01, e02, e03, e0123)`.
3. **GPU** (`pgaMotor.glsl`): o vertex shader recebe esses 8 números como dois `vec4` e aplica
   o motor a cada vértice (gira e translada) e a cada normal (só gira), com `chs_applyPoint` e
   `chs_applyDirection` de `chasles/glsl`.

As funções do shader fazem a mesma conta que `motor.sandwichVec3` e `motor.sandwichDirection`
do chasles (verificado pelos testes do chasles na GPU), e `npm test` compara `sandwichVec3` com
o produto sanduíche `M P M̃`.

## Convenções PGA

- Base do chasles (estilo bivector.net): `e23, e31, e12` e `e032, e013, e021`. Um motor é guardado
  como `(s, e23, e31, e12 | e01, e02, e03, e0123)`, um ponto como `(x, y, z, w)` e uma reta como
  `(direção | momento)`.
- Ponto `(x, y, z)` → `x·e032 + y·e013 + z·e021 + e123`.
- Reta pelo ponto `p` com direção `d`: é construída pela origem (`d.x·e23 + d.y·e31 + d.z·e12`)
  e levada até `p` com um translador: `L = T L₀ T̃`. É o mesmo sanduíche que move pontos.
- Rotor em torno da reta `L`: `R = exp(-θ/2 · L)` (regra da mão direita). Funciona igual se `L`
  não passa pela origem; com matrizes seria preciso transladar, girar e transladar de volta.
- Translador segundo o vetor `v`: `T = 1 - (v.x·e01 + v.y·e02 + v.z·e03)/2`.
- Motor: `M = T·R` (primeiro gira, depois translada): `motor.mul(out, T, R)` aplica `R` primeiro.
  É aplicado com o sanduíche `M X M̃`.

## Projeto irmão: chasles

Deste visualizador nasceu o **[chasles](https://github.com/FelipeBeltranING/chasles)**, uma
biblioteca de PGA para a web publicada no npm (`npm install chasles`), e hoje o visualizador a usa
para a matemática e os shaders. Tem motores, pontos, retas e planos em TypeScript, shaders GLSL e
WGSL (f32 e f16) e um adaptador para Three.js, sem dependências. O visualizador serve para *ver* e
*aprender* a PGA; o chasles, para *usá-la* nos seus próprios projetos.

## Autores

Martin Pineda, David Beltrán.
