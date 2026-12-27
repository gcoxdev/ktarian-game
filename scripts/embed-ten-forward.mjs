// Package the lounge, its practice board and local dependencies for file://.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inlineModules } from './embed.mjs';
import { sceneLabAssets, gameSource } from './scene-lab.mjs';

const file=name=>new URL('../'+name,import.meta.url);
export function buildTenForwardLab(){
  const modules=['../scene-lab/studio.mjs','../picard/panorama.mjs','plan.mjs','bar.mjs','seating.mjs','room.mjs','lab.mjs'];
  const bundled=readFileSync(file('index.html'),'utf8');
  const assets=sceneLabAssets(bundled);
  const contents={...assets,game:gameSource(bundled,assets),code:inlineModules(modules,'ten-forward/')};
  return readFileSync(file('ten-forward/lab.html'),'utf8')
    .replace(/<!-- (styles|fonts|three|code|game) -->/g,(_,key)=>contents[key].trimEnd());
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  writeFileSync(file('scene-lab/ten-forward-lab.html'),buildTenForwardLab());
