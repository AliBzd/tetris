# Tetris

A modern, responsive Tetris game built with vanilla HTML, CSS, and JavaScript.

## Features

- **7-bag randomizer** and **SRS wall kicks** (I and JLSTZ kick tables)
- **Ghost piece** preview, **Hold** queue (`C` / `Shift`), and **3-piece Next** queue
- **Lock delay** (500ms with move/rotate resets) and **DAS/ARR** horizontal repeat
- **Line-clear flash**, particle effects, **combos**, and **back-to-back Tetris** bonuses
- **Web Audio API** synthesized sound effects with mute toggle (`M`)
- **Persistent high score** via `localStorage`
- **Mobile touch controls** on narrow/touch viewports

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `←` `→` or `A` `D` |
| Soft drop | `↓` or `S` |
| Hard drop | `Space` |
| Rotate CW | `↑` or `X` |
| Rotate CCW | `Z` |
| Hold piece | `C` or `Shift` |
| Pause | `P` or `Esc` |
| Restart | `R` |
| Mute / Unmute | `M` |

## Run Locally

Open `index.html` in any modern browser, or serve the folder locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.
