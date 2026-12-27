import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { makeSceneStudio } from '../scene-lab/src/studio.mjs';

export async function geometryStudio(){
  // Build the real meshes before batching. Texture pixels have no bearing
  // on the distances, so keep the canvas stub local to the studio.
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const three=html.match(/<!-- BEGIN embedded Three.js -->\s*<script>([\s\S]+?)<\/script>/)[1];
  const ctx={
    getImageData:()=>({data:new Uint8ClampedArray(0)}),putImageData(){},
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},roundRect(){},fill(){}
  };
  const document={createElement:()=>({getContext:()=>ctx})};
  return new Script(three+'\n('+makeSceneStudio+')(THREE)').runInNewContext({document});
}
