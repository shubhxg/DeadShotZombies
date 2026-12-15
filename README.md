# DeadShotZombies 🧟

A first-person zombie shooter game that runs right in your browser, inspired by the mobile shooters of the early 2010s. Hold the line through a fog-soaked container yard and into a dark warehouse, where a brute zombie is waiting.

## Screenshots

<img width="1280" height="720" alt="1-title-screen" src="https://github.com/user-attachments/assets/83f85669-840c-4d8b-8a15-c12b721f4d5c" />
<img width="1280" height="720" alt="6-youre-dead" src="https://github.com/user-attachments/assets/a7ab345e-393e-4ec3-b760-4934b1756cef" />
<img width="1280" height="720" alt="4-checkpoint-cleared" src="https://github.com/user-attachments/assets/c1200043-b3b5-4233-a15f-185bd965abf9" />
<img width="1280" height="720" alt="7-v2-zombie-variety" src="https://github.com/user-attachments/assets/39de05c6-8233-4695-829a-a9fe0e5330b6" />

## Features

- Two difficulties: Medium (slower zombies, calmer waves) and Hard (fast and relentless)

- One stage with 3 checkpoints of 3 waves each, ending in a brute zombie in the warehouse
- Every zombie is randomly generated: men and women; thin, average or heavy builds; different faces, eyes, hair, skin tones and outfits (dock workers in hi-vis vests, office shirts and ties, hoodies, dresses, tank tops, torn jeans). Some are missing an arm
- Every zombie moves differently: shamblers, limpers, leg-draggers, hunched stalkers, staggering drunks, fast runners, and crawlers that drag themselves across the floor (some have no legs)
- A brute zombie at the end. Headshots do triple damage and can pop heads off
- A pistol and an assault rifle from the start. The pump shotgun unlocks after checkpoint 1
- Every cleared wave refills ammo for each gun you own (+10 pistol, +20 rifle, +10 shotgun)
- Health, score, and cash you can spend on ammo in the middle of a fight
- Star ratings for each checkpoint, based on accuracy, damage taken and headshots
- A "You're dead!" screen with Retry checkpoint or Restart stage
- Blood effects, bullet holes, screen splatter and a red damage vignette
- Quiet, procedural horror music that adds a heartbeat during fights
- Mouse controls on desktop and touch controls on phones (best played in landscape)

## Run it locally

The game uses ES modules, so browsers won't run it straight from `file://`. Serve the folder with any static server:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open the address it prints (for example http://localhost:8000).

## Controls

| Action        | Desktop                                  | Phone or tablet                    |
| ------------- | ---------------------------------------- | ---------------------------------- |
| Aim           | Move the mouse                           | Drag anywhere on the screen        |
| Shoot         | Left click or Space (hold for the rifle) | Hold the fire button               |
| Reload        | R or right click                         | Reload button                      |
| Switch weapon | 1, 2, 3, Q or the mouse wheel            | Swap button or tap the gun picture |
| Buy ammo      | B or the Buy Ammo button                 | Buy Ammo button                    |
| Pause         | P or Esc                                 | Pause button (top left)            |

You can turn the sound and the music on or off separately from the pause menu.

## Project layout

```
.editorconfig     Indentation and line endings for any editor
.prettierrc       Prettier formatting rules
eslint.config.js  Lint rules (unused and undefined variables)
package.json      Scripts for start, format and lint
index.html        Page markup: HUD, menus and screens
css/style.css     All styling
js/
  main.js         Entry point: resize handling and the main game loop
  three.js        Loads Three.js from the CDN (one line to change the version or source)
  state.js        Shared mutable state used across modules (timers, wave queue, pause)
  utils.js        Small helpers: DOM lookup, random, clamp, lerp, touch detection
  engine.js       Renderer, scene, camera and lights
  textures.js     Procedural canvas textures and shared materials
  world.js        Builds the level: containers, crane, ship, warehouse, props
  effects.js      Blood and bullet-hole decals, particles and tracers
  zombie-looks.js Random zombie bodies, faces, hair, clothes and skin textures
  zombies.js      Zombie types, gaits, animation, AI and damage
  weapons.js      Guns, shooting, reloading, switching, buying ammo, wave refills, player damage
  gun-art.js      Detailed SVG artwork for the HUD gun
  game.js         Checkpoints, waves, rail movement, snapshots, win and death
  hud.js          HUD updates, banners, floating score text, screen blood
  audio.js        Sound effects made with the Web Audio API
  music.js        Procedural background music
  input.js        Mouse, touch and keyboard controls, and menu buttons
```

To tune the game, the main places to look are:

- `CPS` in `js/game.js`: checkpoints, spawn points and waves. Each letter in a wave string is a zombie: `w` walker (random gait), `r` runner, `c` crawler, `B` brute
- `DIFFICULTIES` in `js/game.js`: speed and spawn pacing for Medium and Hard
- `TYPES` and `GAITS` in `js/zombies.js`: zombie health, damage, rewards and the speed of each way of moving
- `buildBody` in `js/zombie-looks.js`: body proportions, clothing and the odds of each look
- `GUNS` in `js/weapons.js`: magazine size, reserve ammo, damage, fire rate, ammo prices and wave refills
- `LEVEL` in `js/music.js`: music volume

## Code style

The code is formatted with [Prettier](https://prettier.io) (2 spaces, single quotes in JS, 100 columns) and checked with [ESLint](https://eslint.org). In VS Code, install the Prettier and EditorConfig extensions and turn on format on save. From the terminal:

```bash
npm install          # once, installs Prettier and ESLint
npm run format       # format every file
npm run lint         # check the JavaScript
```

The CSS is split into numbered sections, with colors, fonts and sizes kept as custom properties in `:root` at the top of `css/style.css`. Element ids describe what they are (for example `#damage-vignette`, `#buy-ammo-button` and `#weapon-panel`), and state classes start with `is-` (`is-visible`, `is-low`, `is-on-target`).

## Deploy

It's a static site, so you can host the folder as it is on GitHub Pages, Netlify, Vercel or Cloudflare Pages. For GitHub Pages, push the repo and turn on Pages for the main branch, using the root folder.

## Versions

- **v2.3:** Medium and Hard difficulty (Medium has slower zombies and calmer waves, and each has its own best score). Crawlers, limpers and leg-draggers are faster, and crawlers now claw up out of the ground 6 to 10 meters in front of you
- **v2.2:** faster zombies: every gait is roughly 60 to 80 percent quicker, runners sprint, and waves spawn faster
- **v2.1:** readable code: formatted CSS with design tokens, descriptive ids and names, JSDoc on exported functions, and Prettier, ESLint and EditorConfig setup
- **v2:** randomly generated, humanlike zombies with varied bodies, outfits and gaits, including women, crawlers and limpers. Ammo refills after every wave, plus detailed gun artwork
- **v1:** the first playable stage, with three checkpoints, three guns, background music and a modular codebase

## Credits

- [Three.js](https://threejs.org) r149, loaded from jsDelivr
- Fonts: Black Ops One and Permanent Marker, from Google Fonts

## License

MIT
