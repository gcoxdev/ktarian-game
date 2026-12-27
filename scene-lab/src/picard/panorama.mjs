// Approximate positions and centre bearings in the order of the five stills.
// These survey positions are independent of the playable eye height.
export const surveys=[
  [[.316,1.49,-2.1],179],
  [[-.789,1.49,-.288],143],
  [[1.015,1.49,-.51],206.4],
  [[1.63,1.49,.77],272.6],
  [[0,1.22,1.34],16.8]
];
const aspect=2496/768;
export function panoramaRay(index,x,y,ratio,points=surveys){
  const u=(x-.5)*Math.max(1,ratio/aspect),v=(.5-y)*Math.max(1,aspect/ratio);
  if(Math.abs(u)>.5||Math.abs(v)>.5)return null;
  return {eye:[...points[index][0]],yaw:points[index][1]+360*u,
    pitch:Math.atan(v*2*Math.PI/aspect)*180/Math.PI,fov:62};
}

// Render at the survey point once in all directions, then sample the cube
// along a cylinder. Letterboxing preserves the angle scale of the originals.
export function makePanorama(T){
  const cube=new T.WebGLCubeRenderTarget(512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const capture=new T.CubeCamera(.009,35,cube);
  const material=new T.ShaderMaterial({
    uniforms:{picture:{value:cube.texture},heading:{value:0},scale:{value:new T.Vector2()}},
    vertexShader:`
      varying vec2 uvScreen;
      void main(){
        uvScreen=uv-.5;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 uvScreen;
      uniform samplerCube picture;
      uniform float heading;
      uniform vec2 scale;
      void main(){
        vec2 p=uvScreen*scale;
        if(max(abs(p.x),abs(p.y))>.5)discard;
        float a=heading+6.2831853*p.x;
        vec3 ray=vec3(sin(a),p.y*6.2831853/${aspect},-cos(a));
        gl_FragColor=textureCube(picture,ray);
        #include <colorspace_fragment>
      }`
  });
  const scene=new T.Scene(),camera=new T.Camera();
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;scene.add(quad);
  return (renderer,room,index,ratio,points=surveys)=>{
    const [eye,yaw]=points[index];
    capture.position.set(...eye);
    capture.update(renderer,room);
    material.uniforms.heading.value=yaw*Math.PI/180;
    material.uniforms.scale.value.set(Math.max(1,ratio/aspect),Math.max(1,aspect/ratio));
    renderer.render(scene,camera);
  };
}
