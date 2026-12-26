import { deck, hullAxis, leftEnd, bathStart, lights } from './plan.mjs';

import { makeSceneStudio } from '../scene-lab/studio.mjs';

export function makeStudio(T) {
  // Fixed materials share a shader variant. Soften the wall junctions and
  // reflect the broad ceiling panels in glass, metal and the glazed ceramics.
  const light={value:lights.light[4]/100},cove={value:lights.cove[4]/100};
  // Generate the floor-edge shading from the same partitions and bevels
  // as the mesh, including the two slopes either side of the main entry.
  const edges=[leftEnd,...deck.bays.map(b=>b.right)];
  const wallDistance=edges.map(x=>'abs(cp.x-('+x.toFixed(4)+'))').reduce((a,b)=>'min('+a+','+b+')');
  const inboard=deck.inside.slice(1).reduce((code,[x,z],i)=>{
    const [prev,start]=deck.inside[i];
    if(start===z)return code;
    if(prev===x)return code+'+('+(z-start).toFixed(4)+')*step('+x.toFixed(4)+',cp.x)';
    return code+'+('+ (z-start).toFixed(4)+')*smoothRamp('+prev.toFixed(4)+','+x.toFixed(4)+',cp.x)';
  },deck.inside[0][1].toFixed(4));
  function finish(shader) {
    shader.uniforms.cabinLevel=light;
    shader.uniforms.coveLevel=cove;
    shader.uniforms.rake={value:deck.rake};
    shader.vertexShader='varying vec3 cabinPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\ncabinPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 cabinPoint; uniform float cabinLevel, coveLevel, rake;\n'+
      'float smoothRamp(float a,float b,float t){return clamp((t-a)/(b-a),0.,1.);}\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 cp=cabinPoint;
      float hull=-3.51+pow(abs(cp.x-${hullAxis}),2.)/124.+rake*max(0.,cp.y-${deck.sill});
      float span=${wallDistance};
      float backWall=${inboard};
      float joint=min(span,min(abs(cp.z-hull),abs(cp.z-backWall)));
      float floorY=min(abs(cp.y),abs(${deck.height}-cp.y));
      float ao=length(vec2(joint,floorY));
      outgoingLight *= (.60+.4*smoothstep(.0,.52,ao))*(.75+.25*smoothstep(0.,.27,floorY+.071));
      if(cp.z < -1.16 && cp.x<${bathStart}) {
        float d=abs(cp.z-hull)/rake;
        float height=max(0.,cp.y-${deck.sill});
        float throwLight=exp(-2.56*d-1.72*height)*smoothstep(.38,.8,cp.y);
        float corner=exp(-1.9*span-1.54*abs(cp.y-1.12))*smoothstep(1.28,2.36,-cp.z);
        float bounce=exp(-1.6*abs(d-.57)-1.74*abs(cp.y-.96));
        vec3 tint=cp.x<${deck.bays[2].left}?vec3(1.,.25,.17):cp.x<${deck.bays[2].right}?vec3(1.,.73,.36):vec3(.32,.53,1.);
        vec3 reflectedCove=tint*(throwLight*.96+corner*1.26)+vec3(1.,.8,.54)*bounce*.82;
        outgoingLight+=diffuse*coveLevel*reflectedCove*smoothstep(1.16,1.66,-cp.z);
      }
      vec3 eye=normalize(vViewPosition);
      float grazing=1.-clamp(dot(eye,normal),0.,1.);
      if(roughness>.85) {
        // Fibres catch a soft highlight across the rolled edges of cushions.
        outgoingLight+=sqrt(diffuse)*cabinLevel*.088*grazing*grazing;
      } else if(roughness<.54) {
        vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float edge=grazing*grazing*grazing;
        float sky=smoothstep(.42,.85,r.y);
        float band=exp(-25.*abs(abs(r.y)-.52))+.7*exp(-38.*abs(r.y-.8));
        vec3 env=vec3(1.,.8,.68)*(.09+.45*sky+1.14*band)+vec3(.28,.45,.66)*abs(r.z);
        float strip=exp(-130.*pow(abs(abs(r.x)-.62),2.))*smoothstep(-.3,.55,r.y);
        env+=vec3(.67,.78,1.)*strip*(.35+metalness);
        outgoingLight+=env*(.55-roughness)*(.15+1.16*metalness+.94*edge)*cabinLevel;
      }
      #include <opaque_fragment>`);
  }
  return {...makeSceneStudio(T,finish),light,cove};
}
