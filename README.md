# Ktarian Game

A browser game inspired by the Ktarian game in *Star Trek: The Next Generation*. Guide red discs into shifting violet cones above a floating playfield, from the west bed on Risa to the captain’s chair on the bridge.

![Level-three gameplay with three violet cones and red discs above the playfield](docs/images/gameplay.png)

## Run locally

Double-click [`index.html`](index.html) in a browser with WebGL enabled. You can copy that file by itself. All six locations, the headset, ten cone profiles, game code, Three.js, fonts and icons are embedded. Play works offline without a server, build step or package installation.

## How to play

1. Choose **Play game** or **Timed mode** for the Risa opening. Watch the headset come on or jump to the west bed with **Skip intro**, **Space** or **Enter**. **Esc** during the opening returns to the title. Restarts, **Play again** and reduced-motion play go straight to the west bed.
2. Hold the left mouse button or touch the field to build focus. Move the pointer to aim; the reticle travels outward and back as focus cycles.
3. Release when the reticle reaches a cone. A pale green reticle indicates a shot that will connect; amber indicates a cone already receiving another disc.

You can also hold **Space** to charge while aiming with the pointer, then release it to launch. Press **Esc** to close an open panel or bring up the exit confirmation.

| Mode | Rules |
| --- | --- |
| Classic | Three tries per level. A miss consumes a try; completing a level restores them. |
| Timed | Start with 90 seconds. Hits add three seconds; misses subtract five. |

Each level requires as many successful shots as its level number, with up to three cones and discs active at once. Hits award points, and clearing a level adds a bonus.

## Level walkthroughs

![Walkthrough viewer paused at the Ten Forward chess table with the playfield hidden](docs/images/level-walkthroughs.jpg)

Open [walkthroughs.html](walkthroughs.html) beside the game or use `index.html?preview=scenes`. The viewer cycles through all six visits without affecting your records. Pick a level range or press **1–6** to jump to a visit. Use **Space** to pause, **← / →** to change visits, **Shift + ← / →** to step 0.1 seconds, **R** to replay and **H** to hide the controls. Use the named shots, slider and speed menu to inspect a movement. Turn off **Board** for an unobstructed view, or **Auto-next** to stop after the current scene.

To **play from a scene**, type its two-digit code on the main menu. Press the second digit within 1.8 seconds of the first. The scene starts immediately in Classic mode with its usual entrance. Practice scores stay off the leaderboard.

| Code | Levels | Location | Playing view |
| --- | --- | --- | --- |
| `01` | 1–12 | Risa | [West bed](docs/images/risa-level-one.png) after the opening |
| `13` | 13–24 | Crusher’s quarters | Starfield through the living room window after touring both wings |
| `25` | 25–36 | Ready room | Seated facing the bridge door after a full left turn |
| `37` | 37–46 | Ten Forward | Play during the walk, then face the far entrance from the chess table |
| `47` | 47 | Turbolift | Inside the cabin between the two walks |
| `48` | 48+ | Main bridge | Walk to the chair. The view tilts toward the ceiling for two seconds after the eyes reopen, then play begins |

A blink separates wearers. **Skip intro** goes to the final playing view. Timed mode pauses during the tours before play, the lift walks and the bridge entrance, including the two seconds after the eyes reopen. See the [shot timings and controls](docs/scene-plan.md) for the routes and direct preview links.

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

## Crusher’s quarters

Double-click [`crusher-lab.html`](crusher-lab.html) to explore the quarters offline. The lab opens by the angled main entrance facing the living-room windows. On the left, the one-window sitting room leads to Bedroom 1. On the right, the opening beside the curved cabinet leads through Bedroom 2 to the bathroom. Each bedroom has two windows and an angled wall with an oval grille.

![Five connected rooms in the interactive floor plan, from Bedroom 1 on the left to the bathroom on the right](docs/images/crusher-plan.png)

[Bedroom 1](docs/images/crusher-bedroom.png) · [Sitting room](docs/images/crusher-sitting.png) · [Main windows](docs/images/crusher-living.png) · [Entrance and cabinet](docs/images/crusher-entrance.png) · [Bedroom 2](docs/images/crusher-bedroom2.png) · [Bathroom doorway](docs/images/crusher-bathroom.png) · [Sonic shower](docs/images/crusher-shower.png)

