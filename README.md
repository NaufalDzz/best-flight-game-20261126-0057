# SOLSTICE WING v2 — best-flight-game-20261126-0057

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/NaufalDzz/best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/NaufalDzz/best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**SOLSTICE WING v2** — an original 3D browser flight sim flying the `SW-9 Shearwater` across the Caldera Straits Archipelago. Built with offline Three.js WebGL across 27 clean modular ES files (`sim/`, `world/`, `aircraft/`, `missions/`, `hud/`, `camera/`, `input/`, `audio/`):

- **Custom GLSL Atmosphere & World:** Rayleigh/Mie golden-hour sky, stratified redrock & alpine terrain, domain-warped FBM shimmering canyon river, volumetric clouds, instanced alpine timberline, red suspension bridge, and Caldera Field Runway 27 (`ALSF-2`, 4-lamp PAPI, ATC tower, hangars, windsock).
- **Flown Lit 3D Cockpit & Sculpted Airframe:** Physically modeled multi-gauge 3D cockpit with recessed metallic bezels, colored airspeed arcs, Synthetic Vision ILS/PAPI MFD, Master Caution annunciator strip, glare-shield wet magnetic compass, slotted `THR/PRP/MIX` triple levers, and dual-handle yoke.
- **6-DOF Flight Physics & Tactical Decisions:** AoA/stall/corner-speed energy discipline, wind-shear gusts, fuel/EGT/4-zone airframe damage (`ENG`, `WNG`, `GER`, `AVN`), 5 distinct sorties (*Canyon Ring Run*, *Stormbreak ILS Approach*, *Alpine Wildfire Drop*, *Coastal Recon Intercept*, *Deadstick Glide Divert*), 3 loadout presets, touchdown tire smoke, glidepath flare debrief chart, and procedural Web Audio.

## Run it

```sh
node serve.ts
# Open http://localhost:8080 in a desktop browser
```

Build the deterministic submission bundle:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
