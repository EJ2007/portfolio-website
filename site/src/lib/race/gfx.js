// Shared look: textures, the uniforms every surface reads, soft two-level sunlight, and the surface patcher.
import * as THREE from "three";
export const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ── quality ── */
export const TIERS = {
  ultra: {
    name: "Ultra",
    people: 90,
    dpr: 1.5,
    msaa: 4,
    near: 4096,
    far: 4096,
    lod0: 46,
    lod1: 175,
    grass: 62,
    planar: 0.6,
    planarDry: true,
    cube: 256,
    shafts: true,
    taa: true,
    ao: true,
    dof: true,
    crowd: 1,
    trees: 1,
    car: 1.25,
    blades: 1,
  },
  high: {
    name: "High",
    people: 55,
    dpr: 1.25,
    msaa: 4,
    near: 2048,
    far: 2048,
    lod0: 26,
    lod1: 95,
    grass: 46,
    planar: 0.5,
    planarDry: false,
    cube: 192,
    shafts: true,
    taa: true,
    ao: true,
    dof: true,
    crowd: 1,
    trees: 1,
    car: 1,
    blades: 0.7,
  },
  medium: {
    name: "Medium",
    people: 0,
    dpr: 1.25,
    msaa: 4,
    near: 2048,
    far: 1024,
    lod0: 0,
    lod1: 55,
    grass: 26,
    planar: 0.4,
    planarDry: false,
    cube: 0,
    shafts: false,
    taa: false,
    ao: true,
    dof: false,
    crowd: 0.5,
    trees: 0.8,
    car: 0.6,
    blades: 0.45,
  },
  low: {
    name: "Low",
    people: 0,
    dpr: 0.85,
    msaa: 0,
    near: 1024,
    far: 1024,
    lod0: 0,
    lod1: 30,
    grass: 0,
    planar: 0.3,
    planarDry: false,
    cube: 0,
    shafts: false,
    taa: false,
    ao: false,
    dof: false,
    crowd: 0.35,
    trees: 0.6,
    car: 0.45,
    blades: 0.3,
  },
};
export function guessTier(gl) {
  if (matchMedia("(pointer:coarse)").matches) return "medium";
  const e = gl.getExtension("WEBGL_debug_renderer_info"),
    n = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || "";
  if (/RTX|GTX 1[06][678]0|RX (5[67]|6|7|9)\d\d|Arc|Apple M\d+ (Pro|Max|Ultra)/i.test(n))
    return "ultra";
  if (/GTX|Radeon/i.test(n)) return "high";
  // Measured on an M2: high runs at 20 frames a second, medium at 31 to 44.
  if (/Apple|Intel|UHD|Iris|SwiftShader|llvmpipe/i.test(n)) return "medium";
  return "high";
}

/* ── shared uniforms ── */
export const SUN = V(-0.875, 0.365, 0.372).normalize(),
  SUNV = V(-0.875, 0.246, 0.372).normalize(); // the light, and where the photographed sun sits
export const look = {};
for (const k of ["uTex", "uSky", "uRefl", "uRub", "uTime", "uWet", "uLive", "uPlanar", "uFrame"])
  look[k] = { value: 0 };
Object.assign(look, {
  uNoise: { value: null },
  uShade: { value: null },
  uMirror: { value: null },
  uMirM: { value: new THREE.Matrix4() },
  uCube: { value: null },
  tTarC: { value: null },
  tTarN: { value: null },
  tCrack: { value: null },
  tWorn: { value: null },
  tGrassC: { value: null },
  tGrassN: { value: null },
  tConcC: { value: null },
  tConcN: { value: null },
});

/** The lettering on signs and cars. Set from the page's own font before anything is drawn. */
export const FONT = { name: "sans-serif" };

export async function loadTextures(base, aniso, tick) {
  const L = new THREE.TextureLoader(),
    out = {};
  const get = (k, f, srgb, rep = true) =>
    new Promise((ok, no) =>
      L.load(
        base + f,
        (t) => {
          t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = aniso;
          out[k] = t;
          tick?.();
          ok();
        },
        undefined,
        () => no(new Error(f)),
      ),
    );
  await Promise.all([
    get("tTarC", "tar_c.webp", 1),
    get("tTarN", "tar_n.jpg", 0),
    get("tCrack", "crack_n.jpg", 0),
    get("tWorn", "worn_c.webp", 0),
    get("tGrassC", "grass_c.webp", 1),
    get("tGrassN", "grass_n.jpg", 0),
    get("tConcC", "conc_c.webp", 1),
    get("tConcN", "conc_n.jpg", 0),
    get("barkC", "bark_c.jpg", 1),
    get("barkN", "bark_n.jpg", 0),
    get("leaf0", "leaf_oak.webp", 1, false),
    get("leaf1", "leaf_ash.webp", 1, false),
    get("leaf2", "leaf_aspen.webp", 1, false),
    get("skyDry", "sky_dry.jpg", 0, false),
    get("skyWet", "sky_wet.jpg", 0, false),
  ]);
  for (const k in look) if (out[k]) look[k].value = out[k];
  for (const k of ["skyDry", "skyWet"]) {
    out[k].wrapS = THREE.RepeatWrapping;
    out[k].generateMipmaps = false;
    out[k].minFilter = THREE.LinearFilter;
    out[k].needsUpdate = true;
  }
  return out;
}

