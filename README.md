# Deepwoken

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Remixed using [OMGithub.com](https://omgithub.com).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://omgithub.com/dhskgka00-cloud/Deepwoken)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/dhskgka00-cloud/Deepwoken)

- 🎮 [Open the project](https://omgithub.com/dhskgka00-cloud/Deepwoken).
- ✨ [Remix this project](https://omgithub.com/?remix=dhskgka00-cloud%2FDeepwoken).
- 💻 [Explore the source](https://github.com/dhskgka00-cloud/Deepwoken).
- 🛠️ [Check build runs](https://github.com/dhskgka00-cloud/Deepwoken/actions).
- 🐛 [Report an issue](https://github.com/dhskgka00-cloud/Deepwoken/issues).
- 👤 [Explore the creator's projects](https://omgithub.com/dhskgka00-cloud).
- 🌍 [Create with OMGithub](https://omgithub.com).
- 🧬 [Explore the remix source](https://github.com/dhskgka00-cloud/Deepwoken).
<!-- omgithub:readme:end -->

## Deepwoken: The Ninefold Abyss

A complete browser-based, pixel-art turn-based RPG. Descend through nine layers of the Abyss, break a Guardian and a God on each floor, and decide whether to loop again or end the cycle at the mirror.

- **Surface & Abyss:** survive the ashen Surface, then descend through nine hand-built layers, each with its own palette, lore, Guardian, and God.
- **Tactical combat:** initiative by SPD, MP/SP resources, elemental weaknesses, guarding, draughts, statuses (burn, poison, bleed, chill, stun, mark), charged attacks, phase shifts, and enrage mechanics.
- **Progression:** leveling, 17 skills, 12 stacking boons, gold, a Surface trader, rest shrines, and persistent local saves.
- **The loop:** death in the Abyss sends you to the mirror. Accept regression to restart stronger in memory if not in body.
- **Endings:** reach Salvation on Layer 9, face Another Version of Myself, and unlock the complete ending.
- **Presentation:** deterministic pixel canvas scenes, bundled local pixel fonts, procedural Web Audio score and SFX, responsive desktop and mobile layouts, keyboard controls, and a codex.

### Play locally

```bash
PORT=3002 ./start.sh
# open http://localhost:3002
```

No build step and no package install are required.

### Controls

| Input | Action |
| --- | --- |
| `A` | Attack |
| `S` | Open the skill panel |
| `1`–`9` | Cast the corresponding unlocked skill |
| `G` | Guard |
| `Q` | Drink a draught |
| `F` | Flee (Surface only) |
| `Esc` | Close panels / go back |
| Mouse / touch | Every action is also a button |

### Captures

```bash
CAPTURE_URL=http://127.0.0.1:3002 CAPTURE_DIR=./screenshots ./capture.sh
```

