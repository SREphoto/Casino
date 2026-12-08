# Pit Lane Gas & Pop-Up Casino 3D

A walkable 3D Gas Station & Game Room Casino built with React Three Fiber, Three.js, and `three-mesh-bvh`, merging the walkable 3D world concept of DingDings2 with **all 9 whole F1 Pop-Up Casino games** running 100% intact.

**Live GitHub Pages Site:** https://srephoto.github.io/Casino/

> **Play Credits Only:** All games, Cashier & Vault transfers, Piggy Bank, Daily Streak, and Hourly Chest use virtual play credits with zero real-money wagering, deposits, or cashouts.

## Features

- **Tier 1 — Roadside Gas Station (`gas_station.glb`)**: Walkable exterior fuel canopy & forecourt, auto-opening glass entrance door, restored neon & fluorescent lighting, Cashier & Your Vault counter, a glowing Back-Room VIP Parlor Portal, and all **9 intact F1 Pop-Up Casino games** inside.
- **Tier 2 — Game Room Parlor (27 Stations)**: 24 instanced F1 video slot cabinets with real live artwork screens, a central 3D Table Games Pit (Blackjack Legends, Grid Dice, Ritual Dice), VIP High-Limit Salon, Vault & Cashier Cage, and a return door back to the Gas Station.
- **All 9 Intact F1 Pop-Up Casino Games (`public/games/`)**:
  1. Pit Lane Slots
  2. Care-a-Lot Slots
  3. Ghostbusters Slots
  4. Christmas Extravaganza
  5. Sleep Token Slots
  6. Mushroom Hollow (Smurfs)
  7. Blackjack Legends
  8. Grid Dice (3D)
  9. Ritual Dice (3D)
- **Unified Bank & Vault**: Live `localStorage` sync across the 3D HUD, Cashier/Vault dialog, and all 9 games (Pocket Credits, Vault, Piggy Bank, 7-Day Streak, Hourly Chest, Iron→Crown VIP Levels, and Grand Jackpot).

## Development & Tests

```bash
npm install
npm run dev        # Start local dev server on port 5175
npm run build      # TypeScript type-check + Vite production build
npm run test:games # Run all 33 seeded F1 Pop-Up Casino math tests
```
