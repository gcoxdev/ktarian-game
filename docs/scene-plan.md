# Proposed scene sequence

This is a proposal for the playable game. The [ready-room lab](../picard-lab.html) previews the level 32 handoff and connects to a [walkable bridge](../picard-lab.html#bridge) with level 48 practice. The shared door lets you check the layout independently of level progression. The playable file still has its original level schedule.

## Pacing

Keep Risa through 25 and the turbolift at 47. A level needs as many hits as its number. Splitting the intervening 21 levels into groups of six, six, five and four gives each visit roughly a quarter of the 756 required hits. Actual play time will depend on aim and mode.

| Levels | Required hits | Location | Camera and play |
| --- | ---: | --- | --- |
| 1–25 | 325 | Risa | Keep the opening, west bed and existing headset sequence. After the last hit, let the room dissolve into stars. |
| 26–31 | 171 | Crusher’s quarters, first visit | Match the stars through the living-room window. Pull back until the window frame and desk reveal the chair. Look right, visit Bedroom 2 and the bathroom, then retrace the route. Start 26 seated, facing the stars. Keep that view for play. |
| 32–37 | 207 | Picard’s ready room | Pan across the office from the chair. Turn to the shelf and pick up the headset. Face the bridge door, put it on and start 32 after the red pulse. |
| 38–42 | 200 | Ten Forward | Open already wearing the headset. Start 38 walking along a clear aisle with the board live. Ease down into a window seat over about six seconds, then lock the view. |
| 43–46 | 178 | Crusher’s quarters, return | Enter through the living room and turn left. Play 43 in the living room, move into the sitting room for 44, then Bedroom 1 for 45–46. After the last hit, leave via the sitting-room door. |
| 47 | 47 | Turbolift | Open in the corridor on deck 11. Keep the entry and ride, then step out on deck 36, turn and watch the doors close. |
| 48 onward | Open | Main bridge | Blink as the doors meet. Open at a bridge station with the viewscreen ahead. Keep a steady forward view for unbounded play. |

The [episode dialogue](https://gahrae.github.io/star_trek_tng/transcripts/206.html) mentions level 47 and the device in the ready room. The remaining level boundaries and camera routes are design choices.

## Changing wearers

Use a single soft blink to signal a change of person. Close over 160 ms with the upper lid doing most of the work, hold fully dark for 100 ms, then reopen over 280 ms. Swap the view and reset the horizon during the hold. Prepare the next scene in advance so the player never sees an empty frame. On the first change, close on Risa’s stars and open on matching stars before pulling back. The window reveal ties the two views together.

Use this at 25→26, 31→32, 37→38, 42→43, 46→47 and 47→48. On leaving the quarters, match the sitting-room doorway to the lift entrance across the blink. After 47, let the closing doors motivate the blink to the bridge. That preserves the [episode’s trip to deck 36](https://gahrae.github.io/star_trek_tng/transcripts/206.html) without requiring the exit corridor to connect directly to the bridge. Inside one visit, keep a continuous camera and a level horizon. Reserve the red pulse for putting on the device.

## Try the switch

Open [Picard’s ready room](../picard-lab.html) and choose **Play handoff**. The selected office view stands in for the previous wearer. Choose **Blink**, **Fade** or **Cut** to replay the switch. The timeline lets you inspect the [shelf](images/picard-shelf.png) at 9.7 seconds, the [pickup](images/picard-pickup.png) at 10.7, the beams at 17.9 and the [playing angle](images/picard-chair.png) at 18.8. Playing through the end launches level 32 in the lab. This practice round starts with a fresh score and three tries. Carrying progress between rooms is still part of the integration plan.

Open [Ten-Forward](../ten-forward-lab.html) and choose **Play level 38** to test the next wearer's view during the walk. The practice board is live from the port entrance. **Walk to seat** lets you review the same camera movement separately. The camera reaches the two steps at about 3.2 seconds and settles into the centre window bay at 6.4 seconds.

## Integration order

1. Review the room pan, pickup and playable view in the lab. Then test the starfield match and the two routes through the quarters. Target about 10–12 seconds for the first tour and 2–3 seconds for later switches without a tour or headset pickup.
2. Give every location an entry, a playing pose or path, and an exit. Route the existing level-clear event through that sequence once. Finish scoring and clear old shots before moving. Keep one game session with the same mode, score, records and normal per-level rules. Freeze the timer, spawning, input and miss penalties while play is unavailable.
3. Draw the playfield in its existing camera space, independent of the background camera. Keep its scale, angle and aim fixed during the Ten Forward walk. Preserve the level 47 shortcut and the existing lift travel.
4. Review the Ten-Forward walk and bridge practice view, then package the approved scenes into the offline game. Retain only the current scene and the incoming scene during a handoff. Release unused resources and cancel pending callbacks on restart or exit.
5. Verify both game modes at every boundary, including skip, pause, restart, held input, wide and narrow screens, and level 49. Skip should land exactly on the next playable pose. Reduced motion should go directly to the seated or stationary view with a brief fade. Never charge timed play for a tour.
