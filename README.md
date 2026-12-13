# Lunar Lander 3D

A browser-based 3D lunar lander. Fly an Apollo-style LM through vacuum, kill your speed, and set down on a lighted pad — or scatter yourself across the regolith.

**Play it live:** [https://aditano.github.io/lunar-lander-3d/](https://aditano.github.io/lunar-lander-3d/)

![Lunar Lander 3D in chase camera with HUD](screenshot.png)

## How to play

Throttle the descent engine, use RCS for attitude, and touch down softly:

- Vertical speed under **2 m/s**
- Horizontal speed under **1 m/s**
- Tilt within **10°** of upright
- Ground slope under **12°**
- Bonus points for a **marked pad**

Five levels get stingier with fuel, rougher with terrain, and meaner with opening drift. Best scores persist in `localStorage`.

## Controls

| Input | Action |
| --- | --- |
| `W` / `S` or `Shift` / `Ctrl` | Throttle up / down |
| `Space` | Full thrust |
| Arrow keys, `A`/`D`, or `IJKL` | Pitch and roll |
| `Q` / `E` | Yaw (RCS) |
| `C` | Cycle camera (chase / cockpit / orbit) |
| `R` | Restart level |
| `P` | Pause |
| `M` | Mute |
| Gamepad | Left stick attitude, triggers throttle, bumpers yaw |
| Touch | Left stick + right throttle slider |

In orbit camera, drag to look and scroll to zoom.

## Stack

Vite + TypeScript + Three.js, fully client-side. Physics uses a fixed 60 Hz step, lunar gravity **1.62 m/s²**, and no atmospheric drag. Audio is generated with the Web Audio API (no licensed assets).

```bash
npm install
npm test
npm run dev
```

Production build (`vite.config.ts` sets `base: '/lunar-lander-3d/'`):

```bash
npm run build
npm run preview
```

## GitHub Pages

CI on `main` runs tests, builds, and deploys `dist/` with GitHub Actions (`actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`).

If the live link 404s, enable Pages once: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
