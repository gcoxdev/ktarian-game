// Build a self-contained workspace with the same headset as the game.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inlineModules } from './embed.mjs';
import { sceneLabAssets, gameSource } from './scene-lab.mjs';

const file = name => new URL('../'+name, import.meta.url);
export function buildPicardLab() {
  const modules=['../scene-lab/studio.mjs','../risa/headset.mjs','plan.mjs','bridge-plan.mjs','displays.mjs','stations.mjs','vault.mjs','bridge.mjs','decor.mjs','shell.mjs','room.mjs','panorama.mjs','lab.mjs'];
  const bundled=readFileSync(file('index.html'),'utf8');
  const assets=sceneLabAssets(bundled,true);
  const contents={
    ...assets,game:gameSource(bundled,assets),
    code:inlineModules(modules,'picard/')
  };
  return readFileSync(file('picard/lab.html'),'utf8')
    .replace(/<!-- (styles|fonts|three|code|game) -->/g, (_,key)=>contents[key].trimEnd());
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  writeFileSync(file('scene-lab/picard-lab.html'),buildPicardLab());
