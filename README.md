# Ktarian Game

A browser game inspired by the Ktarian game in *Star Trek: The Next Generation*. Guide red discs into shifting violet cones above a floating playfield, starting on Risa and continuing among the stars and aboard a turbolift.

![Level-three gameplay with three violet cones and red discs above the playfield](docs/images/gameplay.png)

## Run locally

Double-click [`index.html`](index.html) in a browser with WebGL enabled. You can copy that file by itself. All three settings, the headset, ten cone profiles, game code, Three.js, fonts and icons are embedded. Play works offline without a server, build step or package installation.

## How to play

1. Choose **Play game** for the Risa opening. Watch the headset come on or jump to the west bed with **Skip intro**, **Space** or **Enter**. **Esc** during the opening returns to the title. **Timed mode**, restarts, **Play again** and reduced-motion play go straight to the west bed.
2. Hold the left mouse button or touch the field to build focus. Move the pointer to aim; the reticle travels outward and back as focus cycles.
3. Release when the reticle reaches a cone. A pale green reticle indicates a shot that will connect; amber indicates a cone already receiving another disc.

You can also hold **Space** to charge while aiming with the pointer, then release it to launch. Press **Esc** to close an open panel or bring up the exit confirmation.

| Mode | Rules |
| --- | --- |
| Classic | Three tries per level. A miss consumes a try; completing a level restores them. |
| Timed | Start with 90 seconds. Hits add three seconds; misses subtract five. |

Each level requires as many successful shots as its level number, with up to three cones and discs active at once. Hits award points, and clearing a level adds a bonus.

Levels 1–25 take place over the [west bed on Risa](docs/images/risa-level-one.png). Clearing level 25 starts a [1.8-second fade to the starfield](docs/images/risa-starfield.png) while the board stays in place. Reduced motion shortens the fade to 0.3 seconds. Level 47 takes place inside the turbolift. Level 48 returns to the stars.

The controls at the edge of the screen open settings, toggle sound, restart, or exit. Settings include board angle, zoom, and the optical exit effect. Settings and confirmation dialogs pause gameplay. Records for each mode are saved locally in the browser.

## Cone lab

![Cone lab at the blue end of a shape transition](docs/images/cone-motion.png)

In play, the cones shift together from [light violet](docs/images/cones-violet.png) to [blue](docs/images/cones-blue.png) over three minutes, then take three minutes to return. Each cone bends and changes shape on its own. Only the cone that catches a disc flashes.

Double-click [`cone-lab.html`](cone-lab.html) beside `index.html`, or append `?preview=cones` to the game URL. The lab loops a complete animation, starting paused if reduced motion is enabled. Choose **Morph to** to transition between profiles. Try the default pair at **1.9 s** and **4.8 s**. Drag **Blend** or **Shade** to hold a shape or color independently. Use **Off** in **Morph to** to see the starting profile alone. The white patches change direction along the walls. Go to **9.41 s** for the denser inward sweep on a hit, then step through **Retreat**. Choose **Compare image** to put a local reference still beside the cone.

Choose **Close** and scrub to **9.59 s**. Use **Swallow** to compare the [flared](docs/images/cone-flared.png) and [cupped](docs/images/cone-cupped.png) versions of a successful shot.

Adjust **Stem flex**, **Wall waves** and **White flow** independently for each profile. **Save JSON** downloads the set and **Open JSON** brings it back. See [Cone lab and profiles](CONE_TYPES.md) for the controls, parameter ranges and how to include an edit in the game.

## Risa scene lab

Double-click [`risa-lab.html`](risa-lab.html) and choose **Intro** to watch the opening. The offline lab includes a playable copy of the game so you can try the first 25 levels with your own room layout. Layout changes stay in memory until you save a JSON file and have no effect on the standalone game.

![The north terrace, chairs, table and camera views in the Risa scene lab](docs/images/risa-room.png)

[East bed](docs/images/risa-east-bed.png) · [East window](docs/images/risa-east-window.png) · [East dividers](docs/images/risa-dividers.png) · [Southeast portal](docs/images/risa-portal.png) · [Floor pattern](docs/images/risa-floor.png) · [Ceiling fan](docs/images/risa-fan.png) · [Terrace steps](docs/images/risa-terrace.png) · [West alcove](docs/images/risa-west-alcove.png) · [South veil](docs/images/risa-south-veil.png)

