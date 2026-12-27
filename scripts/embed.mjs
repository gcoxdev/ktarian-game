// Update the marked parts of the playable HTML in place. No build at startup.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateConeConfig } from '../scene-lab/src/cones/cone-config.mjs';
import { readSceneSource } from './scene-lab.mjs';

const base64 = file => readFileSync(new URL('../' + file, import.meta.url)).toString('base64');
export const risaModules = ['settings.mjs','opening.mjs','materials.mjs','terrace.mjs','table.mjs','room.mjs','headset.mjs','views.mjs'];

function replaceSection(text, start, end, contents) {
  const left = text.indexOf(start);
  const right = text.indexOf(end, left + start.length);
  if (left < 0 || right < 0) throw new Error('Missing embed markers for ' + start);
  return text.slice(0, left + start.length) + '\n' + contents + '\n' + text.slice(right);
}

export function embedSources(html) {
  html = embedIcons(html);
  const config = JSON.parse(readSceneSource('cones/cone-types.json'));
  const { errors } = validateConeConfig(config);
  if (errors.length) throw new Error(errors.join('\n'));
  html = replaceSection(html, '<script id="cone-config" type="application/json">', '  </script>',
    JSON.stringify(config, null, 2).replaceAll('<', '\\u003c'));
  html = replaceSection(html, '/* BEGIN walkthrough styles */','    /* END walkthrough styles */',readSceneSource('story/review.css').trimEnd());
  html = replaceSection(html, '<!-- BEGIN walkthrough controls -->','  <!-- END walkthrough controls -->',readSceneSource('story/review.html').trimEnd());

  // Combine our small ES modules into the inline module. Local browser imports
  // would trigger CORS restrictions on file URLs. Keep their exports testable.
  const cones = ['cone-config.mjs', 'cone-motion.mjs', 'cone-morph.mjs', 'cone-wall.mjs', 'cone-surface.mjs', 'cone-lab.mjs'];
  const code = [
    inlineModules(['game-support.mjs']),
    inlineModules(cones, 'cones/', ['../game-support.mjs']),
    inlineModules(['turbolift.mjs'], 'turbolift/', ['../game-support.mjs']),
    inlineModules([...risaModules,'playback.mjs'], 'risa/'),
    storySources()
  ].join('\n\n');
  return replaceSection(html, '// BEGIN embedded modules (scripts/embed.mjs)',
    '    // END embedded modules', code.replace(/^(.+)$/gm, '    $1'));
}

// Each lab has its own plan, palette and camera names. Keep those names
// local when the three workspaces share a single renderer in the game.
function storySources(){
  const studio='../studio.mjs',headset='../risa/headset.mjs';
  function scope(directory,files,names,shared=[]){
    const body=inlineModules(files,directory+'/',shared).replace(/^export /gm,'');
    const keys=names.split(',').map(name=>name.split(':')[0]).join(',');
    return 'const {'+keys+'}=(()=>{\n'+body+'\nreturn {'+names+'};\n})();';
  }
  const plan=scope('crusher',['plan.mjs','studio.mjs','bathroom.mjs','interior.mjs','furnishings.mjs'],
    'makeStudio,buildCabin,furnishCabin,deskChair',[studio]);
  const ship=scope('picard',['plan.mjs','bridge-plan.mjs','displays.mjs','stations.mjs','vault.mjs','bridge.mjs','decor.mjs','shell.mjs','room.mjs'],
    'makeReadyRoom,pickupPose,officeTime:duration,officeShots:chapters,bridgeFloor,toOffice,bridgeBearing,liftLobby,commandZ',[studio,headset]);
  const lounge=scope('ten-forward',['plan.mjs','bar.mjs','seating.mjs','room.mjs'],
    'makeLounge,loungeFloor:deck,doorLight,chessSeat,dining',[studio]);
  const story=scope('story',['sequence.mjs','playback.mjs','review.mjs'],
    'visits,visitForLevel,createVisitPlayback,entryBlink,exitBlink,struggle,paintEyes,createReview',
    [headset,'../risa/settings.mjs','../risa/opening.mjs','../risa/views.mjs','../turbolift/turbolift.mjs',
      '../crusher/studio.mjs','../crusher/plan.mjs','../crusher/interior.mjs','../crusher/furnishings.mjs',
      '../picard/plan.mjs','../picard/bridge-plan.mjs','../picard/room.mjs','../ten-forward/plan.mjs',
      '../ten-forward/room.mjs','../game-support.mjs']);
  return [inlineModules(['studio.mjs']),plan,ship,lounge,story].join('\n\n');
}

export function inlineModules(modules, directory = '', shared = []) {
  return modules.map(file => {
    const source = readSceneSource(directory + file).replace(/^import .* from '(\.\.?\/.*)';\n/gm, (line, path) => {
      const name = path.replace(/^\.\//, '');
      if (!modules.includes(name) && !shared.includes(name)) throw new Error('Unknown module ' + name);
      return '';
    });
    if (/<\/script/i.test(source)) throw new Error('Unsafe script end in ' + file);
    return '// ' + file + '\n' + source.trim();
  }).join('\n\n');
}

// Update project icons even when the vendored libraries stay unchanged.
function embedIcons(html) {
  return replaceSection(html, '<!-- BEGIN embedded icons -->', '  <!-- END embedded icons -->', [
    `  <link rel="icon" href="data:image/x-icon;base64,${base64('favicon.ico')}" sizes="16x16 32x32 48x48">`,
    `  <link rel="icon" href="data:image/svg+xml;base64,${base64('favicon.svg')}" type="image/svg+xml" sizes="any">`,
    `  <link rel="apple-touch-icon" href="data:image/png;base64,${base64('apple-touch-icon.png')}">`
  ].join('\n'));
}

// Optional, only for refreshing the bundled libraries and fonts.
async function embedAssets(html, directory) {
  const root = resolve(directory, 'node_modules');
  const asset = path => readFileSync(resolve(root, path));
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
  const label = base64('scene-lab/assets/Helvetica Ultra Compressed/Helvetica Ultra Compressed.otf');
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
  const game = new URL('../index.html', import.meta.url);
  let html = embedSources(readFileSync(game, 'utf8'));
  if (process.argv[2]) html = await embedAssets(html, process.argv[2]);
  writeFileSync(game, html);
}
