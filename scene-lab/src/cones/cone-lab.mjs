import { coneMorphWeight, coneSceneShade } from './cone-morph.mjs';
import { bendWeight, coneSpawnDuration, coneEntryStart, insertionEnd } from './cone-motion.mjs';
import { validateConeConfig, motionLimits } from './cone-config.mjs';
import { seededRandom } from '../game-support.mjs';

// A repeatable take through the same poses as a spawn, a full bend and a hit.
// Only the lab fixes the timing. The game still chooses when and how long to bend.
const bendStart = 3;
const riseTime = 1.8;
const holdTime = 2;
const fallTime = 2;
const entryTime = 2.25 * (1 - coneEntryStart);
export const labDuration = 10;
const closeStart = labDuration - entryTime;
const bendPhases = new Set(['Bend', 'Hold', 'Return']);
export const labPhases = [
  ['Rise', 0], ['Idle', coneSpawnDuration], ['Bend', bendStart],
  ['Hold', bendStart + riseTime], ['Return', bendStart + riseTime + holdTime],
  ['Close', closeStart], ['Retreat', closeStart + entryTime * insertionEnd]
];

// Sample by absolute time so dragging backwards never depends on the last frame.
export function sampleLabMotion(seconds) {
  const time = Math.max(0, Math.min(labDuration, seconds));
  const age = Math.min(time, closeStart);
  return {
    time, age,
    approach: Math.max(0, 1 - (closeStart - age) / .4),
    phase: labPhases.findLast(([, start]) => time >= start)[0],
    bend: bendWeight(age - bendStart, riseTime, holdTime, fallTime),
    entry: time < closeStart ? null : Math.min(1, (time - closeStart) / entryTime)
  };
}

