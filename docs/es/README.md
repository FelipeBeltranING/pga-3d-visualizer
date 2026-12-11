# 3D Geometric Visualizer · PGA

[English](../README.md) · **Español** · [Português](../pt/README.md) <!-- idiomas -->

**Rotación y traslación interactiva de figuras 3D con Álgebra Geométrica Proyectiva** · repositorio `pga-3d-visualizer`

Rota y traslada figuras 3D con **Álgebra Geométrica Proyectiva (PGA)**, Cl(3,0,1). La CPU calcula
un **motor** de 8 números con [chasles](https://felipebeltraning.github.io/chasles/) y la GPU lo aplica
a cada vértice en un shader de [Three.js](https://threejs.org/).

> **Pruébalo en el navegador, sin instalar nada:**
> **<https://felipebeltraning.github.io/pga-3d-visualizer/es/>**

![Visualizador: Suzanne girando 65° alrededor de una recta que no pasa por el origen y trasladándose en X](../../public/capturas/es/visualizador.jpg)

## Qué puedes hacer

- **Girar alrededor de cualquier recta**, no solo de los ejes. Eliges el eje y un punto por donde
  pasa, y PGA lo resuelve con una sola fórmula, R = exp(−θ/2 · L).
- **Trasladar** a lo largo de X, Y o Z, y combinar ambas cosas en un **motor** M = T · R.
- **Elegir entre 7 figuras hechas en Blender** (cubo, Suzanne, esfera, toro, nudo, icosaedro y
  cono) y 6 colores.
- **Ver la matemática en vivo:** la recta L, el rotor R, el traslador T y el motor M se muestran
  mientras mueves los controles.
- **Aprender con una historia guiada por scroll,** medir el rendimiento con hasta 1 000 000 de
  figuras y ver experimentos que comparan PGA con matrices.
- **Tema claro y oscuro,** navegación por la escena con W/A/S/D y el sitio en **inglés, español y
  portugués**.

## Recorrido por el sitio

| Inicio: la historia se cuenta con el scroll | Visualizador en tema claro |
|---|---|
| ![Historia: el motor M = T·R y sus 8 números](../../public/capturas/es/historia.jpg) | ![Visualizador en tema claro con el nudo girado −110°](../../public/capturas/es/visualizador-claro.jpg) |
| **Laboratorio:** matrices contra motores con miles de figuras | **Experimentos:** la malla no colapsa al torcerse |
| ![Laboratorio de rendimiento con 10 000 icosaedros](../../public/capturas/es/laboratorio.jpg) | ![Experimento de torsión: matrices frente a motores PGA](../../public/capturas/es/experimentos.jpg) |
| **Documentación:** diagramas y este README dentro del sitio | **Portada** |
| ![Diagrama de flujo del algoritmo](../../public/capturas/es/documentacion.jpg) | ![Portada del sitio](../../public/capturas/es/inicio.jpg) |

Las capturas se generan solas desde el sitio publicado con `npm run capturas`
(`scripts/capturas.mjs`, que usa Chrome sin ventana), una serie por idioma.

## En 30 segundos: cómo funciona

```text
Controles ──► CPU (chasles): recta L, rotor R, traslador T, motor M = T·R   ← una vez por cambio
                 │  8 números: (s, e23, e31, e12) y (e01, e02, e03, e0123)
                 ▼
          GPU (vertex shader): X' = M X M̃ en cada vértice                    ← cada frame
```

- **Un punto** es un trivector: `P = x·e032 + y·e013 + z·e021 + e123`.
- **Una recta** es un bivector, y se mueve con el mismo sándwich que los puntos: `L = T L₀ T̃`.
- **Rotor:** `R = exp(−θ/2 · L)`; funciona igual aunque `L` no pase por el origen.
- **Traslador:** `T = 1 − d/2 · (eje · e0)`. **Motor:** `M = T · R`.

Detalles en [Cómo funciona](#cómo-funciona) y [Convenciones PGA](#convenciones-pga). Los diagramas
de módulos, clases, flujo y secuencia están en [DIAGRAMAS.md](DIAGRAMAS.md) y en la página
Documentación del sitio.

## Tecnologías

| Pieza | Uso |
|---|---|
| [chasles](https://felipebeltraning.github.io/chasles/) | Álgebra geométrica PGA en la CPU y funciones GLSL del motor |
| [Three.js](https://threejs.org/) + GLSL | Escena 3D y shaders que aplican el motor en la GPU |
| [Vite 8](https://vite.dev/) | Servidor de desarrollo y build de las 5 páginas |
| [Tailwind CSS 4](https://tailwindcss.com/) | Estilos y tema claro/oscuro |
| [Mermaid](https://mermaid.js.org/) + [marked](https://marked.js.org/) | Diagramas y README dentro del sitio |
| [Blender](https://www.blender.org/) | Las figuras 3D (`.glb`) |
| GitHub Actions + Pages | Pruebas en cada PR y publicación automática |

## Requisitos

- Node.js 20.19+ o 22.12+ (lo exige Vite 8)

## Uso

```bash
npm install     # instalar dependencias
npm run dev     # servidor de desarrollo con recarga en caliente
npm test        # pruebas del núcleo PGA (node:test)
npm run build   # build de producción en dist/
npm run preview # servir el build localmente
npm run models  # regenerar las figuras de public/models/ con Blender
npm run capturas # regenerar las capturas del README desde el sitio publicado
npm run paginas # regenerar los .html de cada idioma tras cambiar un título o una descripción
```

## Integración continua y publicación

Dos flujos de GitHub Actions en `.github/workflows/`:

- **CI** (`ci.yml`): en cada pull request y en cada push a `main` instala las dependencias,
  corre `npm test` y hace el build. Si algo falla, el PR lo muestra en rojo.
- **Despliegue** (`deploy.yml`): en cada push a `main` corre las pruebas, compila el sitio con la
  ruta del repositorio (`--base=/<repositorio>/`) y lo publica en GitHub Pages. También se puede
  lanzar a mano desde la pestaña Actions.

Para que el despliegue funcione, el repositorio debe tener GitHub Pages configurado con la opción
*Settings → Pages → Source: GitHub Actions*. Se hace una sola vez.

## Estructura

```
├── index.html                     # Página de inicio (inglés; las de es/ y pt/ son iguales)
├── visualizer.html                # Página del visualizador
├── laboratorio.html               # Laboratorio de rendimiento
├── experimentos.html              # Experimentos: ventajas de PGA
├── documentacion.html             # Documentación: diagramas y este README
├── es/, pt/                       # Las mismas 5 páginas en español y en portugués (npm run paginas)
├── style.css                      # Tailwind v4 + colores del tema claro/oscuro
├── vite.config.js                 # Plugins (Tailwind, GLSL) y páginas del sitio
├── docs/
│   ├── README.md                  # README en inglés (el que GitHub muestra en el repositorio)
│   ├── DIAGRAMAS.md               # Diagramas en Mermaid (los dibujan GitHub y el sitio)
│   └── es/, pt/                   # README y diagramas en español (este documento) y en portugués
├── public/                        # Archivos estáticos servidos tal cual
│   ├── capturas/              # Capturas del README (npm run capturas); es/ y pt/ por idioma
│   ├── models/                # Figuras .glb, todas de Blender
│   └── textures/texture.jpg
├── src/
│   ├── entries/                   # Arranque de cada página (home, visualizer, lab, experiments, docs)
│   ├── i18n/                      # Idiomas: textos (en.js, es.js, pt.js), páginas y plantilla HTML
│   ├── application/
│   │   ├── AppController.js       # Visualizador: controles → motor (CPU) → GPU; figura y color
│   │   ├── StoryController.js     # Inicio: el scroll mueve la escena de la historia
│   │   ├── LabController.js       # Laboratorio: estadísticas en vivo, medición y CSV
│   │   ├── ExperimentsController.js # Experimentos: cilindros, cubos y gráficas
│   │   ├── driftWorker.js         # Simulación de deriva en un hilo aparte (Web Worker)
│   │   ├── story/steps.js         # Escena y fórmulas de cada paso de la historia
│   │   └── catalog.js             # Figuras y colores disponibles
│   ├── core/                      # Matemática pura, sin dependencias del DOM
│   │   ├── PgaEngine.js           # Puntos, rotores, trasladores y sándwich con chasles,
│   │   │                          # y texto legible de cada elemento
│   │   ├── MotionLogic.js         # Rectas (createLine), ejes X/Y/Z y computeMotor()
│   │   ├── RigidMotionMath.js     # Matriz 4×4, 3×4 y motor en fórmulas cerradas (sin asignaciones)
│   │   └── experiments/           # skinning.js (torsión) y drift.js (error acumulado)
│   └── infrastructure/
│       ├── render/
│       │   ├── SceneManager.js    # Escena, cámara orbital, luces y bucle de render
│       │   ├── ReferenceAxes.js   # Ejes X/Y/Z (rojo/verde/azul) con etiquetas y rejilla
│       │   ├── KeyboardNavigation.js # Moverse con W/A/S/D/Q/E
│       │   ├── ModelLoader.js     # Carga de modelos .glb (con caché) y color
│       │   ├── PgaMotorEffect.js  # Inyecta el motor PGA en los materiales de Three.js
│       │   ├── MotionGuides.js    # Dibuja la recta de rotación L y la flecha de traslación
│       │   ├── BenchmarkScene.js  # Laboratorio: N figuras con cada uno de los 5 métodos
│       │   ├── ExperimentScenes.js # Experimentos: cilindros torcidos y cubos con deriva
│       │   └── shaders/
│       │       ├── pgaMotor.glsl         # Motor único como uniform (usa chs_applyPoint de chasles/glsl)
│       │       └── benchmarkMotion.glsl  # Motor por figura: desde la CPU o calculado en la GPU
│       └── ui/
│           ├── SiteHeader.js      # Encabezado común: logo, navegación, idioma y tema
│           ├── theme.js           # Tema claro/oscuro (sistema + preferencia guardada)
│           ├── scrollSteps.js     # Paso activo y avance (0 a 1) según el scroll
│           ├── lineChart.js       # Gráfica de líneas SVG accesible (leyenda, tooltip, tabla)
│           ├── markdownView.js    # Markdown → HTML (marked) y diagramas (Mermaid, carga diferida)
│           ├── pages/             # Maquetación de cada página (HomePage, VisualizerPage)
│           └── controls.js        # Panel: recta, ángulo, distancia, animación, lectura de L/R/T/M
├── scripts/
│   ├── models.mjs                 # npm run models: busca Blender y genera las figuras
│   ├── capturas.mjs               # npm run capturas: capturas del README con Chrome sin ventana
│   ├── paginas.mjs                # npm run paginas: escribe los .html de cada página e idioma
│   └── blender/figuras.py         # Script de Blender que crea y exporta las figuras (.glb)
└── tests/
    ├── pga.test.js                # Pruebas: rotación, traslación y fórmula del shader
    ├── rigid-motion.test.js       # Pruebas: matriz y motor del laboratorio hacen el mismo movimiento
    ├── experiments.test.js        # Pruebas: torsión (volumen, rigidez) y deriva
    ├── i18n.test.js               # Pruebas: los tres idiomas tienen los mismos textos y los .html están al día
    └── story.test.js              # Pruebas: la historia no retrocede y sus valores coinciden con el cálculo a mano
```

## Páginas

| Página | Archivo | Contenido |
|---|---|---|
| Inicio | `index.html` | Portada, público del proyecto, **historia contada con scroll**, tecnologías y equipo |
| Visualizador | `visualizer.html` | El visor 3D interactivo con el panel de controles |
| Laboratorio | `laboratorio.html` | Comparación de rendimiento: matrices vs motores PGA con miles de figuras |
| Experimentos | `experimentos.html` | Torsión al doblar y error acumulado: ventajas de PGA que se ven y se miden |
| Documentación | `documentacion.html` | Diagramas de módulos, clases, flujo y secuencia, y este README | README y diagramas dentro del sitio |

Para agregar una página: añadirla a `PAGES` en `src/i18n/languages.js`, escribir su título y su
descripción en `meta` de `src/i18n/en.js`, `es.js` y `pt.js`, crear su entrada en `src/entries/` y
ejecutar `npm run paginas`, que crea su `.html` en cada idioma. El build y la navegación la toman de
esa lista.

## Idiomas

El sitio está en inglés (en la raíz), español (`/es/`) y portugués (`/pt/`), como la web de chasles.
Los nombres de archivo son los mismos en los tres idiomas, así que los enlaces que ya se
compartieron siguen funcionando. El selector del encabezado lleva a la misma página en otro idioma,
y cada página declara sus versiones con `hreflang` y una vista previa para redes (Open Graph).

- Los textos están en `src/i18n/en.js`, `es.js` y `pt.js`, con las mismas claves (lo comprueba
  `tests/i18n.test.js`). Las fórmulas no se traducen: los textos las citan con `{marcadores}`.
- La documentación tiene su propia copia por idioma: `docs/` (inglés), `docs/es/` y `docs/pt/`.
- En portugués se usan los términos habituales de la literatura: motor, rotor, translador, reta,
  álgebra geométrica projetiva.

## Historia con scroll (inicio)

La escena 3D queda fija mientras se recorren 8 pasos, con una idea cada uno: punto, recta, rotor,
traslador, motor, mover una recta, girar alrededor de cualquier recta y tornillo (teorema de Chasles).
El avance del scroll dentro de cada paso es la "barra de reproducción" de su animación; una barra
sobre la escena muestra el avance de toda la historia y la tarjeta muestra los valores en vivo.

- Las animaciones están en `src/application/story/steps.js` y los textos en `src/i18n/` (en
  `story.steps`). Cada paso define `scene(t)` con t entre 0 y 1. La escena nunca retrocede: lo que se ve al final de un paso debe
  coincidir con el inicio del siguiente (lo comprueba `tests/story.test.js`); lo demás solo aparece
  o desaparece.
- El cubo lo mueve la GPU (shader) y el punto P lo mueve la CPU (chasles), con el mismo motor.
- En celular y tablet la tarjeta va debajo de la escena y solo se ve la del paso activo.
- Con "reducir movimiento" activado en el sistema, cada paso muestra directamente su resultado.

## Laboratorio de rendimiento

Anima de 1 000 a 1 000 000 de figuras, cada una girando alrededor de su propio eje, con cinco
métodos que producen **exactamente el mismo movimiento** y usan el mismo material:

| Método | Quién calcula | Datos CPU → GPU por frame |
|---|---|---|
| A. Matriz 4×4 (CPU) | La CPU, una matriz 4×4 por figura | 64 bytes por figura |
| E. Matriz 3×4 (CPU) | La CPU, la matriz sin la fila (0, 0, 0, 1) | 48 bytes por figura |
| B. Motor PGA (CPU) | La CPU, un motor por figura | 32 bytes por figura |
| D. Matriz (GPU) | La GPU, a partir del tiempo | 4 bytes en total |
| C. Motor PGA (GPU) | La GPU, a partir del tiempo | 4 bytes en total |

Se comparan cambiando una sola cosa a la vez: **A, E y B** (representaciones calculadas en la CPU)
y **D contra C** (matriz contra motor, calculados en la GPU). Así se distingue cuánto aporta usar
la GPU y cuánto aporta PGA.

**Modo "Solo transferencia"** (apagar "Recalcular cada frame"): las transformaciones se calculan una
vez y en cada frame solo se reenvían a la GPU, como si llegaran de un motor de física o de la red.
Así se mide únicamente el costo de mover datos, que es donde importa el tamaño de cada
representación. C y D sirven de referencia (lo que cuesta solo dibujar). Conviene usar icosaedros
y muchas figuras para que dibujar pese poco.

**Rondas**: con 3 o 5 rondas, el orden de los métodos cambia en cada una (la ronda r empieza por el
método r) y la tabla muestra promedio ± desviación estándar. Una desviación grande indica una
medición poco confiable.

Sobre el tamaño, con honestidad: el motor ocupa la mitad que una matriz 4×4, pero dos tercios de una
3×4, y lo mismo que un cuaternión dual (que también usa 8 números). Su ventaja de tamaño es real
frente a lo habitual en gráficos (4×4 o 3×4); las demás ventajas de PGA son de expresividad: una
sola fórmula para puntos, rectas y planos, y rotaciones alrededor de cualquier recta.

- Las fórmulas de A y E están escritas a mano y sin crear objetos (`RigidMotionMath.js`); B usa
  `motor.fromRotationTranslation` de chasles, que tampoco crea objetos. Las pruebas comprueban que
  los tres hacen el mismo movimiento.
- "Medir todos los métodos" descarta 1 s de calentamiento y mide 4 s de cada uno por ronda: FPS,
  ms por frame, peor frame (p95), ms de CPU y velocidad de envío a la GPU. Los resultados se
  pueden copiar o descargar en CSV.
- Para medir bien: ventana visible (si la pestaña está en segundo plano el navegador limita los
  FPS), sin mover la cámara, con el mismo tamaño de ventana y, en portátiles, con el cargador
  conectado. Los FPS no pasan de la frecuencia de la pantalla: si todos llegan al tope, hay que
  subir la cantidad de figuras.

## Experimentos: ventajas de PGA

En velocidad pura PGA y las matrices empatan (lo muestra el laboratorio). Estos experimentos
miden ventajas de otro tipo, sobre la **forma** de los objetos:

**1. Torsión al doblar** (`core/experiments/skinning.js`). Un cilindro con dos huesos; cada vértice
mezcla el movimiento de ambos. Mezclar matrices ("linear blend skinning", lo habitual en videojuegos)
no da una rotación: con 180° de torsión el centro colapsa a una línea (radio 0) y se pierde
alrededor del 20 % del volumen. Mezclar motores PGA (equivalente a "dual quaternion skinning") y
normalizar siempre da un movimiento rígido: el grosor se mantiene al 100 % y el volumen cerca del
100 %. Al doblar mucho, la mezcla de motores puede abultar un poco la articulación.

**2. Error acumulado** (`core/experiments/drift.js`). Se componen hasta un millón de rotaciones
pequeñas redondeando en cada paso (float64, float32, y float16/bfloat16 simulados). Resultados:

- La matriz acumula **cizalla** (en bfloat16, más de 40° tras 100 000 pasos: la figura se aplasta);
  el rotor tiene cizalla **cero exacto** con cualquier precisión, porque todo rotor no nulo es una
  rotación por una escala uniforme.
- El rotor **no** es más preciso en todo: su error de escala y de orientación puede ser igual o mayor
  (en float32 su escala deriva más que la de la matriz). La ventaja es que su error es de un solo
  tipo, inofensivo para la forma y fácil de corregir.
- Corregir: normalizar un rotor (1 raíz) es algo más rápido que ortonormalizar una matriz
  (Gram-Schmidt, 2 raíces): entre 1.2 y 1.8 veces en nuestras pruebas, ambos sin crear objetos.

Las gráficas usan una paleta validada para daltonismo y contraste en ambos temas (azul = PGA,
naranja = matrices), con leyenda, etiquetas directas y tabla con los datos.

## Tema claro y oscuro

El botón del encabezado (junto al selector de idioma) cambia el tema en todo el sitio. La primera vez se usa el del sistema
operativo; después se recuerda el elegido (`localStorage`). Los colores están definidos por su
función en `style.css` (`bg-panel`, `text-fg`, `border-edge`, `text-rotor`, `text-recta`,
`text-traslador`...), así que un componente nuevo se adapta solo a los dos temas.
La escena 3D también cambia: rejilla, ejes y guías usan tonos que contrastan con cada fondo.

## Controles del visor

| Acción | Control |
|---|---|
| Girar la cámara | Arrastrar con el ratón |
| Zoom | Rueda del ratón |
| Desplazar la cámara | Clic derecho y arrastrar |
| Moverse por la escena | Clic en el visor y luego W / A / S / D |
| Bajar / subir | Q / E |
| Moverse más rápido | Mantener Shift |
| Volver a la vista inicial | R |

Los ejes siguen la convención habitual: **X rojo, Y verde, Z azul**. La recta de rotación `L`
es la línea ámbar discontinua y la flecha rosa es la traslación.

## Figuras

Todas las figuras salen de **Blender**:

- `cube.glb` lo exportó el equipo a mano.
- Esfera, toro, nudo, icosaedro, cono y **Suzanne** (la mona de Blender) los genera el script
  `scripts/blender/figuras.py`. Usa primitivas, una curva con perfil circular para el nudo y
  subdivisión para Suzanne; centra cada figura, la escala a 2 unidades y la exporta como `.glb`.
  Suzanne es asimétrica, así que se ve claramente hacia dónde quedó orientada tras rotarla.

Para regenerarlas hace falta Blender 4.1 o superior:

```bash
npm run models                                  # busca Blender en el PATH y en las rutas habituales
BLENDER="C:\ruta\a\blender.exe" npm run models  # o indicando la ruta
```

Para añadir o reemplazar una figura de Blender a mano:

1. En Blender: *Archivo → Exportar → glTF 2.0*, formato **glTF Binary (.glb)**.
   Conviene que mida unas 2 unidades (de -1 a 1, como el cubo) y que esté centrada en el origen.
2. Copiar el archivo a `public/models/`.
3. Agregar o editar su entrada en `src/application/catalog.js` y su nombre en `catalog.figures` de
   `src/i18n/en.js`, `es.js` y `pt.js`.

## Cómo funciona

1. **Controles** (`controls.js`): el usuario elige eje, ángulo y distancia.
2. **CPU** (`MotionLogic.js` + chasles): se calcula el motor `M = T·R` una vez por cambio.
   Solo 8 números: rotor `(s, e23, e31, e12)` y parte ideal `(e01, e02, e03, e0123)`.
3. **GPU** (`pgaMotor.glsl`): el vertex shader recibe esos 8 números como dos `vec4` y aplica
   el motor a cada vértice (rota y traslada) y a cada normal (solo rota), con `chs_applyPoint` y
   `chs_applyDirection` de `chasles/glsl`.

Las funciones del shader hacen la misma cuenta que `motor.sandwichVec3` y `motor.sandwichDirection`
de chasles (lo comprueban las pruebas de chasles en GPU), y `npm test` compara `sandwichVec3` con
el producto sándwich `M P M̃`.

## Convenciones PGA

- Base de chasles (estilo bivector.net): `e23, e31, e12` y `e032, e013, e021`. Un motor se guarda como
  `(s, e23, e31, e12 | e01, e02, e03, e0123)`, un punto como `(x, y, z, w)` y una recta como
  `(dirección | momento)`.
- Punto `(x, y, z)` → `x·e032 + y·e013 + z·e021 + e123`.
- Recta por el punto `p` con dirección `d`: se construye por el origen (`d.x·e23 + d.y·e31 + d.z·e12`)
  y se lleva a `p` con un traslador: `L = T L₀ T̃`. Es el mismo sándwich que mueve puntos.
- Rotor alrededor de la recta `L`: `R = exp(-θ/2 · L)` (regla de la mano derecha). Funciona igual
  si `L` no pasa por el origen; con matrices habría que trasladar, rotar y volver a trasladar.
- Traslador según el vector `v`: `T = 1 - (v.x·e01 + v.y·e02 + v.z·e03)/2`.
- Motor: `M = T·R` (primero rota, luego traslada): `motor.mul(out, T, R)` aplica primero `R`.
  Se aplica con el sándwich `M X M̃`.

## Proyecto hermano: chasles

De este visualizador nació **[chasles](https://github.com/FelipeBeltranING/chasles)**, una librería
de PGA para la web publicada en npm (`npm install chasles`), y hoy el visualizador la usa para la
matemática y los shaders. Tiene motores, puntos, rectas y planos
en TypeScript, shaders GLSL y WGSL (f32 y f16) y un adaptador para Three.js, sin dependencias.
El visualizador sirve para *ver* y *aprender* la PGA; chasles, para *usarla* en tus propios
proyectos.

## Autores

Martin Pineda, David Beltrán.
