# Cone lab and profiles

Double-click [`cone-lab.html`](cone-lab.html) in the same directory as [`index.html`](index.html). It opens the game's built-in workspace at `index.html?preview=cones`. Both work offline. The lab uses the game's cone mesh, shaders, bend, breathing, sway, closing and retreat. It leaves scores and saved settings alone.

## Compare motion

1. Choose a profile with the picker or arrows. Leave **Spawn variation** off to see the authored dimensions. Enable it for the small shape changes used in play. Set **Seed** to reproduce a particular shape and motion.
2. The ten-second sequence loops automatically unless reduced motion is enabled. Change speed from 0.25× to 2×. Drag the time slider to pause and scrub in either direction. The phase buttons pause near the middle of each phase. The rewind button returns to the start of emergence.
3. Drag **Angle** to set a manual bend. Check **Auto** or jump to a bend phase to follow the timeline again. The bend controls are disabled when both endpoints have a fixed angle.
4. Choose **Compare image** and select a local still. Use **Orbit** and **Zoom** to match the view. **Reset view** restores the starting camera. The image stays local and is released when removed or replaced.

The lab fixes the timing of one full bend and a simulated hit so the same time, seed and profile give the same pose. A disc approaches the lip at the end of the loop. In play, bends have random timing and disc flight determines when a hit starts. The lab uses the center column heading. Check candidates in the game too, where side columns mirror headings inward.

## Compare swallows

Choose **Close**, then scrub from 9.28 to 9.85 seconds at 0.25× speed. Switch **Swallow** to compare both versions at the same time.

- **Flared** bows the stem, then carries a bright swell down the wall with the disc. The mouth stays wide until the bell approaches the hole. [See the flare](docs/images/cone-flared.png)
- **Cupped** draws the lip inward and closes the upper part of the cone around the disc. [See the cup](docs/images/cone-cupped.png)

Each cone independently picks a swallow when it spawns, with a one-in-three chance of flared and a two-in-three chance of cupped. The choice stays with the cone as it changes shape. The lab selector only changes the preview. Both motions use the same scoring and hit timing.

## Morph and shade

Choose the starting type in **Cone profile** and a destination in **Morph to**. The default pair is Type 1 and Type 8. With automatic playback on, the cone leaves the starting shape at 2.12 seconds, reaches the second at 4.67 seconds, and returns to the first by 8.72 seconds.

The shared color takes three minutes to move from violet to blue and three minutes to return. At 1× speed the lab matches the game. The color continues across motion loops and stays put while you scrub the timeline. Drag **Shade** to compare colors immediately.

- Drag **Blend** to hold an intermediate shape. Zero is the first type and 100% is the second. Select **Off** to inspect only the original type.
- Drag **Shade** to move from light violet to blue, independently of the shape. At 100%, the blue retains a little violet in the shadows. Hit illumination and white surface flow are applied after shading.
- Each slider switches to manual control when moved. Restore its **Auto** checkbox to follow the timeline again. **Reset** restores both automatic controls and the suggested destination.
- The source profile supplies the motion settings. The destination supplies a second shape, including its own bend and aperture. The blend, shade and pairing are preview controls. **Save JSON** exports the profiles and their three motion settings.

During play, all cones share one light direction and change color together. New cones pick up the current shade as they emerge. Each cone keeps its own white flow and hit flash.

Each cone morphs at its own pace. Each time it reaches a profile, it randomly picks a new destination, excluding the current and previous profiles when at least three are available. Committing a shot holds the target shape while the lighting continues. The lab keeps the selected pair fixed for repeatable comparisons.

## Motion controls

Each profile can include an optional `motion` object. The settings retain their original percentage units. Stem flex ranges from 0 to 10%, wall waves from 0 to 30%, and white flow from 0 to 20%. Each omitted setting defaults to its upper limit. Zero turns off that idle effect. The lab accepts older presets up to 160% and caps them at these limits. Save the imported set to write the capped values before embedding it.

| Control | JSON key | Effect |
| --- | --- | --- |
| Stem flex | `motion.flex` | Sweeps the stem sideways and sends multiple bends toward the mouth, with the foot anchored. Independent of the main bend angle. |
| Wall waves | `motion.waves` | Controls traveling swells, the changing width of the bell, and the breathing of the whole cone. |
| White flow | `motion.flow` | Controls pale patches that travel up and occasionally back down the inner and outer walls. |

A hit always triggers its own dense inward wash, including when idle flow is zero. It travels with disc insertion and retreat, independently of the original light pulse. Choose **Close** or **Retreat** to inspect it. For a slow replay, choose 0.25× and drag to 9.2 seconds, then press play.