- **Room** opens looking north toward the terrace. Select **Play veil opening** for the entrance reveal. The separate veil across the south terrace stays closed. Use the thumbnails to jump between views. Try **East window** for the pillow arrangement and **West alcove** for the tall chairs and tapestries. Drag to look, scroll to move, or walk with WASD and use Q / E to change height. The arrow buttons work on touch screens. Press F to expand and Esc to restore the panels.
- **Interior light** and **Twilight** both start at 60%. Twilight adjusts the panorama and light coming through the openings. The **Ceiling fan** starts at 90 rpm. Saved layouts retain their own slider values.
- **Objects** lets you move, rotate and scale furnishings and architectural groups. Click a furnishing in the scene or choose it in the list. The position sliders use offsets in metres. The image button opens a local still for comparison in any mode.
- **Headset** lets you orbit the model. Choose **Side** to check the band position or **Detail** to inspect the curved support, triangular light panel and arm socket. The beam switch is for inspection. Tip positions, beam strength and sequence length carry over to the intro.
- **Intro** fades in behind the closed veil, holds for two seconds, then opens it. The camera turns toward the southeast corner, backs toward the center while looking east, pans through north to west and settles over the west bed. If reduced motion is enabled, press **Play** to begin.
- **Opening** has six chapter buttons. Jump to a view during playback or pause and drag the timeline to inspect the camera path. The **Headset** chapter starts at 31 seconds. The beams peak near 35 seconds with the default six-second fit and 40% strength. Set the strength to zero to disable the beams. To change where the camera lands, choose **Set final headset view** in Room. **Restore west bed view** in Intro returns to the default.
- Let playback finish or choose **Skip to game** to play Classic level 1 over the final view. Scrubbing to the end holds the last frame for inspection. **Return to opening** closes the running game, and **Replay** restarts the sequence.
- **Save layout** downloads the current room, object offsets, both camera poses and headset settings. **Open** loads a saved layout. The comparison image is local to the current session.

![The headset model with its emitters active](docs/images/risa-headset.png)

[Opening the veil](docs/images/risa-opening.png) · [Side housing close-up](docs/images/risa-headset-detail.png) · [First-person beam effect](docs/images/risa-intro-red.png) · [Play from the west bed](docs/images/risa-west-game.png)

Choose [**Pillar frames**](docs/images/risa-pillar-frames.png) to look east from the west bed. The four posts run from floor to ceiling. Each pair frames a squared opening with an 18-inch header and a 12-inch step at either end. Moving a pillar in **Objects** adjusts the two frames it supports.

The **East bed** camera looks past the fan toward the ceiling recess. The [wall above the window](docs/images/risa-window-wall.png) goes straight up to the ceiling. Twelve floor diamonds span the gap between the rug and the bedspread in the default layout. The east and west walls are 24 inches thick.

Select **East dividers** to look across the window toward the southeast portal. All four dividers are 12 inches thick, with bases projecting 12 inches from the wall. The first step toward the room lines up with the upper window step. Each square opening measures 12 inches on a side and begins 12 inches from the wall. Its top lines up with the window head. Three rectangular mounting plates anchor the ornament near the outside edge of the window.

In **South veil**, the bare rod mounts above the [stepped pillar lights](docs/images/risa-pillar-light.png) on the north faces of both pillars. It follows the pillars when you move them in **Objects**. The **Veil opening** slider controls the separate entrance reveal under the crossbeam, which starts fully open in **Room**.

The **Terrace steps**, **Pillar plant** and **Southeast niche** cameras show the details at the edges of the room. Choose **Southeast portal** to inspect the knots and [pointed grain in the door panels](docs/images/risa-door-grain.png). The [matching seats](docs/images/risa-seats.png) beside the two wood doors are named **Northeast sculptural seat** and **Southeast sculptural seat** in **Objects**. Each seat and the **East window ornament** can be moved independently.

North points along −Z and east along +X. The dimensions, furnishings, dusk landscape and concealed areas are visual estimates based on the supplied images. The camera can move through furniture for close inspection. All geometry and textile patterns are generated locally.

## Turbolift

![View from inside the turbolift toward the recessed doors and deck controls](docs/images/turbolift.png)

