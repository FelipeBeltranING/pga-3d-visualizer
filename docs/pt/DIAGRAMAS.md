# Diagramas do projeto

[English](../DIAGRAMAS.md) · [Español](../es/DIAGRAMAS.md) · **Português** <!-- idiomas -->

Quatro visões do mesmo sistema, pensadas para públicos diferentes: módulos e classes para
engenharia de software, o fluxo do algoritmo para matemática e física, e a sequência da
interação. Estão escritos em [Mermaid](https://mermaid.js.org/): o GitHub e a página de
Documentação do site os desenham a partir deste mesmo arquivo.

## Diagrama de módulos

Arquitetura em camadas por responsabilidade. As setas indicam "depende de". O núcleo
matemático não depende de nenhuma outra camada: pode ser testado sem navegador (`npm test`).

```mermaid
flowchart LR
    subgraph entradas["Entradas · src/entries"]
        direction TB
        eHome["home.js"]
        eVis["visualizer.js"]
        eLab["lab.js"]
        eExp["experiments.js"]
        eDocs["docs.js"]
    end

    subgraph aplicacion["Aplicação · src/application"]
        direction TB
        appCtrl["AppController"]
        storyCtrl["StoryController"]
        labCtrl["LabController"]
        expCtrl["ExperimentsController"]
        catalog["catalog.js"]
        steps["story/steps.js"]
        worker["driftWorker.js"]
    end

    subgraph render["Render 3D · src/infrastructure/render"]
        direction TB
        sceneMgr["SceneManager"]
        loader["ModelLoader"]
        effect["PgaMotorEffect"]
        guides["MotionGuides"]
        bench["BenchmarkScene"]
        expScenes["ExperimentScenes"]
        shaders["shaders/*.glsl"]
    end

    subgraph interfaz["Interface · src/infrastructure/ui"]
        direction TB
        header["SiteHeader"]
        theme["theme.js"]
        controls["controls.js"]
        scroll["scrollSteps.js"]
        chart["lineChart.js"]
        pages["pages/*"]
    end

    subgraph idiomas["Idiomas · src/i18n"]
        direction TB
        dicts["en.js · es.js · pt.js"]
        langs["languages.js · html.js"]
    end

    subgraph nucleo["Núcleo matemático · src/core"]
        direction TB
        engine["PgaEngine.js · chasles"]
        motion["MotionLogic.js"]
        rigid["RigidMotionMath.js"]
        skinning["experiments/skinning.js"]
        drift["experiments/drift.js"]
    end

    entradas --> aplicacion
    entradas --> interfaz
    aplicacion --> render
    aplicacion --> interfaz
    aplicacion --> nucleo
    render --> nucleo
    interfaz -.-> nucleo
    interfaz --> idiomas
    aplicacion --> idiomas
```

## Diagrama de classes

As classes principais e os módulos de funções (marcados como `module`). Os losangos preenchidos
indicam que uma classe cria e é dona da outra; as setas tracejadas, que a usa.

```mermaid
classDiagram
    direction LR

    class AppController {
        -SceneManager sceneManager
        -ModelLoader modelLoader
        -PgaMotorEffect motorEffect
        -MotionGuides guides
        +init() Promise
        -updateMotor(state)
        -showFigure(figureId)
        -applyColor(colorId)
    }
    class StoryController {
        +init() Promise
        -render()
    }
    class LabController {
        +init()
        -measureAll() Promise
        -renderResults()
    }
    class ExperimentsController {
        +init()
        -updateTwist()
        -simulate()
    }
    class SceneManager {
        +Scene scene
        +PerspectiveCamera camera
        +onUpdate(callback)
        +setTheme(theme)
        +frameSphere(radius)
        +resetView()
        +dispose()
    }
    class KeyboardNavigation {
        +update(delta)
        +dispose()
    }
    class ModelLoader {
        +load(path) Promise
        +setColor(model, color)$
    }
    class PgaMotorEffect {
        +uniforms
        +setMotor(motor)
        +applyTo(object3D)
    }
    class MotionGuides {
        +update(params)
        +setLineVisible(visible)
        +setTheme(theme)
    }
    class BenchmarkScene {
        +configure(config)
        +setRecompute(recompute, t)
        +update(t) number
    }
    class TwistScene {
        +update(matrixPositions, pgaPositions)
    }
    class DriftScene {
        +show(matrix, rotor)
    }
    class MotionLogic {
        <<module>>
        +createLine(point, axis)
        +computeMotor(params)
        +computeMotorParts(params)
    }
    class PgaEngine {
        <<module>>
        +createPoint(x, y, z)
        +createRotor(angle, line)
        +createTranslator(vector)
        +applyMotorToPoint(motor, point)
        +applyMotorToLine(motor, line)
        +formatMultivector(element, blades)
    }
    class RigidMotionMath {
        <<module>>
        +writeMatrix(out, o, ...)
        +writeMatrix3x4(out, o, ...)
        +writeMotor(out, o, ...)
    }
    class controls {
        <<module>>
        +createControls(container, handlers)
    }

    AppController *-- SceneManager
    AppController *-- ModelLoader
    AppController *-- PgaMotorEffect
    AppController *-- MotionGuides
    AppController ..> controls : cria o painel
    AppController ..> MotionLogic : calcula M
    StoryController *-- SceneManager
    StoryController *-- PgaMotorEffect
    StoryController ..> MotionLogic
    LabController *-- SceneManager
    LabController *-- BenchmarkScene
    ExperimentsController *-- TwistScene
    ExperimentsController *-- DriftScene
    SceneManager *-- KeyboardNavigation
    MotionLogic ..> PgaEngine
    BenchmarkScene ..> RigidMotionMath
```

## Fluxograma

O algoritmo, desde que o usuário muda um controle até a GPU desenhar a figura. A CPU calcula o
motor uma única vez por mudança; a GPU o aplica a cada vértice a cada frame.

```mermaid
flowchart TD
    subgraph cpu["CPU · uma vez por mudança (chasles)"]
        start(["O usuário muda um controle"]) --> params[/"Parâmetros: eixo d, ângulo θ,<br/>ponto p, eixo e distância"/]
        params --> line0["Reta pela origem<br/>L₀ = dₓ·e23 + d_y·e31 + d_z·e12"]
        line0 --> line["Levar a reta ao ponto p<br/>L = Tₚ L₀ T̃ₚ"]
        line --> rotor["Rotor<br/>R = exp(−θ/2 · L)"]
        rotor --> translator["Translador<br/>T = 1 − d/2 · (eixo · e0i)"]
        translator --> motor["Motor<br/>M = T · R, normalizado"]
        motor --> pack["8 números, como o chasles os guarda<br/>(s, e23, e31, e12) e (e01, e02, e03, e0123)"]
    end
    subgraph gpuStage["GPU · a cada frame (vertex shader)"]
        gpu[["Para cada vértice"]] --> decompose["q ← parte rotacional de M<br/>t ← −2 · ideal(D · R̃)"]
        decompose --> apply["Posição: p′ = q p q* + t<br/>Normal: n′ = q n q*"]
        apply --> more{"Restam vértices?"}
        more -- Sim --> gpu
        more -- Não --> draw(["Desenhar o frame"])
    end
    pack --> gpu
    draw --> changed{"Mudou um controle?"}
    changed -- Sim --> params
    changed -- Não --> draw
```

## Diagrama de sequência

A interação no visualizador: quem chama quem quando o usuário mexe em um controle ou troca de
figura.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant C as Painel
    participant A as AppController
    participant M as MotionLogic
    participant E as PgaMotorEffect
    participant G as MotionGuides
    participant S as SceneManager
    participant GPU as GPU

    U->>C: Mexe em um controle
    C->>A: onChange(state)
    A->>M: computeMotorParts(params)
    M-->>A: L, R, T, M
    A->>E: setMotor(8 números)
    A->>G: update(L, t)
    A->>C: showMotor(L, R, T, M)
    loop A cada frame
        S->>GPU: render() com o motor
        GPU-->>S: X′ = M X M̃ por vértice
    end
    U->>C: Escolhe outra figura ou cor
    C->>A: onFigureChange / onColorChange
    A->>A: carregar figura (cache) e aplicar cor
```