- Drag to look around. Move with **WASD**, the arrow keys or the on-screen arrows. Use **Q** and **E** to lower or raise the camera. **F** expands the view and **Esc** restores the panels.
- Pick one of 30 camera views or choose **Tour** for a 68-second walkthrough of all five rooms. Scrub the timeline and choose **Explore** to take over from there.
- Choose [Chair view](docs/images/crusher-seated.png) to look out at the stars from the living-room desk. To try another angle, edit **Living · High-backed chair** under **Objects**, then select **Chair view** again. [Desk terminal](docs/images/crusher-desk.png) looks down over the chair back at the keyboard.
- Compare **Bed windows** and **Bedroom 2** for mirrored views from the foot of each bed. [Bed surround](docs/images/crusher-bed-surround.png) shows the curved wall meeting the doorway stud. [Bedroom exit](docs/images/crusher-exit.png) shows the spacing around the door. [Ceiling](docs/images/crusher-ceiling.png) looks up into the recessed panel.
- [Chair and table](docs/images/crusher-chair.png) shows the armless grey seat in the sitting room. Use [Second door](docs/images/crusher-console.png), [Writing desk](docs/images/crusher-writing-desk.png) and [Corner cabinet](docs/images/crusher-cabinet.png) to inspect the furniture along the two recessed entrance walls.
- [Terminal](docs/images/crusher-terminal.png) shows Bedroom 1’s thin writing surface, central support, glass vase and the new vertical trim on the right. [Wardrobe](docs/images/crusher-wardrobe.png) and [Recliner](docs/images/crusher-recliner.png) show the two sides of the first bedroom’s reading corner. [Louver detail](docs/images/crusher-louver.png) shows the same stepped molding and trapezoidal fittings as the doors. [Shower ceiling](docs/images/crusher-shower-ceiling.png) looks up at the flat emitter panel from inside the shower.
- The image button shows the closest still in **Explore** or the layout sketch in **Floor plan**. Use the arrows to browse all 35 local references, including the other quarters used for scale. Keep the `reference/` folder beside the lab for this feature or select an image with **Browse**. The model works without the pictures.
- In **Scene**, choose **Dim** for lighting closer to the darker stills. **Reset** returns both interior and window lights to 25%. The two entrances open onto short sections of corridor. The wardrobe stays open and the shower screen slides independently.
- In **Floor plan**, click a spot to go there. Choose **Objects** to drag furniture instead. You can also click a furnishing in **Explore** to adjust its placement, rotation, size or visibility.
- **Save layout** downloads the camera, lights, door positions and object settings as JSON. **Open** restores them. Changes stay in the lab and leave the playable game untouched.

The five-room arrangement follows `crusher-layout.png`. Estimated widths between wall centers are 2.78 m for each bedroom, 2.54 m for the sitting room and 3.80 m for the main room. The bathroom measures 6 feet (1.83 m) between finished walls. The model uses 0.97 × 1.91 m twin mattresses, 0.82 m doorways and a matching wardrobe opening. The first bedroom has 31 cm of wall on either side of the doorway and the same clearance above it. This sets the ceiling rim at 2.386 m throughout the quarters. The solid panels sit two feet above their rims.

The seven windows and the bathroom wall follow the ship’s hull at an estimated 31.5° above the floor. All windows start 1.12 m above the floor, about 13 cm above the sofa backs. The light panels have level bases and follow the slope on one side and the curved wall on the other.

The [vanity](docs/images/crusher-vanity.png) sits in a 92 cm wide recess across from the bedroom doorway. A foot of wall separates the opening from the inside corner. The counter sits flush with the wall halfway up the opening, beneath a nearly square mirror. Two deep drawers span the bottom, two rows of smaller drawers sit above them and a single top drawer fits beside the basin. Choose [Bathroom](docs/images/crusher-sconce.png) to see the broad triangular face of the inverted pyramid light.

The partition wraps around the 3-foot-diameter shower and continues up to the sloping ceiling behind the [toilet](docs/images/crusher-head.png). The tray and bowl share a centerline, with the front edge of the bowl a foot behind the shower entrance. Inside the shower, the rear lining curves inward to clear the hull, leaving a flat ceiling about 2 m above the tray. Toggle **Shower screen** to see the curved panels [close across the opening](docs/images/crusher-shower-closed.png). The [floor plan source](crusher/plan.mjs) defines the slope and fixture positions.

