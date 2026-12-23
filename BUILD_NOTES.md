# Build notes

- Make the best kart racer game (`best-kart-racer-game-20261222-1600`), $100 pool, deadline 2026-12-24 00:00 Beijing.
- Original "Ember Atoll Grand Prix": top-down kart racer, 3 original tracks (Ember Atoll Loop / Cinder Cone
  Circuit / Moonlit Mangrove GP), 8 karts on a starting grid (player + 7 named AI rivals with spline
  following, lane changes, item use), 3 laps with lap counter / best lap / live standings / minimap,
  item boxes (Turbo Pepper, Bubble Shield, Banana Slick, Homing Coconut, Starfruit Surge, position-weighted),
  coins, drift-boost, off-track slowdown, countdown lights, checkered finish + results table, pause/restart,
  synthesized WebAudio sounds. Keyboard (WASD/arrows, SHIFT drift, SPACE item) and mouse (click track/item,
  hold left/right to steer). Screenshots show track, grid, item pickups, lap counter and the finish.
- Single static `game/index.html`, no network, no libraries; kit `main.ts` + `vendor/makefun-game.ts` unchanged
  (kit downloaded to `~/workspace/makefun/kits23/`).
- 4 real screenshots via `?shot=grid|race|item|finish` in headless Chromium (1280×720 JPEG, each < 256 KiB),
  visually checked: grid+countdown, lap 2 boost, final-lap coconut+shield, finish/results.
- Local check: `MAKEFUN_OUTPUT_DIR=/tmp/out-… node main.ts` OK — `game/`, `screenshots/`, `dossier.json` written.
- Status: owner confirmed 2026-12-23, submitting in this session.
- Submission note (2026-12-23): owner confirmed submission; prepared as-is, no code change in this pass.
