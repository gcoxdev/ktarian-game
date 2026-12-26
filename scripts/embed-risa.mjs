// Build the standalone workspace from local modules and the game's vendored
// dependencies. The lab uses the same Risa assets and camera path as the game.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inlineModules, risaModules } from './embed.mjs';

const file = name => new URL('../' + name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');

export function buildRisaLab() {
  const bundled = read('index.html');
  function section(name) {
    const a = '<!-- BEGIN embedded ' + name + ' -->';
    const b = '<!-- END embedded ' + name + ' -->';
    const start = bundled.indexOf(a), end = bundled.indexOf(b);
    if (start < 0 || end < start) throw new Error('Missing embedded ' + name);
    return bundled.slice(start + a.length, end);
  }
  const modules = [...risaModules,'lab.mjs'];
  // Package the existing playable game as an optional srcdoc. Share the
  // vendored Three.js instance and keep the two documents' controls separate.
  const game = bundled.replace('<html lang="en">', '<html lang="en" data-game-layer>')
    .replace(section('Three.js'), '<script>var THREE=parent.THREE;</script>')
    .replace(section('icons'), '');
  const inserts = {
    game: JSON.stringify(game).replaceAll('<','\\u003c'),
    fonts: section('fonts').replace(/^.*Ktarian Turbolift Label.*$/m, ''),
    three: section('Three.js'), code: inlineModules(modules, 'risa/')
  };
  return read('risa/lab.html').replace(/<!-- (fonts|three|code|game) -->/g, (_,key) => inserts[key].trimEnd());
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(file('risa-lab.html'), buildRisaLab());
