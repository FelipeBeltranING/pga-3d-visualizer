# Project diagrams

**English** · [Español](../DIAGRAMAS.md) · [Português](../pt/DIAGRAMAS.md) <!-- idiomas -->

Four views of the same system, meant for different audiences: modules and classes for software
engineering, the flow of the algorithm for mathematics and physics, and the sequence of the
interaction. They are written in [Mermaid](https://mermaid.js.org/): GitHub and the site's
Documentation page draw them from this same file.

## Module diagram

A layered architecture by responsibility. The arrows mean "depends on". The maths core does not
depend on any other layer: it can be tested without a browser (`npm test`).

```mermaid
flowchart LR
    subgraph entradas["Entries · src/entries"]
        direction TB
        eHome["home.js"]
        eVis["visualizer.js"]
        eLab["lab.js"]
        eExp["experiments.js"]
        eDocs["docs.js"]
    end

    subgraph aplicacion["Application · src/application"]
        direction TB
        appCtrl["AppController"]
        storyCtrl["StoryController"]
        labCtrl["LabController"]
        expCtrl["ExperimentsController"]
        catalog["catalog.js"]
        steps["story/steps.js"]
        worker["driftWorker.js"]
    end

    subgraph render["3D rendering · src/infrastructure/render"]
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

    subgraph idiomas["Languages · src/i18n"]
        direction TB
        dicts["en.js · es.js · pt.js"]
        langs["languages.js · html.js"]
    end

    subgraph nucleo["Maths core · src/core"]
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

## Class diagram

The main classes and the function modules (marked as `module`). Filled diamonds mean that one
class creates and owns the other; dotted arrows, that it uses it.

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
    AppController ..> controls : creates the panel
    AppController ..> MotionLogic : computes M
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

## Flowchart

The algorithm, from the moment the user changes a control until the GPU draws the shape. The CPU
computes the motor once per change; the GPU applies it to every vertex in every frame.

```mermaid
flowchart TD
    subgraph cpu["CPU · once per change (chasles)"]
        start(["The user changes a control"]) --> params[/"Parameters: axis d, angle θ,<br/>point p, axis and distance"/]
        params --> line0["Line through the origin<br/>L₀ = dₓ·e23 + d_y·e31 + d_z·e12"]
        line0 --> line["Carry the line to the point p<br/>L = Tₚ L₀ T̃ₚ"]
        line --> rotor["Rotor<br/>R = exp(−θ/2 · L)"]
        rotor --> translator["Translator<br/>T = 1 − d/2 · (axis · e0i)"]
        translator --> motor["Motor<br/>M = T · R, normalized"]
        motor --> pack["8 numbers, as chasles stores them<br/>(s, e23, e31, e12) and (e01, e02, e03, e0123)"]
    end
    subgraph gpuStage["GPU · every frame (vertex shader)"]
        gpu[["For each vertex"]] --> decompose["q ← rotational part of M<br/>t ← −2 · ideal(D · R̃)"]
        decompose --> apply["Position: p′ = q p q* + t<br/>Normal: n′ = q n q*"]
        apply --> more{"Vertices left?"}
        more -- Yes --> gpu
        more -- No --> draw(["Draw the frame"])
    end
    pack --> gpu
    draw --> changed{"Did a control change?"}
    changed -- Yes --> params
    changed -- No --> draw
```

## Sequence diagram

The interaction in the visualizer: who calls whom when the user moves a control or switches
shape.

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant C as Panel
    participant A as AppController
    participant M as MotionLogic
    participant E as PgaMotorEffect
    participant G as MotionGuides
    participant S as SceneManager
    participant GPU as GPU

    U->>C: Moves a control
    C->>A: onChange(state)
    A->>M: computeMotorParts(params)
    M-->>A: L, R, T, M
    A->>E: setMotor(8 numbers)
    A->>G: update(L, t)
    A->>C: showMotor(L, R, T, M)
    loop Every frame
        S->>GPU: render() with the motor
        GPU-->>S: X′ = M X M̃ per vertex
    end
    U->>C: Picks another shape or colour
    C->>A: onFigureChange / onColorChange
    A->>A: load shape (cached) and apply colour
```
