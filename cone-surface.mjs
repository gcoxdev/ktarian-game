import { spineSegments } from './cone-motion.mjs';

// Both sides use the same longitudinal coordinate, including the two rows
// that turn the shell over at the mouth. Offset and lighting meet at the lip.
export function makeConeSurface(THREE, uniforms, inner = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    defines: inner ? { THROAT: 1 } : {},
    extensions: { derivatives: true },
    vertexShader: `
      attribute vec4 finish, toFinish;
      attribute vec3 centerPosition;
      attribute vec3 bentPosition, bentCenterPosition, bentNormal;
      attribute vec3 toPosition, toNormal, toCenterPosition;
      attribute vec3 toBentPosition, toBentNormal, toBentCenterPosition;
      uniform float morph;
      uniform vec3 swallow;
      uniform float shapeTime, straighten, closing, bendMix, apertureExpansion, waves;
      const int N = ${spineSegments};
      uniform vec2 spine[N + 1];
      varying vec3 vWorldPosition, vView, vNormalView;
      varying vec2 vWall;
      varying float vRipple, vSwell, vFacing;

      vec2 centerOffset(float v) {
        float at = v * float(N);
        int i = min(int(at), N - 1);
        float t = at - float(i);
        vec2 a = spine[max(i - 1, 0)], b = spine[i];
        vec2 c = spine[i + 1], d = spine[min(i + 2, N)];
        return b + .5*t*((c-a) + t*((2.*a-5.*b+4.*c-d) + t*(3.*(b-c)+d-a)));
      }
      void main() {
        float v = uv.y;
        vWall = uv;
        vec3 p = mix(mix(position, bentPosition, bendMix),
                     mix(toPosition, toBentPosition, bendMix), morph);
        vec3 center = mix(mix(centerPosition, bentCenterPosition, bendMix),
                          mix(toCenterPosition, toBentCenterPosition, bendMix), morph);
        // Rings of expansion overtake one another. Varying their phase around
        // the circumference keeps the swell asymmetric without spinning the tube.
        float a = uv.x * 6.2831853;
        float front = 15.5*v - 4.9*shapeTime + .85*sin(2.*a + 4.*v + .7*shapeTime);
        float swell = sin(front) + .42*sin(1.65*front + cos(3.*a + shapeTime));
        float envelope = smoothstep(.0, .22, v) * (1. - smoothstep(.76, 1., v));
        vRipple = waves * envelope * (.115*swell + .06*sin(2.*a + 5.*v - 2.*shapeTime));
        p += (p-center) * (apertureExpansion*smoothstep(.68, 1., v) + vRipple);
        // Paired inner and outer rings share the same moving swell. Taper
        // it to zero at the rim and foot so the opening stays registered.
        vec4 ring = mix(finish, toFinish, morph);
        vec3 axis = vec3(cos(a), 0., -sin(a));
        float dist = (v - swallow.y) / .127;
        vSwell = swallow.x * exp(-dist*dist) * smoothstep(.0,.16,v) * (1.-smoothstep(.76,1.,v));
        float bulge = .25 * swallow.z * vSwell;
        p += (p-center) * (bulge / max(length(p-center), .0001));
        p.xz += centerOffset(v) * (1. - closing);
        float width = mix(ring.x, ring.w, swallow.x) + bulge;
        vec3 straight = vec3(0., v * 2.5, 0.) + axis * width;
        vec3 closed = vec3(0., ring.y, 0.) + axis * ring.z;
        p = mix(p, straight, straighten) + (closed - straight) * closing;
        vec3 n = mix(mix(normal, bentNormal, bendMix), mix(toNormal, toBentNormal, bendMix), morph);
        vNormalView = normalize(normalMatrix * n);
        vWorldPosition = (modelMatrix * vec4(p, 1.)).xyz;
        vView = (modelViewMatrix * vec4(p, 1.)).xyz;
        vFacing = abs(dot(normalize(normalMatrix * axis), normalize(vView)));
        gl_Position = projectionMatrix * vec4(vView, 1.);
      }
    `,
    fragmentShader: `
      uniform float time, pulse, flow, flowOffset, impact, straighten, shade;
      uniform vec3 swallow;
      uniform vec4 gridPlane;
      uniform vec3 lightDirection;
      varying vec3 vWorldPosition, vView, vNormalView;
      varying vec2 vWall;
      varying float vRipple, vSwell, vFacing;

      float hash(vec3 p) {
        p = fract(p * .3183099 + vec3(.17, .13, .11));
        p *= 17.;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise3(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(
          mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      float whiteFlow(float v) {
        // Both walls share a seamless field. The ordinary wash can reverse.
        float a = 6.2831853*vWall.x;
        float height = v - flowOffset;
        vec3 q = vec3(vec2(cos(a), sin(a)) * (.55 + 1.6*v), 5.2*height);
        float cloud = noise3(q + .58*noise3(q*1.7 + vec3(.3*time, 2., 0.)));
        float fleck = noise3(q*3.9 + vec3(2., .19*time, 4.));
        float wash = smoothstep(.46 - .16*impact, .81 - .14*impact, .76*cloud + .24*fleck);
        float surge = smoothstep(-.42, .94, sin(height*4.65) + .34*sin(height*8.2+.6));
        // Keep the hit wash visible on the closed, retreating tube.
        float idle = flow * (.1 + .95*surge) * (1. - straighten);
        return min(1., (idle + impact * 1.18) * wash * smoothstep(0., .12, v));
      }
      void main() {
        vec3 face = normalize(cross(dFdx(vView), dFdy(vView)));
        if (dot(vWorldPosition, gridPlane.xyz) + gridPlane.w < 0.) discard;
        vec3 normal = normalize(vNormalView);
        float diffuse = mix(abs(dot(normal, lightDirection)), abs(dot(face, lightDirection)), .44);
        float v = vWall.y;
        #ifdef THROAT
          vec3 color = mix(vec3(.075,.042,.19), vec3(.50,.39,.87), smoothstep(.53,1.,v));
          color *= .27 + diffuse*.77 + abs(normal.z)*.09;
        #else
          vec3 color = mix(vec3(.29,.20,.66), vec3(.57,.43,.91), v);
          color *= .27 + diffuse*.81;
          color += vec3(.16,.14,.24)*pow(diffuse, 3.);
        #endif
        color *= 1. + vRipple*.65*(1. - straighten);
        // Indigo keeps a narrow blue glint on the lit side and a deep
        // shadow in the throat. White surface flow and hits stay independent.
        vec3 indigo = color * vec3(.39, .47, .91) * (.40 + .62*diffuse);
        indigo += vec3(.019,.034,.15) * pow(diffuse, 5.);
        // Retain some violet in the darkest blue so the unlit stem stays visible.
        color = mix(color, indigo, .80 * shade);
        float white = whiteFlow(v);
        color = mix(color, vec3(.87,.82,1.), .69*pulse);
        color = mix(color, vec3(.96,.97,1.), .68*vSwell*(.45+.55*diffuse));
        color = mix(color, vec3(.98,.975,1.), white*(.63+.36*diffuse));
        // Leave a blue edge around the hot centre of a flared swallow.
        float facing = mix(abs(dot(face,normalize(vView))), vFacing, .88);
        float edge = 1. - smoothstep(.04, .92, facing);
        color *= mix(vec3(1.),vec3(.31,.36,.85),edge * swallow.x);
        gl_FragColor = vec4(color, 1.);
      }
    `
  });
}
