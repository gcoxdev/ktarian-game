// Reuse the local libraries in the playable file for offline workspaces.
import { readFileSync } from 'node:fs';

export function sceneLabAssets(bundled, withDoorLabels=false) {
  function section(name) {
    const a = '<!-- BEGIN embedded ' + name + ' -->';
    const b = '<!-- END embedded ' + name + ' -->';
    const start = bundled.indexOf(a), end = bundled.indexOf(b);
    if (start < 0 || end < start) throw new Error('Missing embedded ' + name);
    return bundled.slice(start + a.length, end);
  }
  return {
    styles: readFileSync(new URL('../scene-lab/workspace.css', import.meta.url),'utf8'),
    fonts: withDoorLabels ? section('fonts') : section('fonts').replace(/^.*Ktarian Turbolift Label.*$/m, ''),
    three: section('Three.js'),
    icons: section('icons')
  };
}

// Give the board its own document and controls, sharing the vendored Three.js.
export function gameSource(bundled, { three, icons }) {
  const game = bundled.replace('<html lang="en">', '<html lang="en" data-game-layer>')
    .replace(three, '<script>var THREE=parent.THREE;</script>')
    .replace(icons, '');
  return JSON.stringify(game).replaceAll('<','\\u003c');
}