Double-click [`turbolift.html`](turbolift.html) or append `?preview=lift` to the game URL. Drag the time slider in either direction or jump to **Deck 11**, **Cabin** or **Deck 36**. Choose **Cabin** and then **Play** to walk into the [deck 36 hallway](docs/images/turbolift-hallway.png), turn back toward the open cabin and [watch the doors close](docs/images/turbolift-exit.png).

To try the playable version, type **47** on the game home screen. Type **47** again during the level to leave the lift. The level resumes in the starfield with shots and pending spawns intact. Games started with the shortcut do not count toward high scores.

The door signs and route follow [the episode's deck 11 and 36 shots](https://www.ex-astris-scientia.org/observations/thegame.htm). The [TNG cabin view](https://memory-alpha.wiki/mediawiki/images/c/c1/Turbolift_innen.jpg) and [view from above](https://i.sstatic.net/gKNTJ.jpg) informed the curved walls, angled lights, grille and controls. The dimensions in `liftSize` are visual estimates in scene units. No production measurements were available to confirm the exact scale. The model, textures and lighting are generated locally.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Standalone game, scene, cone geometry, shared animation and lab interface |
| `cone-lab.html` | Shortcut to the lab inside the game |
| `cone-lab.mjs` | Repeatable preview sequence, timeline, camera and file controls |
| `cone-motion.mjs` | Moving centerline, bend and disc entry curves |
| `cone-morph.mjs` | Morph timing, profile blending and the moving aperture used for aiming |
| `cone-surface.mjs` | Wall deformation and moving white highlights on both surfaces |
| `turbolift.html` | Shortcut to the turbolift walkthrough |
| `turbolift.mjs` | Cabin, corridor, door animation and procedural materials |
| `cone-types.json` | Editable source for the ten built-in profiles |
| `cone-types.schema.json` | Configuration schema for editors |
| `cone-config.mjs` | Profile validation and normalization |
| `game-support.mjs` | Pausable clock, resource cleanup and seeded randomness |
| `risa-lab.html` | Generated standalone scene workspace |
| `risa/lab.html`, `risa/lab.mjs` | Editable Risa interface and interaction code |
| `risa/settings.mjs` | Camera presets, layout validation and headset timing |
| `risa/opening.mjs` | Camera path, chapter times, opening fade and veil motion |
| `risa/views.mjs` | Shared camera framing and headset placement |
| `risa/playback.mjs` | In-game opening, cached west-bed backdrop and playfield fade |
| `risa/room.mjs`, `risa/materials.mjs` | Architecture, furnishings, lighting and surfaces |
| `risa/terrace.mjs` | Terraces, parasol, outdoor seating, palms and twilight panorama |
| `risa/headset.mjs` | Reusable headset model, emitters and beam effects |
| `scripts/embed-risa.mjs` | Packages Risa with the local game, Three.js bundle and fonts |
| `scripts/embed.mjs` | Updates marked sections of the playable HTML |
| `assets/` | Local font source |
| `tests/` | Configuration, motion, packaging and lifecycle checks |

## Development

Edit the game and lab interface directly in `index.html` outside the generated sections. After changing `cone-types.json` or a runtime module, update the embedded copy and run the tests with Node.js.

```sh
node scripts/embed.mjs
node scripts/embed-risa.mjs
node --test tests/*.test.mjs
```

For changes confined to `risa/lab.html` or `risa/lab.mjs`, run just `node scripts/embed-risa.mjs`. For shared Risa models, motion and camera changes, run both scripts in the order shown above. The second script reads `index.html` to refresh the playable copy in the lab.

For optional browser checks, pass the directory containing a Playwright installation to [`scripts/check-game.mjs`](scripts/check-game.mjs). It opens a temporary copy offline in Chromium with its own storage. The checks cover saved settings and records, competing input, the lift shortcut and simultaneous misses. Add `--playthrough` to aim automatically through level 47 and verify the score and background after each level.

```sh
checks_dir=$(mktemp -d)
npm install --prefix "$checks_dir" playwright
"$checks_dir/node_modules/.bin/playwright" install chromium
node scripts/check-game.mjs "$checks_dir" --playthrough
```

The normal update only needs Node.js. To refresh the embedded icons, fonts and Three.js bundle as well, install the pinned packages in a separate directory and pass its path to the script. The HTML includes the Three.js and web font licenses.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" three@0.160.0 esbuild@0.25.12 @fontsource/michroma@5.3.1 @fontsource/rajdhani@5.3.1
node scripts/embed.mjs "$tools_dir"
```
