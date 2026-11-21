# Interactive 3D Figure Rotation and Translation with Proyective Geometric Algebra

Visualizador web que rota y traslada un modelo 3D usando **Álgebra Geométrica Proyectiva (PGA)**,
Cl(3,0,1). Las transformaciones se calculan como motores (rotor × traslador) con
[ganja.js](https://github.com/enkimute/ganja.js) y se renderizan con [Three.js](https://threejs.org/).

Proyecto de la Facultad de Ingeniería de la Universidad de los Llanos (Unillanos).

## Requisitos

- Node.js 20.19+ o 22.12+ (lo exige Vite 8)

## Uso

```bash
npm install     # instalar dependencias
npm run dev     # servidor de desarrollo con recarga en caliente
npm test        # pruebas del núcleo PGA (node:test)
npm run build   # build de producción en dist/
npm run preview # servir el build localmente
```

## Estructura

```
├── index.html                     # Punto de entrada de Vite
├── style.css                      # Tailwind v4 + estilos propios (tarjetas)
├── vite.config.js                 # Plugins: Tailwind y GLSL
├── public/                        # Archivos estáticos servidos tal cual
│   ├── models/cube.glb
│   └── textures/texture.jpg
├── src/
│   ├── main.js                    # Arranque: pinta la UI e inicia la app
│   ├── application/
│   │   └── AppController.js       # Orquesta escena, modelo y (luego) controles
│   ├── core/                      # Matemática pura, sin dependencias del DOM
│   │   ├── PgaEngine.js           # Álgebra, puntos, rotores, trasladores, sándwich
│   │   └── MotionLogic.js         # Ejes X/Y/Z y computeMotor()
│   └── infrastructure/
│       ├── render/                # Three.js: escena, cargador de modelos, shaders
│       └── ui/                    # DOM: maquetación y controles
└── tests/
    └── pga.test.js                # Pruebas de rotación/traslación
```

## Convenciones PGA

- Punto `(x, y, z)` → `e123 - x·e023 + y·e013 - z·e012`.
- Rotor alrededor de la recta `L`: `R = exp(-θ/2 · L)` (regla de la mano derecha).
- Traslador en la dirección ideal `D`: `T = 1 - d/2 · D`.
- Motor: `M = T·R` (primero rota, luego traslada). Se aplica con el sándwich `M X M̃`.

En ganja.js los operadores `*`, `>>>`, etc. solo funcionan dentro de `PGA.inline(...)`.
El proyecto usa la API estática (`PGA.Mul`, `PGA.sw`, `PGA.exp`), que funciona en JS normal
y no se rompe al minificar.

## Autores

Martin Pineda, David Beltrán, Juanma.