/* ── sunlight: a sharp map around the car, a wide one beyond, and edges that soften with distance from whatever casts them ── */
export const NEAR = 34,
  FAR = 185,
  DEPTH = 620;
// These two pieces of shader go into the sim's own materials only (see patch), so
// other three.js scenes on the site keep their normal lights.
const SHADER = { pars: "", lights: "" };
export function installShadows(fine) {
  const C = THREE.ShaderChunk,
    B = fine ? 7 : 3,
    S = fine ? 12 : 6;
  SHADER.pars =
    C.shadowmap_pars_fragment +
    `
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
  float sunOne(sampler2D m,vec3 p,float ext,float n,float slope){
    float a=n*6.2832,b=0.,c=0.;vec2 r=vec2(cos(a),sin(a));mat2 R=mat2(r.x,r.y,-r.y,r.x);float sr=.62/(2.*ext);
    for(int i=0;i<${B};i++){float f=(float(i)+.5)/${B}.;float t=float(i)*2.39996;vec2 o=R*vec2(cos(t),sin(t))*sqrt(f)*sr;float z=texture2D(m,p.xy+o).r;if(z<p.z-.0002){b+=z;c+=1.;}}
    if(c<.5)return 1.;
    float d=(p.z-b/c)*${DEPTH.toFixed(1)},w=clamp(d*.017,ext*.00055,.62)/(2.*ext),l=0.;
    for(int i=0;i<${S};i++){float f=(float(i)+.5)/${S}.;float t=float(i)*2.39996+1.;vec2 o=R*vec2(cos(t),sin(t))*sqrt(f)*w;l+=step(p.z-slope*length(o)*2.*ext/${DEPTH.toFixed(1)}*.9,texture2D(m,p.xy+o).r);}
    return l/${S}.;}
  float sunShadow(vec4 q0,vec4 q1,float ndl){
    float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+directionalLightShadows[1].shadowRadius*vec2(5.588,3.17),vec2(.06711056,.00583715))));
    vec3 a=q0.xyz/q0.w,b=q1.xyz/q1.w;float slope=clamp(sqrt(1.-ndl*ndl)/max(ndl,.12),0.,4.);
    vec2 e=abs(a.xy-.5);float inn=max(e.x,e.y);
    vec2 g=abs(b.xy-.5);float outr=max(g.x,g.y);
    float far=1.;if(inn>.44&&outr<.495)far=mix(sunOne(directionalShadowMap[1],b-vec3(0.,0.,.00045),${FAR.toFixed(1)},n,slope),1.,smoothstep(.44,.495,outr));
    if(inn<.48){float k=sunOne(directionalShadowMap[0],a-vec3(0.,0.,.00009),${NEAR.toFixed(1)},n,slope);return inn>.44?mix(k,far,smoothstep(.44,.48,inn)):k;}
    return far;}
  #endif
  `;
  const src = C.lights_fragment_begin,
    i = src.indexOf("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )"),
    j = src.indexOf("#if ( NUM_RECT_AREA_LIGHTS > 0 )");
  if (i < 0 || j < 0)
    throw new Error('three.js changed its light code. See README, "Updating three.js".');
  SHADER.lights =
    "vec3 sunCol=vec3(0.);\n" +
    src.slice(0, i) +
    `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  {getDirectionalLightInfo(directionalLights[0],directLight);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
   float ndl=dot(geometryNormal,directLight.direction);
   #ifdef THIN
    ndl=.5;
   #endif
   if(receiveShadow&&ndl>-.05)directLight.color*=sunShadow(vDirectionalShadowCoord[0],vDirectionalShadowCoord[1],max(ndl,0.));
   #define SUNLIT directLight.color
  #endif
   sunCol=directLight.color;
   RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
  #endif
  ` +
    src.slice(j);
}

