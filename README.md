# GHbuilder

Official GHbuilder web application rewritten in React, TypeScript, Vite, and Tailwind CSS.

## Features

- **Smart Splash Cooldown**: Displays the branded splash screen (3s online, 2s offline) with a 2.5-hour cooldown persisted in `localStorage`.
- **Web Portal (`https://ghbuilder.web.app`)**: Full-bleed portal view with an offline and connection-interrupted fallback card.
- **Offline Arcade**: Monochrome Play Store-inspired arcade hub featuring persistent high scores and mute toggle:
  - **Dino Dash**: Endless runner with day/night phases, cacti, flying birds, jump/duck controls, and keyboard support.
  - **Sky Balloon**: Smooth horizontal glide, collectible stars, shields, storm clouds, and rotating mines.
  - **Classic Snake**: Interpolated grid snake with pulsing orbs, cobalt bonus targets, ergonomic D-pad, swipe, and keyboard controls.
  - **2048 Merge**: 4x4 monochrome tile board with Cobalt 2048 target, single-step Undo, swipe, and keyboard controls.
- **Non-Intrusive Connectivity Alerts**: Plays restoration audio and displays a floating `Connection Restored` banner (plus optional browser notification) when internet returns mid-game without interrupting play.

## Scripts

- `npm run dev` — Start development server on port 3000
- `npm run build` — Type-check and build production bundle
- `npm run lint` — Run ESLint checks
