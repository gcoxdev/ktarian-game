// Run the standalone game offline in a clean browser profile. Only the temporary
// copy replaces the animation loop, so shots and timers can be stepped together.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, unlinkSync, rmdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(resolve(process.argv[2] || '.', 'package.json'));
const { chromium } = require('playwright');

function installChecks() {
  state.muted = true;
  Math.random = seededRandom(179);
  function step(seconds) {
    for (let i = 0; i < Math.round(seconds * 30); i++) updateSimulation(1/30, 1/30);
  }
  function shot(target = null) {
    beginCharge();
    visibleAimSelection = null;
    visibleAimDestination = target ? target.position.clone() : new THREE.Vector3(10, 0, 6);
    launch();
    if (state.flights.at(-1)?.target !== target) throw Error('Unexpected shot destination');
  }
  function enterLift(lastShot = false) {
    startLevel47Shortcut();
    step(9);
    if (lastShot) {
      state.levelHits = 46;
      state.levelConesIssued = 47;
      for (const items of [state.targets, state.discs]) {
        while (items.length > 1) disposeGameObject(items.pop());
      }
    }
  }
  function clearLevel() {
    const level = state.level;
    for (let i = 0; i < 3600; i++) {
      const cone = state.targets.find(c => !c.userData.reserved && !c.userData.hit &&
        clock.elapsedTime - c.userData.spawn > 1.6);
      if (cone && state.activeDisc && !eyesHeld()) shot(cone);
      step(1/30);
      if (state.transitioning) {
        if (state.levelHits !== level) throw Error('Wrong hit count on level ' + level);
        step(1.2);
        if (level === 12 || level === 24) {
          if (!journey || journey.live || !state.transitioning) throw Error('Missing headset sequence');
          step(level === 12 ? 49 : 16);
        }
        step(level === 46 || level === 47 ? 7.3 : 1.7);
        if (level === 47) step(27);
        const room = risa ? 'risa' : boardInLift ? 'lift' : journey?.visit.id;
        return [state.level, state.score, state.tries, room, state.transitioning];
      }
    }
    throw Error('Stuck on level ' + level + ' after ' + state.levelHits + ' hits');
  }
  function checkStruggle() {
    state.mode = 'timed';
    state.timeRemaining = 40;
    const start = clock.elapsedTime;
    for (const time of [10, 16, 19.1, 21.79, 24.03, 25.4, 25.6, 26.6, 27.4]) {
      step(time - journey.time);
      beginCharge();
      if (journey.live || state.charging || state.targets.length || state.discs.length ||
          state.timeRemaining !== 40 || start !== clock.elapsedTime)
        throw Error('Play started before the two-second upward glance finished');
    }
    step(.4);
    if (!journey.live || journey.time >= 28 || state.timeRemaining >= 40)
      throw Error('Play must start during the upward glance');
    step(3);
    if (!state.activeDisc || journey.time !== 28) throw Error('Missing play at ceiling');
    step(7);
    if (!state.playing || ui.burst.classList.contains('active')) throw Error('Bridge ended automatically');
  }
  function checkTimedVisits() {
    state.mode = 'timed';
    for (const level of [13, 25, 37, 48]) {
      state.timeRemaining = 15;
      state.level = level;
      changeWearer(visitForLevel(level));
      step(2);
      const walk = level === 37;
      if (journey.live !== walk || (state.timeRemaining < 15) !== walk)
        throw Error('Wrong timed start at level ' + level);
      if (walk && (state.targets.length !== 3 || state.discs.length !== 3))
        throw Error('Missing live board at level ' + level);
      const remaining = state.timeRemaining;
      skipVisit();
      if (state.transitioning || !journey.live || journey.time !== journey.visit.stop ||
          remaining !== state.timeRemaining) throw Error('Skip changed the timer at level ' + level);
      step(1);
      if (state.timeRemaining >= remaining) throw Error('Timer did not resume at level ' + level);
    }
  }
  window.game = { state, step, shot, enterLift, clearLevel, checkStruggle, checkTimedVisits, setSettingsOpen };
}