/* ── surface patcher ── */
export const HEAD = `
  uniform float uTex,uRefl,uRub,uTime,uWet,uLive,uPlanar,uFrame;uniform sampler2D uNoise,uShade,uMirror,tTarC,tTarN,tCrack,tWorn,tGrassC,tGrassN,tConcC,tConcN;uniform samplerCube uCube;varying vec3 vW;
  float band(float v,float a,float b){float w=fwidth(v)*.75+1e-5;return smoothstep(a-w,a+w,v)-smoothstep(b-w,b+w,v);}
  vec4 nz(vec2 p){return texture2D(uNoise,p);}
  float shade(vec2 p){return texture2D(uShade,vec2((p.x+900.)/1300.,1.-(p.y+1800.)/2500.)).r;}
  vec3 bump=vec3(0.);float wetness=0.,occl=1.,mirrorK=0.;`;
/** color/rough run with world position vW. Set bump.xz to tilt, occl to darken indirect light, wetness for a water film. */
export function patch(
  mat,
  {
    vert = "",
    head = "",
    color = "",
    rough = "",
    norm = "",
    end = "",
    key = "",
    live = false,
    mirror = false,
  },
) {
  const [vp, vm = ""] = vert.split("//main");
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, look, mat.userData.u || {});
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vW;" +
          (mirror ? "uniform mat4 uMirM;varying vec4 vMir;" : "") +
          vp,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      q=modelMatrix*q;vW=q.xyz;${mirror ? "vMir=uMirM*q;" : ""}}
      ${vm}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <shadowmap_pars_fragment>", () => SHADER.pars)
      .replace("#include <lights_fragment_begin>", () => SHADER.lights)
      .replace(
        "#include <common>",
        "#include <common>" + HEAD + (mirror ? "varying vec4 vMir;" : "") + head,
      )
      .replace("#include <color_fragment>", "#include <color_fragment>\n{" + color + "}")
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n" +
          rough +
          "\nroughnessFactor=mix(1.,clamp(roughnessFactor,.03,1.),uRefl);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nmetalnessFactor*=uRefl;",
      )
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz*uTex);" +
          norm,
      )
      .replace(
        "#include <lights_fragment_maps>",
        "#include <lights_fragment_maps>\n" +
          (live
            ? `
        #if defined(RE_IndirectSpecular)
        if(uLive>0.){vec3 R=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);radiance=mix(radiance,textureLod(uCube,R,material.roughness*6.).rgb,uLive*smoothstep(.75,.35,material.roughness));
          #ifdef USE_CLEARCOAT
          vec3 Q=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix);clearcoatRadiance=mix(clearcoatRadiance,textureLod(uCube,Q,1.1).rgb,uLive);
          #endif
        }
        #endif`
            : "") +
          (mirror
            ? `
        #if defined(RE_IndirectSpecular)
        if(uPlanar*mirrorK>0.){vec2 m=vMir.xy/vMir.w+(viewMatrix*vec4(bump,0.)).xy*vec2(.10,.22)*uTex;float rl=clamp(material.roughness*9.-.6,0.,5.);vec3 mr=vec3(0.);float jn=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFrame*vec2(5.588,3.17),vec2(.06711056,.00583715))));float sp=material.roughness*.20;for(int i=-2;i<=2;i++){float o=(float(i)+jn-.5)*.4;mr+=min(textureLod(uMirror,clamp(m+vec2(sin(jn*40.+float(i)*2.4)*.16,o)*sp,.002,.998),rl*.6).rgb,vec3(12.));}radiance=mix(radiance,mr*.2,uPlanar*mirrorK);}
        #endif`
            : ""),
      )
      .replace(
        "#include <aomap_fragment>",
        "#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=occl;reflectedLight.indirectSpecular*=mix(occl,1.,.35);\n// Newer three.js gives rough surfaces more sheen, which washes out grass and leaves.\nfloat dull=mix(1.,.35,smoothstep(.45,.75,material.roughness)*(1.-material.metalness));reflectedLight.indirectSpecular*=dull;reflectedLight.directSpecular*=mix(1.,dull,.5);",
      )
      .replace(
        "#include <opaque_fragment>",
        end +
          "\nif(!(outgoingLight.r+outgoingLight.g+outgoingLight.b<1e6))outgoingLight=vec3(.1);outgoingLight=clamp(outgoingLight,vec3(0.),vec3(50.));\n#include <opaque_fragment>",
      );
  };
  mat.customProgramCacheKey = () => "g" + key + live + mirror;
  return mat;
}
export const std = (o, p) =>
  patch(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o }), p);