The lab remembers each profile's adjustments until you open another set or leave the page. **Reset motion** restores the selected profile's original motion. **Save JSON** downloads all valid profiles with their current motion settings. The seed, camera, playback position and manual pose stay in the lab.

## Try a change

1. Adjust the sliders and choose **Save JSON**, or edit a copy of [`cone-types.json`](cone-types.json). The [schema](cone-types.schema.json) provides editor validation.
2. Choose **Open JSON** to preview the saved file. Select the file again to reload later edits. The lab keeps the same animation time and matches the selected type by name when possible.
3. Choose **Use built-in** or reload the page to discard the draft. The game reads its own built-in profiles once per page load. Starting, restarting and jumping to level 47 all reuse them.
4. To ship a change, put the approved profiles in `cone-types.json`, run the commands below from the project directory and reopen `index.html`. Only the HTML file is needed to play.

```sh
node scripts/embed.mjs
node --test tests/*.test.mjs
```

## Extend the animation

Edit [`cone-lab.mjs`](cone-lab.mjs) for the lab's phase timing and controls. `sampleLabMotion(seconds)` samples an absolute time so you can seek back to any pose. [`cone-motion.mjs`](cone-motion.mjs) contains the shared timing constants and curves. [`cone-morph.mjs`](cone-morph.mjs) pairs the profiles, samples the lip for aiming and controls the shape and shade cycles. In `index.html`, `makeCone` builds both endpoints once, `updateConePose` applies motion, and `applyConeEntry` handles closing and retreat. `scheduledBend` chooses bend timing during play. Keep new pose calculations shared and use the lab to drive them with repeatable inputs.

The mouth, the disc path, and both cone surfaces share the same morph weights and 17 centerline offsets. [`cone-surface.mjs`](cone-surface.mjs) applies the stem offsets, deforms each ring and shades the traveling patches. When a disc commits to a fully emerged cone, its target pose holds steady while the light continues to move.

Run `node scripts/embed.mjs` after changing a source module. Edit the modules directly, since the script regenerates their marked copies inside `index.html`.

## Parameter reference

Radius percentages refer to a standard radius of **0.88 scene units**. Height percentages refer to a **2.5-unit centerline** before the cone's overall gameplay scale. Height landmarks are measured from the base, not from the previous segment. A tilted cone's vertical height is shorter than its centerline length.

| Key | Meaning | Allowed value |
| --- | --- | --- |
| `name` | Unique, non-empty type name | String |
| `S1-R` | Radius at the bottom | 1–150% |
| `S1-H` | First absolute height landmark | 0–96% |
| `S2-R` | Radius at `S1-H` | 1–150% |
| `S2-H` | Second absolute height landmark; must be at least 1 percentage point above `S1-H` | 1–99% |
| `S3-R` | Radius at `S2-H` | 1–150% |
| `S3-ER` | Final mouth radius multiplier; `1.1` means 110% | 0.1–4 |
| `OC` | Mouth-center offset toward the lower edge of the aperture plane, relative to the final mouth radius | 0–100% |
| `OR` | Mouth tilt: zero is upright, 90 is sideways | 0–90° |
| `OR-Y` | Mouth heading; side columns mirror its magnitude inward, while the center column preserves its sign | −90–90° |
| `BH` | Bend pivot height; when `BA > 0`, must be at least two percentage points below `S2-H` | 0–95% |
| `BA` | Maximum additional upper-body bend; zero disables bending | 0–90° |
| `BO` | Bend heading offset relative to `OR-Y` | −180–180° |
| `OR-B` | Rotate the mouth with the bend when true; retain its original orientation when false | Boolean |

Normal spawns add small variations to radii, height landmarks, orientation, and bend parameters. They also breathe, sway, and may perform a larger bend. These effects explain differences between an authored profile and individual spawns.

## Validation and fallback

`cone-types.schema.json` supplies editor validation. `cone-config.mjs` validates each profile at runtime, including the relationships between height values and unique names. All fields in the parameter table are required. Numeric strings, nulls, non-finite numbers, unknown profile keys and values outside the ranges are rejected. Schema version 1 is supported and `schemaVersion` may be omitted.

The lab reports invalid entries and shows the valid profiles from the same file. If a file cannot be parsed or has no valid profiles, the current selection remains available. The embed script rejects invalid profiles before writing the game. If the embedded data is damaged, the game reports the issue and can fall back to one emergency design.
