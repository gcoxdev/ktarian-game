// Update the marked parts of the playable HTML in place. No build at startup.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateConeConfig } from '../cone-config.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
export const risaModules = ['settings.mjs','opening.mjs','materials.mjs','terrace.mjs','room.mjs','headset.mjs','views.mjs'];

function replaceSection(text, start, end, contents) {
  const left = text.indexOf(start);
  const right = text.indexOf(end, left + start.length);
  if (left < 0 || right < 0) throw new Error('Missing embed markers for ' + start);
  return text.slice(0, left + start.length) + '\n' + contents + '\n' + text.slice(right);
}

export function embedSources(html) {
  const config = JSON.parse(read('cone-types.json'));
  const { errors } = validateConeConfig(config);
  if (errors.length) throw new Error(errors.join('\n'));
  html = replaceSection(html, '<script id="cone-config" type="application/json">', '  </script>',
    JSON.stringify(config, null, 2).replaceAll('<', '\\u003c'));

  // Combine our small ES modules into the inline module. Local browser imports
  // would trigger CORS restrictions on file URLs. Keep their exports testable.
  const modules = ['game-support.mjs', 'cone-config.mjs', 'cone-motion.mjs', 'cone-morph.mjs', 'cone-surface.mjs', 'cone-lab.mjs', 'turbolift.mjs'];
  const code = inlineModules(modules) + '\n\n' +
    inlineModules([...risaModules,'playback.mjs'], 'risa/');
  return replaceSection(html, '// BEGIN embedded modules (scripts/embed.mjs)',
    '    // END embedded modules', code.replace(/^(.+)$/gm, '    $1'));
}

export function inlineModules(modules, directory = '') {
  return modules.map(file => {
    const source = read(directory + file).replace(/^import .* from '(\.\.?\/.*)';\n/gm, (line, path) => {
      const name = path.replace(/^\.\//, '');
      if (!modules.includes(name)) throw new Error('Unknown module ' + name);
      return '';
    });
    if (/<\/script/i.test(source)) throw new Error('Unsafe script end in ' + file);
    return '// ' + file + '\n' + source.trim();
  }).join('\n\n');
}

// Optional, only for refreshing the bundled libraries and fonts.
async function embedAssets(html, directory) {
  const root = resolve(directory, 'node_modules');
  const asset = path => readFileSync(resolve(root, path));
  const base64 = file => readFileSync(new URL('../' + file, import.meta.url)).toString('base64');
  html = replaceSection(html, '<!-- BEGIN embedded icons -->', '  <!-- END embedded icons -->', [
    `  <link rel="icon" href="data:image/x-icon;base64,${base64('favicon.ico')}" sizes="16x16 32x32 48x48">`,
    `  <link rel="icon" href="data:image/svg+xml;base64,${base64('favicon.svg')}" type="image/svg+xml" sizes="any">`,
    `  <link rel="apple-touch-icon" href="data:image/png;base64,${base64('apple-touch-icon.png')}">`
  ].join('\n'));
  const { build } = await import(pathToFileURL(resolve(root, 'esbuild/lib/main.js')));
  const three = await build({
    entryPoints: [resolve(root, 'three/build/three.module.js')],
    bundle: true, format: 'iife', globalName: 'THREE', write: false, minify: true,
    supported: { 'template-literal': false }
  });
  const fonts = [];
  for (const [name, weights] of [['Michroma', [400]], ['Rajdhani', [400, 500, 600, 700]]]) {
    const id = name.toLowerCase();
    for (const weight of weights) {
      const data = asset(`@fontsource/${id}/files/${id}-latin-${weight}-normal.woff2`);
      fonts.push(`    @font-face { font-family: "${name}"; font-weight: ${weight}; src: url(data:font/woff2;base64,${data.toString('base64')}) format("woff2"); }`);
    }
  }
  const label = base64('assets/Helvetica Ultra Compressed/Helvetica Ultra Compressed.otf');
  fonts.push(`    @font-face { font-family: "Ktarian Turbolift Label"; src: url(data:font/otf;base64,${label}) format("opentype"); }`);
  html = replaceSection(html, '<!-- BEGIN embedded fonts -->', '  <!-- END embedded fonts -->',
    '  <style>\n' + fonts.join('\n') + '\n  </style>');
  const licenses = [
    asset('three/LICENSE'),
    asset('@fontsource/rajdhani/LICENSE').toString().split('\n')[0],
    asset('@fontsource/michroma/LICENSE')
  ].join('\n').trim();
  return replaceSection(html, '<!-- BEGIN embedded Three.js -->', '  <!-- END embedded Three.js -->',
    '  <script>\n/*\n' + licenses + '\n*/\n' + three.outputFiles[0].text.trim() + '\n  </script>');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let html = embedSources(read('index.html'));
  if (process.argv[2]) html = await embedAssets(html, process.argv[2]);
  writeFileSync(new URL('../index.html', import.meta.url), html);
}
