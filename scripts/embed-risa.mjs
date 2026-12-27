// Build the standalone workspace from local modules and the game's vendored
// dependencies. The lab uses the same Risa assets and camera path as the game.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readSceneSource, sceneLabAssets, gameSource } from './scene-lab.mjs';
import { inlineModules, risaModules } from './embed.mjs';

const file = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');

export function buildRisaLab() {
  const bundled = read('index.html');
  const assets = sceneLabAssets(bundled);
  const modules = [...risaModules,'lab.mjs'];
  const inserts = {
    ...assets, game: gameSource(bundled, assets), code: inlineModules(modules, 'risa/')
  };
  return readSceneSource('risa/lab.html').replace(/<!-- (styles|fonts|three|code|game) -->/g, (_,key) => inserts[key].trimEnd());
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(file('scene-lab/risa-lab.html'), buildRisaLab());
