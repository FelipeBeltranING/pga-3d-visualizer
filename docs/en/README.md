# 3D Geometric Visualizer · PGA

**English** · [Español](../README.md) · [Português](../pt/README.md) <!-- idiomas -->

**Interactive rotation and translation of 3D shapes with Projective Geometric Algebra** · repository `pga-3d-visualizer`

Rotate and translate 3D shapes with **Projective Geometric Algebra (PGA)**, Cl(3,0,1). The CPU computes
an 8-number **motor** with [chasles](https://felipebeltraning.github.io/chasles/) and the GPU applies it
to every vertex in a [Three.js](https://threejs.org/) shader.

> **Try it in your browser, nothing to install:**
> **<https://felipebeltraning.github.io/pga-3d-visualizer/>**

![Visualizer: Suzanne turning 65° about a line that does not pass through the origin and moving along X](../../public/capturas/en/visualizador.jpg)

## What you can do

- **Turn about any line**, not just the axes. You pick the direction and a point it passes
  through, and PGA handles it with a single formula, R = exp(−θ/2 · L).
- **Translate** along X, Y or Z, and combine both into a **motor** M = T · R.
- **Choose among 7 shapes made in Blender** (cube, Suzanne, sphere, torus, knot, icosahedron and
  cone) and 6 colours.
- **See the maths live:** the line L, the rotor R, the translator T and the motor M are shown
  while you move the controls.
- **Learn with a scroll-driven story,** measure performance with up to 1,000,000
  shapes and look at experiments that compare PGA with matrices.
- **Light and dark theme,** W/A/S/D navigation through the scene and the site in **English,
  Spanish and Portuguese**.

## A tour of the site

| Home: the story is told by scrolling | Visualizer in the light theme |
|---|---|
| ![Story: the motor M = T·R and its 8 numbers](../../public/capturas/en/historia.jpg) | ![Visualizer in the light theme with the knot turned −110°](../../public/capturas/en/visualizador-claro.jpg) |
| **Lab:** matrices versus motors with thousands of shapes | **Experiments:** the mesh does not collapse when twisted |
| ![Performance lab with 10,000 icosahedra](../../public/capturas/en/laboratorio.jpg) | ![Twist experiment: matrices versus PGA motors](../../public/capturas/en/experimentos.jpg) |
| **Documentation:** diagrams and this README inside the site | **Home page** |
| ![Flowchart of the algorithm](../../public/capturas/en/documentacion.jpg) | ![Home page of the site](../../public/capturas/en/inicio.jpg) |

The screenshots are generated from the published site with `npm run capturas`
(`scripts/capturas.mjs`, which drives a headless Chrome), one set per language.

## In 30 seconds: how it works

```text
Controls ──► CPU (chasles): line L, rotor R, translator T, motor M = T·R   ← once per change
                 │  8 numbers: (s, e23, e31, e12) and (e01, e02, e03, e0123)
                 ▼
          GPU (vertex shader): X' = M X M̃ at every vertex                   ← every frame
```

- **A point** is a trivector: `P = x·e032 + y·e013 + z·e021 + e123`.
- **A line** is a bivector, and it moves with the same sandwich as points: `L = T L₀ T̃`.
- **Rotor:** `R = exp(−θ/2 · L)`; it works the same even if `L` does not pass through the origin.
- **Translator:** `T = 1 − d/2 · (axis · e0)`. **Motor:** `M = T · R`.

Details in [How it works](#how-it-works) and [PGA conventions](#pga-conventions). The module,
class, flow and sequence diagrams are in [DIAGRAMAS.md](DIAGRAMAS.md) and on the Documentation
page of the site.

## Technologies

| Piece | Used for |
|---|---|
| [chasles](https://felipebeltraning.github.io/chasles/) | PGA geometric algebra on the CPU and the motor's GLSL functions |
| [Three.js](https://threejs.org/) + GLSL | 3D scene and the shaders that apply the motor on the GPU |
| [Vite 8](https://vite.dev/) | Development server and build of the pages |
| [Tailwind CSS 4](https://tailwindcss.com/) | Styles and light/dark theme |
| [Mermaid](https://mermaid.js.org/) + [marked](https://marked.js.org/) | Diagrams and README inside the site |
| [Blender](https://www.blender.org/) | The 3D shapes (`.glb`) |
| GitHub Actions + Pages | Tests on every PR and automatic publishing |

## Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 8)

## Usage

```bash
npm install     # install dependencies
npm run dev     # development server with hot reload
npm test        # tests (node:test)
npm run build   # production build in dist/
npm run preview # serve the build locally
npm run models  # regenerate the shapes in public/models/ with Blender
npm run capturas # regenerate the README screenshots from the published site
npm run paginas # regenerate each language's .html after changing a title or a description
```

## Continuous integration and publishing

Two GitHub Actions workflows in `.github/workflows/`:

- **CI** (`ci.yml`): on every pull request and every push to `main` it installs the dependencies,
  runs `npm test` and builds. If something fails, the PR shows it in red.
- **Deploy** (`deploy.yml`): on every push to `main` it runs the tests, builds the site with the
  repository path (`--base=/<repository>/`) and publishes it on GitHub Pages. It can also be
  started by hand from the Actions tab.

For the deploy to work, the repository must have GitHub Pages set to
*Settings → Pages → Source: GitHub Actions*. This is done once.

## Structure

```
├── index.html                     # Home page (English; the ones in es/ and pt/ are the same)
├── visualizer.html                # Visualizer page
├── laboratorio.html               # Performance lab
├── experimentos.html              # Experiments: advantages of PGA
├── documentacion.html             # Documentation: diagrams and this README
├── es/, pt/                       # The same 5 pages in Spanish and Portuguese (npm run paginas)
├── style.css                      # Tailwind v4 + light/dark theme colours
├── vite.config.js                 # Plugins (Tailwind, GLSL) and the site's pages
├── docs/
│   ├── README.md                  # README in Spanish
│   ├── DIAGRAMAS.md               # Mermaid diagrams (drawn by GitHub and by the site)
│   └── en/, pt/                   # README and diagrams in English (this document) and Portuguese
├── public/                        # Static files served as they are
│   ├── capturas/              # README screenshots (npm run capturas); en/ and pt/ per language
│   ├── models/                # .glb shapes, all from Blender
│   └── textures/texture.jpg
├── src/
│   ├── entries/                   # Start-up of each page (home, visualizer, lab, experiments, docs)
│   ├── i18n/                      # Languages: texts (en.js, es.js, pt.js), pages and HTML template
│   ├── application/
│   │   ├── AppController.js       # Visualizer: controls → motor (CPU) → GPU; shape and colour
│   │   ├── StoryController.js     # Home: scrolling moves the story scene
│   │   ├── LabController.js       # Lab: live statistics, measurement and CSV
│   │   ├── ExperimentsController.js # Experiments: cylinders, cubes and charts
│   │   ├── driftWorker.js         # Drift simulation in a separate thread (Web Worker)
│   │   ├── story/steps.js         # Scene and formulas of each story step
│   │   └── catalog.js             # Available shapes and colours
│   ├── core/                      # Pure maths, no DOM dependencies
│   │   ├── PgaEngine.js           # Points, rotors, translators and the sandwich with chasles,
│   │   │                          # and readable text for each element
│   │   ├── MotionLogic.js         # Lines (createLine), X/Y/Z axes and computeMotor()
│   │   ├── RigidMotionMath.js     # 4×4 matrix, 3×4 matrix and motor in closed form (no allocations)
│   │   └── experiments/           # skinning.js (twist) and drift.js (accumulated error)
│   └── infrastructure/
│       ├── render/
│       │   ├── SceneManager.js    # Scene, orbit camera, lights and render loop
│       │   ├── ReferenceAxes.js   # X/Y/Z axes (red/green/blue) with labels and grid
│       │   ├── KeyboardNavigation.js # Moving with W/A/S/D/Q/E
│       │   ├── ModelLoader.js     # Loading .glb models (cached) and colour
│       │   ├── PgaMotorEffect.js  # Injects the PGA motor into the Three.js materials
│       │   ├── MotionGuides.js    # Draws the rotation line L and the translation arrow
│       │   ├── BenchmarkScene.js  # Lab: N shapes with each of the 5 methods
│       │   ├── ExperimentScenes.js # Experiments: twisted cylinders and drifting cubes
│       │   └── shaders/
│       │       ├── pgaMotor.glsl         # One motor as a uniform (uses chs_applyPoint from chasles/glsl)
│       │       └── benchmarkMotion.glsl  # One motor per shape: from the CPU or computed on the GPU
│       └── ui/
│           ├── SiteHeader.js      # Shared header: logo, navigation, language and theme
│           ├── theme.js           # Light/dark theme (system + saved preference)
│           ├── scrollSteps.js     # Active step and progress (0 to 1) from the scroll
│           ├── lineChart.js       # Accessible SVG line chart (legend, tooltip, table)
│           ├── markdownView.js    # Markdown → HTML (marked) and diagrams (Mermaid, lazy-loaded)
│           ├── pages/             # Layout of each page (HomePage, VisualizerPage...)
│           └── controls.js        # Panel: line, angle, distance, animation, readout of L/R/T/M
├── scripts/
│   ├── models.mjs                 # npm run models: finds Blender and generates the shapes
│   ├── capturas.mjs               # npm run capturas: README screenshots with headless Chrome
│   ├── paginas.mjs                # npm run paginas: writes the .html of each page and language
│   └── blender/figuras.py         # Blender script that creates and exports the shapes (.glb)
└── tests/
    ├── pga.test.js                # Tests: rotation, translation and the shader formula
    ├── rigid-motion.test.js       # Tests: the lab's matrix and motor make the same motion
    ├── experiments.test.js        # Tests: twist (volume, rigidity) and drift
    ├── i18n.test.js               # Tests: the three languages have the same texts and the .html files are up to date
    └── story.test.js              # Tests: the story never goes back and its values match the hand calculation
```

## Pages

| Page | File | Content |
|---|---|---|
| Home | `index.html` | Landing, who the project is for, **story told by scrolling**, technologies and team |
| Visualizer | `visualizer.html` | The interactive 3D viewer with the control panel |
| Lab | `laboratorio.html` | Performance comparison: matrices vs PGA motors with thousands of shapes |
| Experiments | `experimentos.html` | Twisting a bent joint and accumulated error: advantages of PGA you can see and measure |
| Documentation | `documentacion.html` | Module, class, flow and sequence diagrams, and this README |

To add a page: add it to `PAGES` in `src/i18n/languages.js`, write its title and description in
`meta` in `src/i18n/en.js`, `es.js` and `pt.js`, create its entry in `src/entries/` and run
`npm run paginas`, which creates its `.html` in each language. The build and the navigation take it
from that list.

## Languages

The site is in English (at the root), Spanish (`/es/`) and Portuguese (`/pt/`), like the chasles
site. File names are the same in all three languages, so links that were already shared keep
working. The selector in the header goes to the same page in another language, and every page
declares its versions with `hreflang` and a social preview (Open Graph).

- The texts are in `src/i18n/en.js`, `es.js` and `pt.js`, with the same keys (checked by
  `tests/i18n.test.js`). Formulas are not translated: the texts cite them with `{placeholders}`.
- The documentation has its own copy per language: `docs/` (Spanish), `docs/en/` and `docs/pt/`.
- The Portuguese version uses the usual terms of the literature: motor, rotor, translador, reta,
  álgebra geométrica projetiva.

## Scroll story (home page)

The 3D scene stays fixed while you scroll through 8 steps, one idea each: point, line, rotor,
translator, motor, moving a line, turning about any line, and screw (Chasles' theorem).
The scroll progress inside each step is the "playhead" of its animation; a bar over the scene
shows the progress of the whole story and the card shows the live values.

- The animations are in `src/application/story/steps.js` and the texts in `src/i18n/` (under
  `story.steps`). Each step defines `scene(t)` with t between 0 and 1. The scene never goes back:
  what is seen at the end of a step must match the start of the next one (checked by
  `tests/story.test.js`); everything else only appears or disappears.
- The cube is moved by the GPU (shader) and the point P by the CPU (chasles), with the same motor.
- On phones and tablets the card sits below the scene and only the active step's card is shown.
- With "reduce motion" turned on in the system, each step shows its result directly.

## Performance lab

It animates from 1,000 to 1,000,000 shapes, each one turning about its own axis, with five
methods that produce **exactly the same motion** and use the same material:

| Method | Who computes | CPU → GPU data per frame |
|---|---|---|
| A. 4×4 matrix (CPU) | The CPU, one 4×4 matrix per shape | 64 bytes per shape |
| E. 3×4 matrix (CPU) | The CPU, the matrix without the (0, 0, 0, 1) row | 48 bytes per shape |
| B. PGA motor (CPU) | The CPU, one motor per shape | 32 bytes per shape |
| D. Matrix (GPU) | The GPU, from the time | 4 bytes in total |
| C. PGA motor (GPU) | The GPU, from the time | 4 bytes in total |

They are compared by changing one thing at a time: **A, E and B** (representations computed on
the CPU) and **D versus C** (matrix versus motor, computed on the GPU). That separates how much
comes from using the GPU and how much comes from PGA.

**"Transfer only" mode** (turn off "Recompute every frame"): the transforms are computed once
and every frame they are only sent again to the GPU, as if they came from a physics engine or the
network. That measures only the cost of moving data, which is where the size of each
representation matters. C and D are the reference (what drawing alone costs). Use icosahedra and
many shapes so that drawing weighs little.

**Rounds**: with 3 or 5 rounds, the order of the methods changes in each one (round r starts with
method r) and the table shows the mean ± the standard deviation. A large deviation means an
unreliable measurement.

About size, to be fair: the motor takes half the space of a 4×4 matrix, but two thirds of a 3×4
one, and the same as a dual quaternion (which also uses 8 numbers). Its size advantage is real
against what graphics usually uses (4×4 or 3×4); the other advantages of PGA are about
expressiveness: one formula for points, lines and planes, and rotations about any line.

- The formulas of A and E are written by hand without allocating objects (`RigidMotionMath.js`);
  B uses chasles' `motor.fromRotationTranslation`, which does not allocate either. The tests check
  that all three make the same motion.
- "Measure all methods" discards 1 s of warm-up and measures 4 s of each per round: FPS,
  ms per frame, worst frame (p95), CPU ms and the rate of data sent to the GPU. The results can be
  copied or downloaded as CSV.
- To measure well: keep the window visible (in a background tab the browser throttles the FPS),
  don't move the camera, keep the same window size and, on laptops, keep the charger plugged in.
  FPS cannot exceed the screen refresh rate: if every method hits the cap, raise the number of
  shapes.

## Experiments: advantages of PGA

In raw speed PGA and matrices tie (the lab shows it). These experiments measure advantages of
another kind, about the **shape** of objects:

**1. Twisting a bent joint** (`core/experiments/skinning.js`). A cylinder with two bones; each
vertex blends the motion of both. Blending matrices ("linear blend skinning", the usual choice in
video games) does not give a rotation: with a 180° twist the middle collapses to a line (radius 0)
and about 20 % of the volume is lost. Blending PGA motors (equivalent to "dual quaternion
skinning") and normalizing always gives a rigid motion: the thickness stays at 100 % and the volume
close to 100 %. With a strong bend, blending motors can make the joint bulge a little.

**2. Accumulated error** (`core/experiments/drift.js`). Up to a million small rotations are
composed, rounding at every step (float64, float32, and simulated float16/bfloat16). Results:

- The matrix accumulates **shear** (in bfloat16, more than 40° after 100,000 steps: the shape gets
  squashed); the rotor has **exactly zero** shear at any precision, because every non-zero rotor is
  a rotation times a uniform scale.
- The rotor is **not** more accurate across the board: its scale and orientation errors can be
  equal or larger (in float32 its scale drifts more than the matrix's). The advantage is that its
  error is of a single kind, harmless to the shape and easy to fix.
- Fixing it: normalizing a rotor (1 square root) is somewhat faster than orthonormalizing a
  matrix (Gram-Schmidt, 2 square roots): 1.2 to 1.8 times in our tests, neither allocating objects.

The charts use a palette checked for colour blindness and contrast in both themes (blue = PGA,
orange = matrices), with a legend, direct labels and a data table.

## Light and dark theme

The button in the header (next to the language selector) switches the theme across the whole
site. The first time, the operating system's theme is used; after that, the chosen one is
remembered (`localStorage`). Colours are defined by their role in `style.css` (`bg-panel`,
`text-fg`, `border-edge`, `text-rotor`, `text-recta`, `text-traslador`...), so a new component
adapts to both themes on its own. The 3D scene changes too: grid, axes and guides use tones that
contrast with each background.

## Viewer controls

| Action | Control |
|---|---|
| Orbit the camera | Drag with the mouse |
| Zoom | Mouse wheel |
| Pan the camera | Right click and drag |
| Move through the scene | Click the viewer, then W / A / S / D |
| Down / up | Q / E |
| Move faster | Hold Shift |
| Back to the initial view | R |

The axes follow the usual convention: **X red, Y green, Z blue**. The rotation line `L`
is the dashed amber line and the pink arrow is the translation.

## Shapes

All the shapes come from **Blender**:

- `cube.glb` was exported by hand by the team.
- Sphere, torus, knot, icosahedron, cone and **Suzanne** (Blender's monkey) are generated by the
  script `scripts/blender/figuras.py`. It uses primitives, a curve with a circular profile for the
  knot and subdivision for Suzanne; it centres each shape, scales it to 2 units and exports it as
  `.glb`. Suzanne is asymmetric, so you can clearly see which way she faces after a rotation.

Regenerating them needs Blender 4.1 or later:

```bash
npm run models                                  # looks for Blender on the PATH and in the usual places
BLENDER="C:\path\to\blender.exe" npm run models # or with its path
```

To add or replace a Blender shape by hand:

1. In Blender: *File → Export → glTF 2.0*, format **glTF Binary (.glb)**.
   It should measure about 2 units (from -1 to 1, like the cube) and be centred on the origin.
2. Copy the file to `public/models/`.
3. Add or edit its entry in `src/application/catalog.js` and its name in `catalog.figures` in
   `src/i18n/en.js`, `es.js` and `pt.js`.

## How it works

1. **Controls** (`controls.js`): the user picks the axis, angle and distance.
2. **CPU** (`MotionLogic.js` + chasles): the motor `M = T·R` is computed once per change.
   Just 8 numbers: the rotor `(s, e23, e31, e12)` and the ideal part `(e01, e02, e03, e0123)`.
3. **GPU** (`pgaMotor.glsl`): the vertex shader receives those 8 numbers as two `vec4` and applies
   the motor to every vertex (rotates and translates) and every normal (rotates only), with
   `chs_applyPoint` and `chs_applyDirection` from `chasles/glsl`.

The shader functions do the same computation as chasles' `motor.sandwichVec3` and
`motor.sandwichDirection` (checked by chasles' GPU tests), and `npm test` compares `sandwichVec3`
with the sandwich product `M P M̃`.

## PGA conventions

- chasles basis (bivector.net style): `e23, e31, e12` and `e032, e013, e021`. A motor is stored as
  `(s, e23, e31, e12 | e01, e02, e03, e0123)`, a point as `(x, y, z, w)` and a line as
  `(direction | moment)`.
- Point `(x, y, z)` → `x·e032 + y·e013 + z·e021 + e123`.
- Line through the point `p` with direction `d`: it is built through the origin
  (`d.x·e23 + d.y·e31 + d.z·e12`) and carried to `p` with a translator: `L = T L₀ T̃`. It is the same
  sandwich that moves points.
- Rotor about the line `L`: `R = exp(-θ/2 · L)` (right-hand rule). It works the same if `L` does
  not pass through the origin; with matrices you would have to translate, rotate and translate back.
- Translator by the vector `v`: `T = 1 - (v.x·e01 + v.y·e02 + v.z·e03)/2`.
- Motor: `M = T·R` (rotate first, then translate): `motor.mul(out, T, R)` applies `R` first.
  It is applied with the sandwich `M X M̃`.

## Sister project: chasles

This visualizer gave birth to **[chasles](https://github.com/FelipeBeltranING/chasles)**, a PGA
library for the web published on npm (`npm install chasles`), and today the visualizer uses it for
the maths and the shaders. It has motors, points, lines and planes in TypeScript, GLSL and WGSL
shaders (f32 and f16) and a Three.js adapter, with no dependencies. The visualizer is for *seeing*
and *learning* PGA; chasles is for *using* it in your own projects.

## Authors

Martin Pineda, David Beltrán.