/* ── procedural noise, used to break up repetition ── */
export function noiseTexture() {
  const S = 512,
    base = (cells, s) => {
      const g = new Float32Array(cells * cells);
      let q = s;
      for (let i = 0; i < g.length; i++) {
        q = (q * 16807) % 2147483647;
        g[i] = q / 2147483647;
      }
      const o = new Float32Array(S * S);
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const u = (x / S) * cells,
            v = (y / S) * cells,
            i = u | 0,
            j = v | 0,
            a = u - i,
            b = v - j,
            f = a * a * (3 - 2 * a),
            h = b * b * (3 - 2 * b),
            i1 = (i + 1) % cells,
            j1 = (j + 1) % cells;
          o[y * S + x] = lerp(
            lerp(g[j * cells + i], g[j * cells + i1], f),
            lerp(g[j1 * cells + i], g[j1 * cells + i1], f),
            h,
          );
        }
      return o;
    };
  const sum = (cs, s) => {
    const o = new Float32Array(S * S);
    let a = 1,
      t = 0;
    cs.forEach((c, i) => {
      const b = base(c, s + i * 97);
      for (let k = 0; k < o.length; k++) o[k] += b[k] * a;
      t += a;
      a *= 0.6;
    });
    for (let k = 0; k < o.length; k++) o[k] /= t;
    return o;
  };
  const f = sum([256, 128, 64], 5),
    g = sum([6, 12, 24, 48, 96], 77),
    h = sum([64, 128, 256], 301),
    d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const k = y * S + x,
        dx = h[y * S + ((x + 1) % S)] - h[k],
        dy = h[((y + 1) % S) * S + x] - h[k];
      d[k * 4] = f[k] * 255;
      d[k * 4 + 1] = clamp((g[k] - 0.5) * 1.9 + 0.5, 0, 1) * 255;
      d[k * 4 + 2] = clamp(dx * 1.6 + 0.5, 0, 1) * 255;
      d[k * 4 + 3] = clamp(dy * 1.6 + 0.5, 0, 1) * 255;
    }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/* ── sky: a photographed sky, bent so its sun meets ours ── */
export function buildSky(tex) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSky: look.uSky,
      uWet: look.uWet,
      dry: { value: tex.skyDry },
      wet: { value: tex.skyWet },
      sun: { value: SUNV },
      env: { value: 0 },
      gain: { value: 1 },
    },
    vertexShader:
      "varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
    fragmentShader: `varying vec3 d;uniform float uSky,uWet,env,gain;uniform vec3 sun;uniform sampler2D dry,wet;
    vec3 dec(vec3 c){c=pow(c,vec3(2.2));return c/max(1.-c,vec3(.024));}
    vec3 cubic(sampler2D t,vec2 u){vec2 s=vec2(2048.,576.),p=u*s-.5,f=fract(p);p-=f;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),g0=w0+w1,g1=w2+w3;
      w0=max(w0,0.);w1=max(w1,0.);w2=max(w2,0.);w3=max(w3,0.);g0=max(w0+w1,1e-4);g1=max(w2+w3,1e-4);vec2 h0=w1/g0-.5,h1=w3/g1+1.5;vec2 a=(p+h0)/s,b=(p+h1)/s;
      return (texture2D(t,vec2(a.x,a.y)).rgb*g0.x*g0.y+texture2D(t,vec2(b.x,a.y)).rgb*g1.x*g0.y+texture2D(t,vec2(a.x,b.y)).rgb*g0.x*g1.y+texture2D(t,vec2(b.x,b.y)).rgb*g1.x*g1.y)/((g0.x+g1.x)*(g0.y+g1.y));}
    vec3 sky(sampler2D t,vec3 v,float az,float a){float E=asin(clamp(v.y,-1.,1.))*57.29578,q=abs(E)/90.;float e=E*(a+(1.-a)*pow(q,.7));float u=fract((atan(v.z,v.x)-atan(sun.z,sun.x))/6.2831853+az);return dec(cubic(t,vec2(u,1.-(90.-max(e,-6.))/101.25)));}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);
      vec3 plain=mix(vec3(.62,.78,.90),vec3(.33,.56,.82),smoothstep(0.,.5,y));
      vec3 c=mix(sky(dry,v,.63843,.33),sky(wet,v,.60132,.72)*1.05,uWet);
      c+=vec3(1.,.80,.52)*(pow(s,900.)*2.2+pow(s,90.)*.35)*(1.-uWet*.45);
      if(env>.5){c=min(c,vec3(9.));if(v.y<0.)c=mix(c,vec3(.13,.13,.105),smoothstep(0.,-.06,v.y));}
      else c+=vec3(1.,.85,.6)*smoothstep(.99990,.99996,s)*60.*(1.-uWet*.85);
      gl_FragColor=vec4(mix(plain,c*gain,uSky),1.);}`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), m);
  s.frustumCulled = false;
  s.renderOrder = -1;
  return s;
}
