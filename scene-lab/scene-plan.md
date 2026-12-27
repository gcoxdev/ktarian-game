# Level walkthroughs

Open [scene-lab/walkthroughs.html](walkthroughs.html) or use [the direct preview](../index.html?preview=scenes). Both work offline. The viewer uses the same room models and camera paths as play. It holds each playing view for five seconds before moving on. In the game, the player controls how long that view lasts by clearing levels or exiting.

To explore individual rooms, open the [Risa](risa-lab.html), [Crusher’s quarters](crusher-lab.html), [ready room and bridge](picard-lab.html), or [Ten Forward](ten-forward-lab.html) lab. The [turbolift preview](turbolift.html) lets you scrub through the entrance and exit.

Use the [cone lab](cone-lab.html) to preview cone shapes and motion. The [profile guide](src/cones/CONE_TYPES.md) covers editing and saving them.

## Reviewing the shots

- Click a level range or press **1–6**. Use **← / →** for the previous or next scene. **Auto-next** continues from the bridge to Risa.
- **Space** toggles playback. **R** replays the scene. Select **¼×** through **4×** to change speed. The slider pauses as you drag. **Shift + ← / →** moves by a tenth of a second.
- Click a shot name to pause there. **Board** shows or hides a demonstration playfield during playable sections. Scrubbing moves the camera and effects. It does not rewind the independently moving cones and discs.
- **H** toggles the controls. **×** returns to the title. The bridge preview ends with the bright optical exit effect when enabled in the game settings. Reduced motion starts the viewer paused and suppresses the burst.

To open a particular shot directly, append the scene and elapsed seconds to the game URL, for example [the ready room pickup](../index.html?preview=scenes&scene=office&t=7.95). Omitting the time starts playback with that scene.

## Route and timing

Times are relative to the beginning of each visit. A blink covers each change of wearer. The old room is released under the closed lids. The new view opens on the other side of the cut.

| Levels | Visit | What to look for |
| --- | --- | --- |
| 1–12 | [Risa](../index.html?preview=scenes&scene=risa) | The veil opens and the original tour ends at the west bed. The headset comes on and the board appears at 37 s. |
| 13–24 | [Crusher’s quarters](../index.html?preview=scenes&scene=quarters) | Enter the living room, glance at Bedroom 2 and look into the [open sonic shower](../index.html?preview=scenes&scene=quarters&t=13.35). Cross the sitting room to Bedroom 1, pan left to the [plant and grille](../index.html?preview=scenes&scene=quarters&t=29.2), then turn toward the bed and return to the desk. The [headset](../index.html?preview=scenes&scene=quarters&t=42.6) comes on at 41–45 s. The left window fills the view by 49 s. The windows and the playing background share the same stars. |
| 25–36 | [Ready room](../index.html?preview=scenes&scene=office) | At 15% light, make one continuous left turn from the door, picking up the headset at the shelf and fitting it while facing right. The headset uses the same eye distance and lens as Risa. The beams fire [facing the door](../index.html?preview=scenes&scene=office&t=14.95). Play resumes at 16 s. |
| 37–46 | [Ten Forward](../index.html?preview=scenes&scene=lounge) | At 15% light, the board is already active outside the right entrance as seen facing the bar. Walk in, look left toward the second table and right toward the third. Look across table three at the [far chair](../index.html?preview=scenes&scene=lounge&t=12) from 10.48 to 20.48 s. Follow the window aisle to the [two-seat chess table](../index.html?preview=scenes&scene=lounge&t=26.6), sit down and turn to frame the other door light on the upper third at 30 s. |
| 47 | [Turbolift](../index.html?preview=scenes&scene=lift) | Walk in on deck 11. Play in the cabin. After the last hit, step onto deck 36, turn and watch the doors shut before blinking. |
| 48+ | [Main bridge](../index.html?preview=scenes&scene=bridge) | Enter through the upper ramp lift, look right, turn left down the ramp and swing right into the captain’s chair. The eyes close at 16.55 s with brief [peeks](../index.html?preview=scenes&scene=bridge&t=19.1) at 19.1, 21.79 and 24.03 s. The eyes open from 25.31 to 25.48 s. The view tilts up for two seconds before [play starts](../index.html?preview=scenes&scene=bridge&t=27.48). The [upward view](../index.html?preview=scenes&scene=bridge&t=28) holds on the tapered grille above the viewer. Play continues indefinitely until exit or game over. Both trigger the optical burst when enabled. Only the walkthrough viewer schedules a demonstration of the exit at 33 s. |

## During play

The playfield keeps its own camera, so aim, scale and angle stay fixed while the room moves. Scores and mode carry across rooms. The timer, shots and pending spawns pause while the board is unavailable and throughout the struggle, including the peeks. Aiming and scoring continue throughout the Ten Forward walk.

Use **Skip intro** to finish a room tour or walk. During the Risa, quarters, ready room and bridge introductions, **Space** or **Enter** also skips and **Esc** returns to the title. During live play **Space** charges a disc. Reduced motion goes straight to the stationary views and uses the shorter lift transitions. The ready room lab shares the continuous pickup. The Ten Forward lab also has a shorter practice walk to the middle window.

The editable files live in [scene-lab/src](src/). Edit [sequence.mjs](src/story/sequence.mjs) for level boundaries, camera keys and timings. The shared [ready room turn](src/picard/plan.mjs) links the pickup to the chair’s angle. [playback.mjs](src/story/playback.mjs) handles the room cameras and overlays.

## Rebuild the offline files

After editing a shared module, run these commands from the project root to refresh the game and labs and check the results.

```sh
node scripts/embed.mjs
node scripts/embed-risa.mjs
node scripts/embed-crusher.mjs
node scripts/embed-picard.mjs
node scripts/embed-ten-forward.mjs
node --test tests/*.test.mjs
```
