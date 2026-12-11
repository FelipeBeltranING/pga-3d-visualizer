# Diagramas del proyecto

[English](../DIAGRAMAS.md) · **Español** · [Português](../pt/DIAGRAMAS.md) <!-- idiomas -->

Cuatro vistas del mismo sistema, pensadas para públicos distintos: módulos y clases para
ingeniería de sistemas, el flujo del algoritmo para matemáticas y física, y la secuencia de la
interacción. Están escritos en [Mermaid](https://mermaid.js.org/): GitHub y la página de
Documentación del sitio los dibujan a partir de este mismo archivo.

## Diagrama de módulos

Arquitectura en capas por responsabilidad. Las flechas indican "depende de". El núcleo
matemático no depende de ninguna otra capa: se puede probar sin navegador (`npm test`).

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

    subgraph aplicacion["Aplicación · src/application"]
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

    subgraph interfaz["Interfaz · src/infrastructure/ui"]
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

## Diagrama de clases

Las clases principales y los módulos de funciones (marcados como `module`). Los rombos rellenos
indican que una clase crea y es dueña de la otra; las flechas punteadas, que la usa.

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
    AppController ..> controls : crea el panel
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

## Diagrama de flujo

El algoritmo, desde que el usuario cambia un control hasta que la GPU dibuja la figura. La CPU
calcula el motor una sola vez por cambio; la GPU lo aplica a cada vértice en cada frame.

```mermaid
flowchart TD
    subgraph cpu["CPU · una vez por cambio (chasles)"]
        start(["El usuario cambia un control"]) --> params[/"Parámetros: eje d, ángulo θ,<br/>punto p, eje y distancia"/]
        params --> line0["Recta por el origen<br/>L₀ = dₓ·e23 + d_y·e31 + d_z·e12"]
        line0 --> line["Llevar la recta al punto p<br/>L = Tₚ L₀ T̃ₚ"]
        line --> rotor["Rotor<br/>R = exp(−θ/2 · L)"]
        rotor --> translator["Traslador<br/>T = 1 − d/2 · (eje · e0i)"]
        translator --> motor["Motor<br/>M = T · R, normalizado"]
        motor --> pack["8 números, tal como los guarda chasles<br/>(s, e23, e31, e12) y (e01, e02, e03, e0123)"]
    end
    subgraph gpuStage["GPU · en cada frame (vertex shader)"]
        gpu[["Para cada vértice"]] --> decompose["q ← parte rotacional de M<br/>t ← −2 · ideal(D · R̃)"]
        decompose --> apply["Posición: p′ = q p q* + t<br/>Normal: n′ = q n q*"]
        apply --> more{"¿Quedan vértices?"}
        more -- Sí --> gpu
        more -- No --> draw(["Dibujar el frame"])
    end
    pack --> gpu
    draw --> changed{"¿Cambió un control?"}
    changed -- Sí --> params
    changed -- No --> draw
```

## Diagrama de secuencia

La interacción en el visualizador: quién llama a quién cuando el usuario mueve un control o
cambia de figura.

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuario
    participant C as Panel
    participant A as AppController
    participant M as MotionLogic
    participant E as PgaMotorEffect
    participant G as MotionGuides
    participant S as SceneManager
    participant GPU as GPU

    U->>C: Mueve un control
    C->>A: onChange(state)
    A->>M: computeMotorParts(params)
    M-->>A: L, R, T, M
    A->>E: setMotor(8 números)
    A->>G: update(L, t)
    A->>C: showMotor(L, R, T, M)
    loop Cada frame
        S->>GPU: render() con el motor
        GPU-->>S: X′ = M X M̃ por vértice
    end
    U->>C: Elige otra figura o color
    C->>A: onFigureChange / onColorChange
    A->>A: cargar figura (caché) y aplicar color
```
