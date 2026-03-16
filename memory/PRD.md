# Shadow Dash: Lost City - PRD

## Original Problem Statement
Build a premium-quality endless runner game using HTML Canvas API, CSS, and Vanilla JavaScript with React frontend wrapping. Features include 3-lane running, jumping, sliding, energy shards, dynamic weather, enemy AI, power-ups, upgrade system, parallax scrolling, particle effects, and cinematic UI.

## Architecture
- **Frontend**: React app wrapping a pure Canvas game engine (GameEngine.js)
- **Backend**: FastAPI with MongoDB for leaderboard API
- **Storage**: localStorage for upgrades, high scores, and currency

## User Personas
- Casual gamers looking for quick browser-based entertainment
- Retro/indie game enthusiasts

## Core Requirements
- Endless runner with 3-lane system, jump, slide mechanics
- Perspective 3D road rendering via Canvas API
- Dynamic weather (fog, rain, sandstorm, lightning)
- Smart enemy AI chaser
- Power-ups: Dash, Magnet, Shield, Slow-Motion
- Skill upgrade system with persistent localStorage
- Web Audio API synthesized sounds
- Glassmorphism UI with neon cyber-temple theme
- Score/distance tracking, high score persistence
- Pause/resume, game over flows

## What's Been Implemented (March 2, 2026)
- [x] Complete Canvas game engine (GameEngine.js) with 60fps rendering
- [x] 3-lane perspective road with parallax scrolling background
- [x] Player character with jump, slide, lane switching animations
- [x] 4 obstacle types (barrier, low_wall, pillar, debris) with procedural spawning
- [x] Energy shard collection system
- [x] 4 power-up types (dash/magnet/shield/slow-mo)
- [x] Dynamic weather system (fog/rain/sandstorm/lightning)
- [x] Smart enemy AI that chases player
- [x] Particle effects (dust, sparks, collection bursts)
- [x] Screen shake on collision, speed lines, vignette
- [x] Web Audio API sounds (jump, slide, collect, hit, power-up, game over, BG music)
- [x] 5 skill upgrades with localStorage persistence
- [x] Glassmorphism main menu, HUD, pause, game over, upgrade shop
- [x] Backend leaderboard API (POST /api/scores, GET /api/scores/leaderboard)
- [x] Touch controls for mobile (basic swipe support)
- [x] Mute toggle

## Prioritized Backlog
### P0 (Done)
- Core gameplay loop, all UI screens, persistence

### P1 (Next)
- Online leaderboard integration in UI (already have API)
- More obstacle patterns and difficulty curves
- Breaking bridges / moving walls dynamic obstacles
- Mobile-optimized UI scaling

### P2 (Future)
- Player character skins/cosmetics
- Achievement system
- Social sharing of scores
- More weather effects (snow, acid rain)
- Tutorial/onboarding flow