export function createConeLab({ embedded, rebuild, pose, setView }) {
  const control = name => document.getElementById('preview' + name);
  const type = control('Type');
  const target = control('Target');
  const morph = control('Morph');
  const shade = control('Shade');
  const morphAuto = control('MorphAuto');
  const shadeAuto = control('ShadeAuto');
  const seed = control('Seed');
  const variation = control('Variation');
  const swallow = control('Swallow');
  const bend = control('Bend');
  const auto = control('Auto');
  const play = control('Motion');
  const track = control('Time');
  const speed = control('Speed');
  const phases = control('Phases');
  const status = control('ConfigStatus');
  const reference = control('Reference');
  const image = control('Image');
  let profiles = embedded.profiles;
  let sources = embedded.sources;
  let motions;
  const sliders = { flex: control('Flex'), waves: control('Waves'), flow: control('Flow') };
  let time = coneSpawnDuration;
  let shadeTime = 0;
  let playing = false;
  let limits = [0, 0];
  let manualBend = 0;

  function seek(seconds) {
    const sample = sampleLabMotion(seconds);
    time = sample.time;
    const blend = morph.disabled ? 0 : morphAuto.checked ? coneMorphWeight(sample.age) : Number(morph.value) / 100;
    const darkness = shadeAuto.checked ? coneSceneShade(shadeTime) : Number(shade.value) / 100;
    morph.value = blend * 100;
    shade.value = darkness * 100;
    control('MorphOutput').value = morph.value + '%';
    control('ShadeOutput').value = shade.value + '%';
    const maxBend = limits[0] * (1 - blend) + limits[1] * blend;
    control('BendLimit').textContent = maxBend ? maxBend.toFixed(1) + '°' : 'Fixed';
    const manual = !auto.checked && maxBend > 0;
    const angle = pose(sample, manual ? manualBend / 100 : null, motions[type.selectedIndex], blend, darkness, swallow.value);
    bend.value = manual ? manualBend : maxBend ? angle / maxBend * 100 : 0;
    control('BendOutput').value = angle.toFixed(1) + '°';
    track.value = time;
    control('TimeOutput').value = time.toFixed(2) + ' s';
    const phase = (!maxBend || manual) && bendPhases.has(sample.phase) ? 'Idle' : sample.phase;
    if (control('Phase').textContent !== phase) {
      control('Phase').textContent = phase;
      for (const button of phases.children) {
        if (button.textContent === phase) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      }
    }
  }

  function setPlaying(value) {
    playing = value;
    play.setAttribute('aria-pressed', String(value));
    play.title = value ? 'Pause motion' : 'Play motion';
    play.setAttribute('aria-label', play.title);
  }

  function rebuildPreview() {
    const number = Math.min(4294967295, Math.max(0, Math.trunc(Number(seed.value))));
    seed.value = number;
    const source = profiles[type.selectedIndex];
    const destination = profiles[Number(target.value)] ?? source;
    morph.disabled = morphAuto.disabled = destination === source;
    limits = rebuild(source, destination, seededRandom(number), variation.checked);
    const fixed = limits.every(angle => !angle);
    bend.disabled = auto.disabled = fixed;
    for (const button of phases.children) button.disabled = fixed && bendPhases.has(button.textContent);
    showMotion();
    seek(time);
  }

  function showMotion() {
    for (const [key, slider] of Object.entries(sliders)) {
      slider.value = motions[type.selectedIndex][key];
      slider.previousElementSibling.value = slider.value + '%';
    }
  }
  for (const [key, slider] of Object.entries(sliders)) {
    slider.max = motionLimits[key];
    slider.oninput = () => {
      motions[type.selectedIndex][key] = Number(slider.value);
      slider.previousElementSibling.value = slider.value + '%';
      control('Reset').disabled = false;
      seek(time);
    };
  }
  control('ResetMotion').onclick = () => {
    motions[type.selectedIndex] = { ...profiles[type.selectedIndex].motion };
    showMotion();
    seek(time);
  };
  control('Save').onclick = () => {
    const coneTypes = sources.map((source, i) => ({ ...source, motion: motions[i] }));
    const json = JSON.stringify({ schemaVersion: 1, coneTypes }, null, 2);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    link.download = 'cone-types.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  function useProfiles(result, source) {
    const previous = type.value;
    profiles = result.profiles;
    sources = result.sources;
    motions = profiles.map(profile => ({ ...profile.motion }));
    type.replaceChildren(...profiles.map(profile => new Option(profile.name, profile.name)));
    if (profiles.some(profile => profile.name === previous)) type.value = previous;
    target.replaceChildren(new Option('Off', '-1'), ...profiles.map((p,i) => new Option(p.name, i)));
    resetTransition();
    control('Source').textContent = source + ' · ' + profiles.length + (profiles.length === 1 ? ' profile' : ' profiles');
    control('Reset').disabled = result === embedded;
    status.textContent = result.errors.join(' ');
    rebuildPreview();
  }

  function resetTransition() {
    shadeTime = 0;
    const preferred = Math.min(7, profiles.length - 1);
    target.value = profiles.length === 1 ? -1 : type.selectedIndex === preferred ? 0 : preferred;
    morphAuto.checked = shadeAuto.checked = true;
  }
  for (const [slider, toggle] of [[morph, morphAuto], [shade, shadeAuto]]) {
    slider.oninput = () => {
      toggle.checked = false;
      seek(time);
    };
    toggle.onchange = () => seek(time);
  }
  control('ResetTransition').onclick = () => { resetTransition(); rebuildPreview(); };
  function changeSource() {
    if (type.selectedIndex === Number(target.value)) {
      target.value = (type.selectedIndex + 1) % profiles.length;
    }
    rebuildPreview();
  }
  type.onchange = changeSource;
  swallow.onchange = () => {
    setPlaying(false);
    seek(time >= closeStart && time < labDuration ? time : closeStart + entryTime * insertionEnd);
  };
  for (const input of [target, seed, variation]) input.onchange = rebuildPreview;
  for (const [id, step] of [['Previous', -1], ['Next', 1]]) {
    control(id).onclick = () => {
      type.selectedIndex = (type.selectedIndex + step + profiles.length) % profiles.length;
      changeSource();
    };
  }
  auto.onchange = () => {
    manualBend = Number(bend.value);
    seek(time);
  };
  bend.oninput = () => {
    manualBend = Number(bend.value);
    auto.checked = false;
    seek(time < coneSpawnDuration || time >= closeStart ? coneSpawnDuration : time);
  };
  play.onclick = () => setPlaying(!playing);
  track.max = labDuration;
  track.oninput = () => {
    setPlaying(false);
    seek(Number(track.value));
  };
  control('Start').onclick = () => seek(0);
  for (const [index, [name, start]] of labPhases.entries()) {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => {
      setPlaying(false);
      if (bendPhases.has(name)) auto.checked = true;
      // Land inside the motion so even Rise shows a visible cone while paused.
      const end = labPhases[index + 1]?.[1] ?? labDuration;
      seek((start + end) / 2);
    };
    phases.append(button);
  }

  const angle = control('Angle');
  const zoom = control('Zoom');
  function changeView() {
    control('AngleOutput').value = angle.value + '°';
    control('ZoomOutput').value = zoom.value + '%';
    setView(Number(angle.value), Number(zoom.value) / 100);
  }
  angle.oninput = zoom.oninput = changeView;
  control('ResetView').onclick = () => {
    angle.value = angle.defaultValue;
    zoom.value = zoom.defaultValue;
    changeView();
  };

  // Local files belong only to this lab session. Re-selecting a saved edit works too.
  control('Import').onclick = () => control('Json').click();
  control('Json').onchange = async event => {
    const [file] = event.target.files;
    if (!file) return;
    event.target.value = '';
    try {
      const result = validateConeConfig(JSON.parse(await file.text()), { legacyMotion: true });
      useProfiles(result, file.name);
    } catch (error) {
      status.textContent = 'Kept the current profiles. ' + error.message;
    }
  };
  control('Reset').onclick = () => useProfiles(embedded, 'Built in');

  function clearImage() {
    if (image.src) URL.revokeObjectURL(image.src);
    image.removeAttribute('src');
    reference.hidden = true;
  }
  control('Compare').onclick = () => control('File').click();
  control('File').onchange = event => {
    const [file] = event.target.files;
    if (!file) return;
    event.target.value = '';
    clearImage();
    image.src = URL.createObjectURL(file);
    control('FileName').textContent = file.name;
    control('ImageError').textContent = '';
    reference.hidden = false;
  };
  image.onerror = () => {
    clearImage();
    control('ImageError').textContent = 'Choose a readable image file.';
  };
  control('Remove').onclick = clearImage;

  useProfiles(embedded, 'Built in');
  changeView();
  setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  return {
    advance(dt) {
      if (!playing) return;
      const elapsed = dt * Number(speed.value);
      // The scene light continues across the ten-second motion loops.
      shadeTime += elapsed;
      seek((time + elapsed) % labDuration);
    }
  };
}