The [Stage 8 plan](https://forgottentrek.com/the-next-generation/designing-the-next-generation-bridge/images/Stage-8-floor-plan.jpg) informed the hull curve. The **Entrance** camera lines up the chair, plate and bathroom mirror with `crusher-room10-entrance.png`. Older saved layouts still load. Their camera positions are limited to the new walls and the former wardrobe switch is ignored.

The shower and toilet are interpretations. A [crew quarters shot from “In Theory”](https://www.ex-astris-scientia.org/observations/intheory.htm) suggested the shower’s curved screen. A [wall-mounted seat seen in Star Trek V](https://scifi.stackexchange.com/questions/140569/why-were-they-not-allowed-to-use-this-seat-on-the-enterprise-while-in-a-spacedoc) suggested the recessed toilet. Neither source establishes the fixtures in Crusher’s quarters.

## Picard’s ready room

Open [`picard-lab.html`](picard-lab.html) offline and choose **Play handoff**. Look around the room from the desk chair, swivel to the [mineral shelf](docs/images/picard-shelf.png) and [pick up the headset](docs/images/picard-pickup.png). The chair turns continuously to the left through pickup and fitting. The beams fire when the [bridge door](docs/images/picard-chair.png) comes back into view. The 16-second sequence leads into a playable [level 32 practice round](docs/images/picard-game.png). Practice scores stay off the leaderboard. The [game walkthrough](docs/scene-plan.md) uses the same turn starting at level 25.

![The rebuilt ready room from the bridge entrance](docs/images/picard-office.png)

- In **Explore**, select a camera, drag to look around, walk with **WASD**, and use **Q** and **E** for height. **F** expands the view. Click a spot on the [floor plan](docs/images/picard-plan.png) to move there.
- Enter the [side alcove](docs/images/picard-alcove.png) and turn right, opposite the [replicator](docs/images/picard-replicator.png). A privacy panel opens as you approach the [washroom](docs/images/picard-washroom.png). The deck drawing suggests a sink and toilet here. Their design and the sliding panel are estimates because the panoramas only show the entrance.
- **[Display model](docs/images/picard-model.png)** looks along the four engine pods toward the saucer. **[Lounge](docs/images/picard-lounge.png)** shows the sofa, painting and two glass display tables. **[Statue display](docs/images/picard-statue.png)** shows how the table follows the wall beside the sofa.
- The **Panorama views** buttons render the model in all directions from five positions estimated from the linked images. Select a number, then click anywhere in the panorama to face that way. **Exit 360°** restores the previous view. The lab works without the external images.
- Choose **Handoff** to scrub, pause or jump to a particular moment. **Blink**, **Fade** and **Cut** replay the switch from your last Explore view. The lab uses another angle in the office as a stand-in for the outgoing room.
- **Play view** holds on the final frame without the board. Use **Skip to game** to start practice immediately and **Return to handoff** to leave the board. Replaying the sequence starts a fresh practice round.
- Adjust the room and strip lighting or slide the bridge door open. Turn off **Desk reflections** on slower devices.

The five [Star Trek Panorama](https://mijofr.github.io/st-panorama/) views informed the room outline, furniture positions and lighting. I estimated the layout from shared landmarks, assuming a bridge doorway about 97 cm wide. The [illustrated plan](https://www.ex-astris-scientia.org/gallery/stmagazine/ed-readyroom.jpg) informed the desk supports and chair arrangement. The display props, wall art and geometry are locally drawn approximations.

| Reference | Position | Details to compare |
| --- | --- | --- |
| [00](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_READYROOM_00.webp) | [Entrance](docs/images/picard-panorama.png) | Rounded return wall, visitor chairs and curved ceiling strips |
| [01](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_READYROOM_01.webp) | From the sofa | Desk return and the curved mineral shelf behind the chair |
| [02](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_READYROOM_02.webp) | [Across the desk](docs/images/picard-desk.png) | Gold display model, open alcove, circular aquarium and tall window |
| [03](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_READYROOM_03.webp) | [Lounge](docs/images/picard-lounge.png) | Sofa, space painting, bust, glass cabinets and illuminated book |
| [04](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_READYROOM_04.webp) | Desk chair | Terminal to the left, orange file holder to the right and bridge door ahead |

## Main bridge

Open [the bridge](picard-lab.html#bridge) or select **Bridge** in the ready-room lab. Both rooms share a single offline file. **Walk to bridge** starts in the office, passes through the sliding doors beside the forward port turbolift and turns toward the main viewer. **Walk to ready room** takes the [reverse route](docs/images/bridge-to-office.png). Stop the walk with **Esc**, a drag in the scene or a movement key.

![The command area from the ready-room lobby](docs/images/bridge-lobby.png)

- Walk with **WASD** or the on-screen arrows. The door opens on approach. Set **Bridge door** to 100% to keep it open and [look through from the desk](docs/images/bridge-door.png). The turbolift, conference and other side doors are scenery.
- The [floor plan](docs/images/picard-plan.png) follows the deck drawing with the main viewer at the bottom and the ready room on the right. Click a dot to open its panorama or click the floor to jump between rooms. Uncheck **Panorama positions** to hide the dots. The camera can pass through furniture for close inspection.
- From the flight deck, look to [port](docs/images/bridge-port.jpg) and [starboard](docs/images/bridge-starboard.jpg) to see where the ramps start beside the forward doors. The vertical seams follow the curve of the [emergency pod doorway](docs/images/bridge-pod.jpg). Between the tips of the [tactical rail](docs/images/bridge-tactical.png), the [command floor](docs/images/bridge-command-well.jpg) slopes down and levels out under the chairs.
- Use the camera strip to inspect the [command seats](docs/images/bridge-seats.png), [captain’s controls](docs/images/bridge-controls.png) and [vaulted ceiling](docs/images/bridge-ceiling.png).
- **[Viewer beam](docs/images/bridge-beam.png)** looks across the recessed light and tapered grille from the port aisle. **[Ceiling layout](docs/images/bridge-layout.png)** looks straight up, with the viewer on the left. The last of the five rib pairs lines up with the forward seams beside the black wall panels. The six outlined hourglasses open toward the skylight.
- **[Wing console](docs/images/bridge-wing.png)** shows the tapered housing from the front. The [side view](docs/images/bridge-wing-light.jpg) shows how the light wraps around the rounded foot and the ramp rises just above the jump seat. Select **[Wing displays](docs/images/bridge-displays.png)** for a closer look at the two sloping screens and padded armrest.
- **[Port ramp aft](docs/images/bridge-ramp.png)** shows the sloped screen at the end of the rear bank and the inward-facing door control.
- Facing the science stations, the [conference lobby](docs/images/bridge-conference.png) is on the left. Turn back around the end of the lockers to see the [Head door](docs/images/bridge-head.png). Panorama [05](docs/images/bridge-landing.png) shows both doors. On the floor plan, the line along the Head door runs through flight deck dot 11. The conference door faces the starboard edge of the main viewer.
- On the right, the [lift lobby](docs/images/bridge-lift.png) has a single diagonal door between two short returns. From the [port ramp](docs/images/bridge-cove.jpg), follow the ceiling curve from the locker lights over the doorways and aft stations.
- **[Aft bank](docs/images/bridge-aft.png)** looks across tactical at the five workstations. The recess is about 17 inches deep. At either end, the [keyboard widens toward the pillar](docs/images/bridge-end-keyboard.jpg). Look up past the tall, angled side display to see how the [white hood folds into the light](docs/images/bridge-end-hood.jpg).
- **[Station lights](docs/images/bridge-lights.png)** looks back from the main viewer at the lights wrapping around both forward consoles. **[Flight consoles](docs/images/bridge-flight.png)** shows the glass and outer supports from the aisle. **[Viewer surround](docs/images/bridge-viewer.png)** looks across the lower controls and up into the curved hood. From the [ready-room doorway](docs/images/bridge-viewer-corner.jpg), you can see the ceiling bevel turn down beside the viewer.
- Choose **Play level 48 from chair** for [a practice board](docs/images/bridge-game.png) facing the viewer. **Return to bridge** restores the lab. **Play handoff** still runs the ready-room pickup and starts level 32. Both practices use a fresh score with no leaderboard entry.

The fourteen numbered bridge buttons render [panoramas of the model](docs/images/bridge-panorama.png). Click inside a panorama to see that direction in perspective. I estimated the room dimensions and camera positions by comparing the bearings of door frames, lockers and screen corners in several [Star Trek Panorama](https://mijofr.github.io/st-panorama/) views. I checked the angles of the recesses in perspective to account for the curvature of the panoramas. The lab generates the geometry, starfields and displays locally.

| Reference positions | Area |
| --- | --- |
| [00](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_00.webp) · [01](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_01.webp) · [02](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_02.webp) | Port aisle, ramp and aft lift |
| [03](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_03.webp) · [04](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_04.webp) | Tactical station |
| [05](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_05.webp) · [06](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_06.webp) · [07](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_07.webp) | Conference doors, starboard ramp and lockers |
| [08](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_08.webp) · [09](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_09.webp) | Looking aft and main viewer |
| [10](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_10.webp) | Ready-room door beside the forward lift |
| [11](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_11.webp) · [12](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_12.webp) · [13](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_BRIDGE_13.webp) | Helm, command chairs and overhead view |

## Ten-Forward

Open [Ten-Forward](ten-forward-lab.html) directly in a browser. The lounge, lights, starfield and practice game work offline. This lab retains the short level 38 practice walk. The main game starts the longer walk at level 37.

![Looking across the illuminated steps from the port entrance](docs/images/ten-forward-entry.png)

- Drag to look around, walk with **WASD** or the arrows, and change height with **Q** and **E**. Use the camera strip for 29 views, including [the bar](docs/images/ten-forward-bar.png), [the stools](docs/images/ten-forward-stools.png), [the game tables](docs/images/ten-forward-table.png) and the [window seat](docs/images/ten-forward-seat.png). Free exploration allows moving through furniture.
- Use **Room light** for the general lighting and **Light panels** for the fixtures, glowing tables and stair lights. For a [dimmer view](docs/images/ten-forward-dim.png), try 40% and 65% respectively. **Reset** restores both to 100%.
- [Board games](docs/images/ten-forward-board.png) shows the red and blue pieces on the stepped board, with the three-tier glass game in the window bay behind it. [Stone panel](docs/images/ten-forward-art.png) gives a close look at the illuminated relief behind the bar.
- [Bench curve](docs/images/ten-forward-bench.png) shows how the nine columns of tiles and the seats turn towards the doorway. [Post table](docs/images/ten-forward-post.png) shows the quarter-circle tabletop beside the window.
- Look up in [Door light](docs/images/ten-forward-door.png) and [Ceiling beams](docs/images/ten-forward-beams.png) to see how the ceiling turns around each entrance. [Bar lights](docs/images/ten-forward-lights.png) shows the recessed row above the artwork.
- Select [Entry detail](docs/images/ten-forward-entrance.png) to see the rounded frame inside the square recess. [Plant stand](docs/images/ten-forward-stand.png) shows the two brass supports and the gap between the reeds and the pyramid lights.
- [Service ledge](docs/images/ten-forward-service.png) looks along the inside of the counter. [Window brace](docs/images/ten-forward-brace.png) looks through the end girder into the next bay. Only the visible section of each adjacent bay is modelled.
- The [floor plan](docs/images/ten-forward-plan.png) places the windows on the left and the bar on the right. Select a gold dot to open a [360° view of the model](docs/images/ten-forward-pano.png), then click inside it to look in that direction. Click the floor to move there.
- **Walk to seat** previews a 6.4-second route from the port entrance up the steps, between the drinks tables and into a chair by the centre window. Pause or scrub the timeline to check any part of the route.
- **Play level 38** starts with [the game live during the walk](docs/images/ten-forward-active.png). The board stays fixed as the room moves. **Skip to seat** finishes the walk without interrupting play. **Play seated** and reduced motion start [at the window](docs/images/ten-forward-practice.png). Practice uses three tries and a fresh score, with no leaderboard entry.

The [Trekorama floor plan](https://mijofr.github.io/st-panorama/) and its 13 panoramas guided the proportions and camera positions. Heights, headings and dimensions are estimates. The numbered buttons render local geometry. The original panoramas are available for comparison below.

| References | Viewpoints |
| --- | --- |
| [00](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_00.webp) · [01](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_01.webp) · [02](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_02.webp) · [03](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_03.webp) | Centre aisle, entrance bays and bar corner |
| [04](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_04.webp) · [05](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_05.webp) · [06](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_06.webp) | Raised lounge and curved bench |
| [07](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_07.webp) · [08](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_08.webp) · [09](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_09.webp) | Looking in from the windows and out from behind the counter |
| [10](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_10.webp) · [11](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_11.webp) · [12](https://mijofr.github.io/st-panorama/panorama-assets/panoramas/ENTD_TENFORWARD_12.webp) | Elevated corner, seated game table and end of the bar |

## Turbolift

![View from inside the turbolift toward the recessed doors and deck controls](docs/images/turbolift.png)

Double-click [`turbolift.html`](turbolift.html) or append `?preview=lift` to the game URL. Drag the time slider in either direction or jump to **Deck 11**, **Cabin** or **Deck 36**. Choose **Cabin** and then **Play** to walk into the [deck 36 hallway](docs/images/turbolift-hallway.png), turn back toward the open cabin and [watch the doors close](docs/images/turbolift-exit.png).

To try the playable version, type **47** on the game home screen. Type **47** again during the level to leave the lift. The level resumes in the starfield with shots and pending spawns intact. Games started with the shortcut do not count toward high scores.

The door signs and route follow [the episode's deck 11 and 36 shots](https://www.ex-astris-scientia.org/observations/thegame.htm). The [TNG cabin view](https://memory-alpha.wiki/mediawiki/images/c/c1/Turbolift_innen.jpg) and [view from above](https://i.sstatic.net/gKNTJ.jpg) informed the curved walls, angled lights, grille and controls. The dimensions in `liftSize` are visual estimates in scene units. No production measurements were available to confirm the exact scale. The model, textures and lighting are generated locally.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Standalone game, scene, cone geometry, shared animation and lab interface |
| `walkthroughs.html`, `story/review.*` | Offline viewer shortcut, playback controls and timeline |
| `story/sequence.mjs` | Level ranges, camera paths, shot timing and blinks |
| `story/playback.mjs` | Room rendering, headset and eye effects |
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
| `crusher-lab.html` | Generated standalone quarters workspace |
| `crusher/lab.html`, `crusher/lab.mjs` | Quarters controls, reference viewer and layout editor |
| `crusher/plan.mjs` | Room dimensions, navigation, camera presets, tour and layout validation |
| `crusher/interior.mjs`, `crusher/furnishings.mjs`, `crusher/studio.mjs` | Quarters architecture, lighting, objects, materials and modeling helpers |
| `crusher/bathroom.mjs` | Vanity, mirror reflection, shower screen and bathroom fixtures |
| `scripts/embed-crusher.mjs` | Packages the quarters workspace for offline use |
| `picard-lab.html`, `scripts/embed-picard.mjs` | Connected bridge and ready-room lab and its packaging script |
| `picard/lab.html`, `picard/lab.mjs` | Deck selection, cameras, walking and transition preview |
| `picard/plan.mjs`, `picard/shell.mjs`, `picard/room.mjs`, `picard/decor.mjs` | Layout, pickup timing, architecture, furniture and props |
| `picard/bridge-plan.mjs` | Portal alignment, floor heights, bridge camera positions and guided walks |
| `picard/bridge.mjs`, `picard/vault.mjs` | Bridge walls, ramps, door bays, viewer and vaulted ceiling |
| `picard/stations.mjs`, `picard/displays.mjs` | Bridge furniture, station geometry, procedural displays and door labels |
| `picard/panorama.mjs` | Camera positions and cylindrical projection for 360° comparison |
| `ten-forward-lab.html`, `scripts/embed-ten-forward.mjs` | Standalone Ten-Forward lab and packaging script |
| `ten-forward/plan.mjs`, `ten-forward/lab.html`, `ten-forward/lab.mjs` | Floor outline, camera positions, walk and practice controls |
| `ten-forward/room.mjs`, `ten-forward/bar.mjs`, `ten-forward/seating.mjs` | Windows, steps, ceiling, lights, bar, furniture and tabletop games |
| `scene-lab/studio.mjs` | Modeling, texture and material helpers shared by the quarters, bridge, ready room and lounge |
| `scene-lab/workspace.css`, `scripts/scene-lab.mjs` | Styles and local asset loading shared by the scene labs |
| `scripts/embed.mjs` | Updates marked sections of the playable HTML |
| `assets/` | Local font source |
| `tests/` | Configuration, motion, packaging and lifecycle checks |

## Development

Edit the game and lab interface directly in `index.html` outside the generated sections. After changing `cone-types.json` or a runtime module, update the embedded copy and run the tests with Node.js.

```sh
node scripts/embed.mjs
node scripts/embed-risa.mjs
node scripts/embed-crusher.mjs
node scripts/embed-picard.mjs
node scripts/embed-ten-forward.mjs
node --test tests/*.test.mjs
```

For a change limited to a lab’s own interface, run its lab build script. For changes to the game, shared models or walkthroughs, run the complete sequence above. Risa, the ready room and Ten Forward embed their own copy of the playable board. The quarters lab shares the studio, models and bundled assets.

For optional browser checks, pass the directory containing a Playwright installation to [`scripts/check-game.mjs`](scripts/check-game.mjs). It opens a temporary copy offline in Chromium with its own storage. The checks cover saved settings and records, competing input, all six scene shortcuts, the lift exit, simultaneous misses, timed visits, skips and the bridge struggle. Add `--playthrough` to aim automatically through level 48 and verify the score and location after each level.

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
