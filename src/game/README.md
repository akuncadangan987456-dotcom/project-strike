# PROJECT STRIKE

## Playable milestone: local training

Open the app and choose Play Training. No accounts, credentials, services, or network session are required. The industrial facility, target dummies, and training carbine are original procedural designs.

- Desktop: WASD, pointer-locked mouse look, hold left click to fire, R reload, Space jump, C/Ctrl crouch, Escape/P pause. If pointer lock is denied by the browser, hold left click and drag to look.
- Touch: left joystick, right-side drag look, Fire/Reload/Jump buttons, and top-right Pause. Landscape is recommended.
- AR–01: 24-round magazine, 144 reserve rounds, 1.7-second reload, 40 body damage or 100 head damage. Dummies have 100 health and respawn after 2.5 seconds. Crates and walls occlude shots.
- Quality, sensitivity, volume and optional touch controls apply to the current session. Reloading the page resets settings and scores.
- Five combat bots patrol around their spawn lanes, track the player, and fire when within range. Bot hits deal 7 damage; health regenerates after 3 seconds without taking damage. Eliminated bots respawn after 3 seconds.

## Architecture

`Game.tsx` owns menu/HUD state; `engine.ts` owns one animation loop. `input.ts` merges device input and queues short fire presses. `player.ts` handles camera-relative movement, jump and axis-separated collision. `weapon.ts`, `targets.ts`, and `scene.ts` draw the game. Plain TypeScript rules under `sim/` implement the `TrainingSession` contract and are covered by tests.

## Tactical mode foundation

`sim/match.ts` contains the first local rules foundation for an original 5v5 tactical mode: buy phase, 100-second rounds, attacker spike plant, 45-second planted objective, team elimination, halftime side swap, credits, and a 13-round match win condition. It is currently a rules module and is not yet connected to the 3D match HUD, weapon purchasing UI, agent abilities, or online multiplayer.

## Future milestone: multiplayer (not implemented)

The current `LocalTraining` is entirely client-side and is not an authoritative server. Do not connect clients by sharing local state or label this prototype online 5v5.

A future implementation must add:
1. An authoritative fixed-tick server that validates sequenced player commands, movement, shot timing, ammo, collision and damage.
2. A transport layer and replicated snapshots, with interpolation, prediction/reconciliation and server-side lag compensation.
3. Matchmaking, lobbies, reconnect handling and match lifecycle.
4. Team rules, original combat maps, server-tested scoring and anti-abuse controls.

Keep the local range usable without those systems. No networking, matchmaking or competitive match mode is included in this milestone.

## Verification

Run `bun run test --maxWorkers=2` for local rules. Browser checks must verify actual input, target hits and reload, not just a compiling canvas. Real Android GPU frame rate, multitouch comfort and sound need checking on physical devices.