async function checkGame(page, url) {
  await page.addInitScript(() => {
    if (localStorage.length) return;
    localStorage.setItem('ktarian-field-settings-v1', 'null');
    localStorage.setItem('ktarian-high-scores-v1', '[null,{"level":3,"score":1790}]');
    localStorage.setItem('ktarian-timed-high-scores-v1', '{invalid');
  });
  await page.goto(url);
  await page.waitForFunction(() => !!window.game);
  await page.reload();
  await page.waitForFunction(() => !!window.game);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ktarian-high-scores-v1'))),
    [{ level: 3, score: 179 }], 'score conversion must run just once');

  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'startButton');
  await page.keyboard.type('47');
  await page.evaluate(() => game.step(9));
  await page.mouse.move(420, 320);
  await page.mouse.down();
  await page.keyboard.press('Space');
  assert.deepEqual(await page.evaluate(() => {
    const canvas = document.querySelector('#stage canvas');
    for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
      canvas.dispatchEvent(new PointerEvent(type, { pointerId: 999, button: 0 }));
    }
    return [game.state.charging, game.state.flights.length];
  }), [true, 0], 'only the original pointer can release a held shot');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.mouse.up();
  assert.deepEqual(await page.evaluate(() => [game.state.charging, game.state.flights.length]),
    [false, 0], 'losing focus cancels the shot');

  await page.evaluate(() => game.setSettingsOpen(true));
  await page.keyboard.type('47');
  assert.equal(await page.evaluate(() => !!game.state.liftTransition), false);
  await page.evaluate(() => {
    game.setSettingsOpen(false);
    game.shot();
    game.step(1.4);
    game.shot(game.state.targets[0]);
    game.step(.4);
  });
  await page.keyboard.type('47');
  assert.deepEqual(await page.evaluate(() => {
    game.step(10);
    const s = game.state;
    return [s.levelHits, s.tries, s.score, s.targets.length, s.discs.length];
  }), [1, 2, 470, 3, 3], 'a pending replacement and a flight survive the shortcut');

  await page.evaluate(() => {
    game.enterLift(true);
    game.shot(game.state.targets[0]);
    game.step(.45);
  });
  await page.keyboard.type('47');
  assert.deepEqual(await page.evaluate(() => {
    game.step(12);
    const s = game.state;
    return [s.level, s.levelHits, s.score, s.transitioning, s.targets.length, s.discs.length];
  }), [48, 0, 1645, true, 0, 0], 'the last flight clears the level once and the bridge opens without a board');
  await page.evaluate(() => game.checkStruggle());
  await page.evaluate(() => game.checkTimedVisits());

  for (const mode of ['classic', 'timed']) {
    const result = await page.evaluate(mode => {
      game.enterLift();
      const s = game.state;
      s.mode = mode;
      s.timeRemaining = 4;
      s.tries = 1;
      game.shot();
      game.shot();
      game.step(1.7);
      const remaining = mode === 'classic' ? s.tries : s.timeRemaining;
      game.step(1);
      return [remaining, s.playing, s.flights.length, s.score];
    }, mode);
    assert.deepEqual(result, [0, false, 0, 0], mode + ' simultaneous final misses');
  }
  await page.click('#homeButton');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#startButton');
  assert.equal(await page.isVisible('#actionConfirm'), false, 'exit returns to the title');
  console.log('Passed storage, input, lift shortcut, timed visits, skips, struggle, game-over and exit checks.');

  if (process.argv.includes('--playthrough')) {
    await page.click('#startButton');
    await page.click('#skipIntro');
    await page.evaluate(() => game.step(2.6));
    let score = 0;
    for (let level = 1; level <= 48; level++) {
      score += 10 * level * level + 25 * level;
      const room = level < 12 ? 'risa' : level < 24 ? 'quarters' : level < 36 ? 'office'
        : level < 46 ? 'lounge' : level === 46 ? 'lift' : 'bridge';
      assert.deepEqual(await page.evaluate(() => game.clearLevel()),
        [level + 1, score, 3, room, false], 'after level ' + level);
    }
    console.log('Reached level 49 with ' + score + ' points.');
    const loss = await page.evaluate(() => {
      game.state.tries = 1;
      game.shot();
      game.step(4);
      return [game.state.tries,game.state.playing,game.state.flights.length,
        document.querySelector('#opticalBurst').classList.contains('active')];
    });
    assert.deepEqual(loss,[0,false,0,true],'last bridge miss starts the optical exit');
    await page.waitForSelector('#endOverlay');
    await page.click('#homeButton');
    await page.waitForSelector('#startButton');
    assert.equal(await page.evaluate(() => document.body.inert), false);
    console.log('Bridge loss triggered the optical burst and returned to the score screen.');
  }
}

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = '    animate();\n    if (gameLayer)';
assert.ok(source.includes(start), 'Cannot locate the animation loop');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const dir = mkdtempSync(join(tmpdir(), 'ktarian-check-'));
const file = join(dir, 'game.html');
try {
  writeFileSync(file, source.replace(start, () => '(' + installChecks + ')();\n    if (gameLayer)'));
  const page = await browser.newPage({ offline: true, viewport: { width: 840, height: 600 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await checkGame(page, pathToFileURL(file).href);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  unlinkSync(file);
  rmdirSync(dir);
}
