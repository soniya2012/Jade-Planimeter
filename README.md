# Jade Planimeter

A 2D ancient Chinese imperial garden puzzle game built with **HTML5 Canvas**, **HTML5**, **CSS3**, and **Vanilla JavaScript (ES Modules)** — zero external libraries required.

## Concept & Math
You operate a two-node **jade-tablet planimeter** across carved stone coordinate grids to trace closed, non-intersecting polygons and enclose the exact target territory. Enclosed areas are computed dynamically using the **Shoelace Formula**:

$$A = \frac{1}{2} \left| \sum_{i=0}^{n-1} (x_i y_{i+1} - x_{i+1} y_i) \right|$$

## 5-Level Progression
1. **Level 1 — Jade Lotus Terrace** (`8 × 6` grid · Target `12` · Par `35s`) — Introduction to two-node tracing.
2. **Level 2 — Moonlit Pavilion** (`9 × 7` grid · Target `15` · Par `45s`) — Introduces moving cracking stone counterweights and a rotating spotlight cone.
3. **Level 3 — Bamboo Courtyard** (`10 × 7` grid · Target `18` · Par `50s`) — Faster stone patrols and tighter beam sweep.
4. **Level 4 — Crimson Lantern Bridge** (`10 × 8` grid · Target `22` · Par `60s`) — Four patrolling counterweights across upper and lower lanes.
5. **Level 5 — Imperial Dragon Sanctum** (`11 × 8` grid · Target `27` · Par `70s`) — Grand finale testing precision geometry under 5 patrols and fast spotlight sweeps.

## Features
- **Score, Timer, Accuracy & 1–3 Star Ratings** per level
- **LocalStorage Persistence** saving completed levels, best scores, stars, best times, and audio mute preference
- **Synthesized Web Audio Sound Effects** (pentatonic jade chimes, stone impacts, victory fanfare) with Mute/Unmute toggles
- **Complete Screen Flow**: Main Menu, 5-Level Select, Instructions, Gameplay HUD, Pause, Level Victory, Final Campaign Victory, and Game Over
- **Responsive Layout** for desktop, laptop, and smaller screens

## Controls
- **Mouse Click**: Select & trace stone intersection (click golden start node to close loop)
- **Arrow Keys / WASD**: Move stylus cursor
- **Space**: Place stone node at cursor
- **Enter**: Seal / close polygon loop
- **Backspace**: Undo last node
- **R**: Restart current level
- **Escape**: Pause / Resume

## How to Run Locally (Windows)
From the project root (`d:\jade-planimeter`), run:

```powershell
python -m http.server 8000
```

Then open **`http://localhost:8000`** in Google Chrome or Microsoft Edge.
