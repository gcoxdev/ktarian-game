// Build the standalone walk-through from the editable quarters sources.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { inlineModules } from './embed.mjs';
import { readSceneSource, sceneLabAssets } from './scene-lab.mjs';

const file = name => new URL('../'+name, import.meta.url);
export function buildCrusherLab() {
  const modules=['../studio.mjs','plan.mjs','studio.mjs','bathroom.mjs','interior.mjs','furnishings.mjs','lab.mjs'];
  const contents={
    ...sceneLabAssets(readFileSync(file('index.html'),'utf8')),
    code:inlineModules(modules,'crusher/')
  };
  return readSceneSource('crusher/lab.html')
    .replace(/<!-- (styles|fonts|three|code) -->/g, (_,key)=>contents[key].trimEnd());
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  writeFileSync(file('scene-lab/crusher-lab.html'),buildCrusherLab());
