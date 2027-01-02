/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars */
// The Montréal race: cars, race, cameras, weather, build-up and sound, inside one
// panel of the page. It draws no text or buttons. The page does that, from what
// `onNews` reports. See race.d.ts for everything it can do.
import * as THREE from "three";
import * as T from "./track.js";
import { newCar, step, STEP } from "./drive.js";
import { buildCar } from "./car.js";
import { buildMFE } from "./mfe.js";
import { livery, CELLS } from "./livery.js";
import { buildWorld } from "./world.js";
import {
  look,
  patch,
  SUN,
  SUNV,
  TIERS,
  FONT,
  guessTier,
  loadTextures,
  installShadows,
  noiseTexture,
  buildSky,
  NEAR,
  FAR,
  DEPTH,
} from "./gfx.js";
import { Post } from "./post.js";
import { buildSigns } from "./signs.js";
const { clamp, lerp, LEN, place, get } = T,
  V = (x, y, z) => new THREE.Vector3(x, y, z);
class Stopped extends Error {}
/** How many surfaces to get ready at a time while loading. */
const BATCH = 3;

/** How long the lap is, in metres. */
export const LAP_METRES = LEN;
/** A place on the lap, from 0 to 1, as metres in the scene. `right` is metres to the driver's right. */
export function pointOnLap(t, right = 0) {
  const p = place(t * LEN, right);
  return { x: p.x, z: p.z, ahead: { x: p.tx, z: p.tz } };
}

export function startRace(panel, onLost, onNews, options = {}) {
  // Throws right away without WebGL, so the page can show its text instead.
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.debug.checkShaderErrors = process.env.NODE_ENV === "development";
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  let race = null,
    stopped = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    canvas.removeEventListener("webglcontextlost", lose);
    race?.stop();
    canvas.remove();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function lose() {
    if (stopped) return;
    stop();
    onLost();
  }
  canvas.addEventListener("webglcontextlost", lose);
  build(panel, renderer, onNews, options, () => stopped)
    .then((r) => {
      race = r;
      if (stopped) r.stop();
      else r.begin();
    })
    .catch((e) => {
      if (e instanceof Stopped) return;
      console.error(e);
      lose();
    });
  // Before the race is ready there is nothing to control, so calls do nothing.
  const pass =
    (name) =>
    (...given) =>
      race?.[name](...given);
  return {
    canvas,
    stop,
    drive: pass("drive"),
    watch: pass("watch"),
    buildUp: pass("buildUp"),
    setLevel: pass("setLevel"),
    nextCamera: pass("nextCamera"),
    setCar: pass("setCar"),
    setWet: pass("setWet"),
    setAssists: pass("setAssists"),
    setSound: pass("setSound"),
    press: pass("press"),
    drawMapOn: pass("drawMapOn"),
    ...(options.test ? { test: () => race?.test } : {}),
  };
}

async function build(panel, renderer, onNews, options, gone) {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches,
    touch = matchMedia("(pointer:coarse)").matches,
    lab = !!options.test,
    base = options.assets ?? "/race/";
  const news = {
    ready: false,
    loading: 0,
    mode: "show",
    car: options.car ?? "mfe",
    camera: "chase",
    wet: false,
    assists: true,
    sound: false,
    level: 0,
    quality: "",
    position: 1,
    speed: 0,
    kilowatts: null,
    gear: null,
    lap: 1,
    laps: options.laps ?? 3,
    month: 0,
    next: 0,
    time: 0,
    best: 0,
    lights: 0,
    finished: false,
  };
  const tell = (change) => {
    let any = false;
    for (const k in change)
      if (news[k] !== change[k]) {
        news[k] = change[k];
        any = true;
      }
    if (any) onNews({ ...news });
  };
  const auto = !TIERS[options.quality],
    tierName = auto ? guessTier(renderer.getContext()) : options.quality,
    Q = { ...TIERS[tierName] };
  news.quality = tierName;
  const pause = () => new Promise((r) => setTimeout(r, lab ? 0 : 16)),
    check = () => {
      if (gone()) throw new Stopped();
    };
  FONT.name = getComputedStyle(panel).fontFamily || "sans-serif";
  await document.fonts.load(`600 40px ${FONT.name}`, "MONTRÉAL 0123456789").catch(() => {});
  check();
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  installShadows(Q.taa);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(60, 1, 0.25, 14000);
  camera.layers.enable(1);
  scene.fog = new THREE.FogExp2("#b9b3a6", 0.00012);
  const post = new Post(renderer, Q);
  let done0 = 0;
  const tex = await loadTextures(
    base,
    Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    () => {
      done0++;
      if (!gone()) tell({ loading: done0 * 0.025 });
    },
  );
  check();
  look.uNoise.value = noiseTexture();
  const sun = new THREE.DirectionalLight("#ffdcae", 4.6),
    wide = new THREE.DirectionalLight("#000", 0),
    hemi = new THREE.HemisphereLight("#d3d6da", "#8f8766", 1.0),
    suns = [sun, wide];
  suns.forEach((l, i) => {
    const e = i ? FAR : NEAR,
      c = l.shadow.camera;
    l.castShadow = true;
    c.left = c.bottom = -e;
    c.right = c.top = e;
    c.near = 10;
    c.far = 10 + DEPTH;
    c.userData.near = !i;
    l.shadow.mapSize.setScalar(i ? Q.far : Q.near);
    l.shadow.bias = 0;
    l.shadow.normalBias = i ? 0.12 : 0.025;
    scene.add(l, l.target);
  });
  wide.shadow.autoUpdate = false;
  scene.add(hemi);

  await pause();
  check();
  const world = await buildWorld(scene, renderer, tex, Q, base),
    sky = buildSky(tex);
  scene.add(sky);
  if (options.goals) buildSigns(scene, options.goals);
  check();
  tell({ loading: 0.5 });
  const envs = [0, 1].map((w) => {
    const s = new THREE.Scene(),
      k = buildSky(tex),
      a = [look.uSky.value, look.uWet.value];
    k.material.uniforms.env.value = 1;
    s.add(k);
    look.uSky.value = 1;
    look.uWet.value = w;
    const g = new THREE.PMREMGenerator(renderer),
      t = g.fromScene(s, 0.008, 0.1, 200).texture;
    g.dispose();
    [look.uSky.value, look.uWet.value] = a;
    return t;
  });
  scene.environment = envs[0];

  /* ── cars ── */
  await pause();
  check();
  const PAINT = [
    ["#a81c10", "#f0ece2", "67"],
    ["#15181d", "#ff5a34", "14"],
    ["#123d85", "#f0c02e", "8"],
    ["#dcd8ce", "#1f7a5c", "31"],
    ["#0b6d74", "#f4f1ea", "52"],
    ["#d87a10", "#23262b", "90"],
  ];
  const nob = (m) => {
    const o = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      o(s);
      s.fragmentShader = s.fragmentShader.replace(/}\s*$/, "gl_FragColor.a=0.;}");
    };
    const k = m.customProgramCacheKey();
    m.customProgramCacheKey = () => k + "c";
    return m;
  }; // alpha 0 marks cars for the motion blur and smoothing passes
  const LV = "varying vec3 vL,vLN;//main\nvL=position;vLN=normal;",
    LH = "varying vec3 vL,vLN;",
    WEAVE = `{vec3 an=abs(vLN);vec2 c=(an.y>an.x&&an.y>an.z?vL.xz:an.z>an.x?vL.xy:vL.zy)*190.;float near=1.-smoothstep(.0,.55,max(fwidth(c.x),fwidth(c.y)));vec2 f=fract(c),i=floor(c);float tw=step(2.,mod(i.x+i.y,4.));float h=tw>.5?abs(f.x-.5):abs(f.y-.5);diffuseColor.rgb*=mix(1.,(tw>.5?1.35:.72)*(1.15-h*.7),near*uTex);bump+=(tw>.5?vec3(f.x-.5,0.,0.):vec3(0.,0.,f.y-.5))*.16*near;}`;
  const cm = (color, roughness, metalness, o = {}, p = {}) =>
    nob(
      patch(
        new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          side: 2,
          envMapIntensity: 1.1,
          ...o,
        }),
        { key: "car", live: Q.cube > 0, ...p },
      ),
    );
  const weave = (key) => ({ key: "weave" + key, vert: LV, head: LH, color: WEAVE });
  const heat = { value: 0 },
    tyreTex = (() => {
      const c = document.createElement("canvas");
      c.width = 2048;
      c.height = 128;
      const x = c.getContext("2d");
      x.fillStyle = "#000";
      x.fillRect(0, 0, 2048, 128);
      x.fillStyle = "#fff";
      x.font = `600 74px ${FONT.name}`;
      x.textBaseline = "middle";
      for (let i = 0; i < 2; i++) {
        x.fillText("MONTRÉAL", i * 1024 + 60, 66);
        x.fillText("SOFT", i * 1024 + 640, 66);
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    })();
  const tyreOf = (a, b) => ({
      key: "tyre" + a,
      vert: LV,
      head: LH + "uniform sampler2D tTy;",
      color: `float r=length(vL.xy),a=atan(vL.y,vL.x)*sign(vL.z);float sw=smoothstep(.55,.85,abs(vLN.z));vec4 n=nz(vec2(a*1.3,vL.z*3.));vec4 m=nz(vL.xy*4.+vL.z*3.);
   vec3 tr=vec3(.022,.021,.021)*(.7+.7*n.g);tr=mix(tr,vec3(.060,.056,.052),smoothstep(.45,.8,m.r)*.55);tr*=1.-.4*uWet;float txt=texture2D(tTy,vec2(a/6.2831853,1.-(r-${a})/(${b}-${a}))).r*step(${a},r)*step(r,${b})*sw;
   vec3 side=vec3(.017)*(1.+.25*sin(r*900.)*uTex);side=mix(side,vec3(.62,.40,.03),txt);diffuseColor.rgb=mix(tr,side,sw);bump+=vec3(n.b-.5,0.,n.a-.5)*.35*(1.-sw);`,
      rough: "roughnessFactor=mix(mix(.80,.34,uWet),.62,smoothstep(.55,.85,abs(vLN.z)));",
    }),
    TYRE = tyreOf(".248", ".292");
  const RIM = {
    key: "rim",
    vert: LV,
    head: LH + "uniform float uHeat;",
    color: WEAVE,
    end: "{float r=length(vL.xy);outgoingLight+=vec3(6.,.85,.06)*uHeat*uHeat*smoothstep(.10,.15,r)*smoothstep(.225,.17,r)*uTex;}",
  };
  const uni = (m, u) => {
    m.userData.u = u;
    return m;
  };
  const shared = {
    carbon: cm("#101113", 0.32, 0.15, {}, weave(1)),
    floor: cm("#0b0c0d", 0.6, 0.1, {}, weave(1)),
    deck: cm("#0e0f10", 0.5, 0.1, {}, weave(1)),
    dark: cm("#040405", 0.9, 0),
    visor: cm("#0c1626", 0.03, 1),
    tyre: uni(cm("#131314", 0.78, 0, {}, TYRE), { tTy: { value: tyreTex } }),
    fw: cm("#111215", 0.28, 0.2, {}, weave(1)),
    rw: cm("#111215", 0.28, 0.2, {}, weave(1)),
    light: nob(
      patch(
        new THREE.MeshStandardMaterial({
          color: "#300",
          emissive: "#ff1a0a",
          emissiveIntensity: 3,
        }),
        { key: "lamp" },
      ),
    ),
  };
  const rims = [heat, { value: 0.25 }].map((h) =>
    uni(cm("#1b1d20", 0.26, 0.6, {}, RIM), { uHeat: h }),
  );
  const decals = (num, ink) => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const x = c.getContext("2d");
    x.clearRect(0, 0, 1024, 512);
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = `600 190px ${FONT.name}`;
    x.fillText("MONTRÉAL", 512, 134, 980);
    x.font = `600 250px ${FONT.name}`;
    x.fillText(num, 220, 386);
    x.font = `600 150px ${FONT.name}`;
    x.fillText("ST-LAURENT", 720, 386, 560);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  };
  const DEC =
    "uniform sampler2D tDe;float fl(float f,float x){return f>.5?x:1.-x;}float de(vec2 q,vec4 cell){vec2 i=step(vec2(0.),q)*step(q,vec2(1.));return texture2D(tDe,mix(cell.xy,cell.zw,clamp(q,.0,1.))).a*i.x*i.y;}";
  const paint = ([a, b, num], de) => {
    const B = new THREE.Color(b),
      lum = B.r * 0.3 + B.g * 0.6 + B.b * 0.1,
      A = new THREE.Color(a),
      la = A.r * 0.3 + A.g * 0.6 + A.b * 0.1;
    const m = new THREE.MeshPhysicalMaterial({
      color: a,
      roughness: 0.4,
      metalness: 0.15,
      clearcoat: Q.cube ? 1 : 0.75,
      clearcoatRoughness: 0.035,
      side: 2,
      envMapIntensity: Q.cube ? 1.1 : 0.7,
    });
    patch(m, {
      key: "paint",
      live: Q.cube > 0,
      vert: LV,
      head: LH + "uniform vec3 alt,ink;" + DEC,
      color: `float d=vL.x+vL.y*1.25;float a=max(band(d,1.42,1.80),1.-smoothstep(-2.335,-2.325,vL.x+abs(vL.z)*.5));a=max(a,band(d,1.90,1.96));a=max(a,band(vL.y-.10*vL.x,.225,.245)*step(-.4,vL.x));vec3 c=mix(diffuseColor.rgb,alt,a);
     float sz=sign(vLN.z),flat1=smoothstep(.45,.7,abs(vLN.z));float u=vL.z>0.?0.:1.,uw=sz>0.?0.:1.;
     float t=de(vec2(fl(1.-u,(vL.x+.02)/1.16),(vL.y-.33)/.155),vec4(.02,.52,.98,.96))*step(.33,abs(vL.z));
     t=max(t,de(vec2(fl(1.-u,(vL.x-.50)/.36),(vL.y-.625)/.20),vec4(.03,.02,.40,.48))*step(abs(vL.z),.2));
     float n1=de(vec2((.13-vL.z)/.26,1.-(vL.x+1.98)/.24),vec4(.03,.02,.40,.48))*step(.3,abs(vLN.y))*step(.3,vL.y);
     float w=de(vec2(fl(1.-uw,(vL.x-2.07)/.44),(vL.y-.80)/.085),vec4(.42,.06,.99,.44))*step(.45,abs(vL.z))*step(2.,vL.x);
     c=mix(c,ink,max(max(t*flat1,n1),w));
     float ln=0.;ln=max(ln,band(vL.x-.05*vL.y,-.905,-.900));ln=max(ln,band(vL.x+.35*vL.y,.505,.510)*step(.3,vL.y));ln=max(ln,band(vL.x-.2*vL.y,1.205,1.210));ln=max(ln,band(vL.y,.527,.531)*step(-.1,vL.x)*step(vL.x,1.4)*step(abs(vL.z),.42));c*=1.-.75*ln*uTex;
     vec4 n=nz(vL.xy*.7+vL.z);float dirt=uTex*uRub*(smoothstep(.40,.10,vL.y)*n.g*.5+smoothstep(.62,.9,nz(vL.xz*1.9).g)*.12);c=mix(c,mix(vec3(.10,.09,.08),vec3(.05,.045,.04),uWet),dirt);diffuseColor.rgb=c;
     bump+=(nz(vL.xz*37.+vL.y*31.).bga-.5)*.05*vec3(1.,0.,1.)*(1.-smoothstep(3.,14.,length(vW-cameraPosition)));`,
    });
    return nob(
      uni(m, {
        alt: { value: B },
        ink: { value: new THREE.Color(la > 0.35 ? "#14171a" : "#f4f1ea") },
        tDe: { value: de },
      }),
    );
  };
  const flap = (c, de) =>
    uni(
      cm(
        c,
        0.34,
        0.05,
        {},
        {
          key: "flap",
          vert: LV,
          head: LH + "uniform vec3 ink;" + DEC,
          color:
            "float w=de(vec2((.43-vL.z)/.86,(vL.y-.868)/.075),vec4(.02,.52,.98,.96))*step(2.,vL.x);diffuseColor.rgb=mix(diffuseColor.rgb,ink,w);",
        },
      ),
      { ink: { value: new THREE.Color("#14171a") }, tDe: { value: de } },
    );
  /* two kinds of car: the team's MFE 26, and the original F1-style one */
  const VA =
      "uniform sampler2D tLi;float fl(float f,float x){return f>.5?x:1.-x;}varying vec3 vL,vLN;" +
      CELLS,
    OV = (body, near = "") =>
      WEAVE +
      `{vec4 t=vec4(0.);float fs=vLN.z>0.?1.:0.;${body}diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a);${near}}`,
    X0 = (x) => (x - 0.7675).toFixed(4);
  const mfeMats = (p, i) => {
    const li = livery(p),
      u = { tLi: { value: li } },
      own = p.own ? 1 : 0,
      M = (key, body, o = {}, rough = 0.46) =>
        uni(
          cm(
            "#0b0c0d",
            rough,
            0.05,
            { envMapIntensity: 0.75, ...o },
            { key: "m" + key + own, vert: LV, head: VA, color: OV(body) },
          ),
          u,
        );
    const red = cm(p.red, 0.3, 0.05),
      shell = new THREE.MeshPhysicalMaterial({
        color: "#0e0f11",
        roughness: 0.34,
        metalness: 0.12,
        clearcoat: Q.cube ? 1 : 0.75,
        clearcoatRoughness: 0.05,
        side: 2,
        envMapIntensity: Q.cube ? 1.1 : 0.7,
      });
    patch(shell, {
      key: "mshell" + own,
      live: Q.cube > 0,
      vert: LV,
      head: VA,
      color: OV(
        `fs=step(0.,vL.z);float sd=smoothstep(.18,.34,abs(vLN.z));t=at(vec2((vL.x-(${X0(-0.66)}))/2.42,1.-vL.y/.80),cSide);t.a*=sd;
     ${
       own
         ? `vec4 n=at(vec2(fl(fs,(vL.x-(${X0(0.3)}))/.40),(.585-vL.y)/.122),cName);n.a*=step(.4,abs(vLN.z));t=mix(t,vec4(n.rgb,max(t.a,n.a)),n.a);
     vec4 b=at(vec2((vL.z+.085)/.17,(${X0(-0.17)}-vL.x)/.085),cMfe);b.a*=step(.35,abs(vLN.y))*step(.40,vL.y);t=mix(t,vec4(b.rgb,1.),b.a);`
         : ""
     }
     vec4 k=at(vec2((vL.z+.125)/.25,(${X0(0.205)}-vL.x)/.165),cNum);k.a*=step(.35,abs(vLN.y))*step(.5,vL.y);t=mix(t,vec4(k.rgb,1.),k.a);`,
        `float dirt=uTex*uRub*(smoothstep(.30,.04,vL.y)*nz(vL.xy*.7+vL.z).g*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.08,.07),dirt);float ln=band(vL.x,${X0(0.262)},${X0(0.265)})*step(.5,vL.y);diffuseColor.rgb*=1.-.8*ln*uTex;`,
      ),
    });
    const plateTxt = `vec2 q=vec2(vL.x-(${X0(1.375)}),vL.y-.49);t=at(vec2(fl(fs,(q.x-.17)/.27),(.52-q.y)/.215),cNum);${own ? `vec4 n=at(vec2(fl(fs,(q.x-.20)/.32),(.215-q.y)/.100),cName);t=mix(t,n,n.a);` : ""}t.a*=step(.7,abs(vLN.z));`;
    return {
      paint: nob(uni(shell, u)),
      carbon: shared.carbon,
      floor: shared.floor,
      deck: shared.deck,
      dark: shared.dark,
      visor: shared.visor,
      hot: red,
      fw: M("w", ""),
      sw: M("w", ""),
      rw: M("w", ""),
      fwEnd: M(
        "fe",
        `t=at(vec2((vL.x-(${X0(-1.0)}))/.95,.98-vL.y/.42),cSide);t.a*=step(.6,abs(vLN.z));`,
      ),
      swEnd: M(
        "se",
        `t=at(vec2((vL.x-(${X0(0.3)}))/1.25,1.02-(vL.y-.10)/.62),cSide);t.a*=step(.6,abs(vLN.z));`,
      ),
      ep: M("ep", plateTxt),
      rwText: M(
        "rt",
        own ? "t=at(vec2((.44-vL.z)/.88,(1.180-vL.y)/.078),cLove);t.a*=step(.05,-vLN.x);" : "",
      ),
      badge: M(
        "ba",
        own ? "t=at(vec2((vL.z+.085)/.17,(.945-vL.y)/.095),cMfe);t.a*=step(.6,-vLN.x);" : "",
      ),
      tail: M(
        "ta",
        `t=at(vec2((.055-vL.z)/.11,(.425-vL.y)/.105),cWarn);${own ? "vec4 n=at(vec2((.115-vL.z)/.23,(.315-vL.y)/.115),cMfe);t=mix(t,n,n.a);" : ""}t.a*=step(.6,vLN.x);`,
        {},
        0.4,
      ),
      pale: cm(i ? p.red : "#e9e6de", 0.16, 0.05),
      suit: cm(i ? "#2a2d33" : "#8a1218", 0.85, 0),
      frame: cm("#121315", 0.3, 0.35),
      metal: cm("#8d9298", 0.28, 0.9),
      orange: cm("#e85d0c", 0.42, 0.02),
      tyre: (mfeMats.tyre ??= uni(cm("#131314", 0.78, 0, {}, tyreOf(".150", ".176")), {
        tTy: { value: tyreTex },
      })),
      rimm: (mfeMats.rim ??= cm("#141517", 0.28, 0.6)),
      disc: i
        ? (mfeMats.cold ??= cm("#55585c", 0.35, 0.9))
        : uni(
            cm(
              "#55585c",
              0.35,
              0.9,
              {},
              {
                key: "disc",
                vert: LV,
                head: LH + "uniform float uHeat;",
                end: "{float r=length(vL.xy);outgoingLight+=vec3(5.,.7,.05)*uHeat*uHeat*smoothstep(.05,.09,r)*uTex;}",
              },
            ),
            { uHeat: heat },
          ),
      light: shared.light,
      tsal: (mfeMats.tsal ??= nob(
        patch(
          new THREE.MeshStandardMaterial({
            color: "#300",
            emissive: "#ff2410",
            emissiveIntensity: 4,
          }),
          { key: "lamp" },
        ),
      )),
    };
  };
  const MFEP = [
    { red: "#d0121b", edge: "#f3f1ec", num: "17", own: true },
    { red: "#1f62c9", edge: "#e9eef6", num: "4" },
    { red: "#e0a30f", edge: "#f6f0dd", num: "22" },
    { red: "#12885a", edge: "#e7f3ec", num: "9" },
    { red: "#d9d6cf", edge: "#5a5f66", num: "31" },
    { red: "#d8560f", edge: "#f6ece4", num: "46" },
  ];
  const RIDES = {
    // sizes the cameras, effects and contact need to know
    mfe: {
      name: "MFE 26",
      geo: null,
      build: (q) => buildMFE(q),
      lo: 0.38,
      len: 2.95,
      blob: [3.5, 1.85],
      s: 0.62,
      back: 4.5,
      h: 1.42,
      eye: [0.07, 0.925],
      wx: 0.76,
      wz: 0.6,
      dots: MFEP.map((p) => p.red),
      electric: true,
    },
    f1: {
      name: "F1-style",
      geo: null,
      build: (q) => buildCar(q),
      lo: 0.45,
      len: 5.4,
      blob: [6.4, 2.9],
      s: 1,
      back: 6.5,
      h: 1.85,
      eye: [-0.34, 1.12],
      wx: 1.7,
      wz: 0.78,
      dots: PAINT.map((p) => p[0]),
      electric: false,
    },
  };
  let ride = RIDES.mfe,
    rideKey = "mfe";
  const views = [];
  tell({ loading: 0.55 });
  await pause();
  check();
  function makeCar(i) {
    const G = ride.geo[i ? 1 : 0],
      g = new THREE.Group(),
      body = new THREE.Group();
    let mats;
    if (rideKey === "mfe") mats = mfeMats(MFEP[i], i);
    else {
      const de = decals(PAINT[i][2]),
        hot = flap(PAINT[i][1], de);
      mats = {
        ...shared,
        rimm: rims[i ? 1 : 0],
        paint: paint(PAINT[i], de),
        hot: cm("#ffc52e", 0.4, 0.1),
        fwHot: hot,
        rwHot: hot,
        pale: cm(i ? PAINT[i][1] : "#ece8de", 0.18, 0.05),
      };
    }
    if (i === 0) {
      mats.light = mats.light.clone();
      mats.light.onBeforeCompile = shared.light.onBeforeCompile;
      mats.light.customProgramCacheKey = shared.light.customProgramCacheKey;
    }
    const put = (parts, p) => {
      for (const k in parts) {
        const m = new THREE.Mesh(parts[k], mats[k]);
        if (!mats[k]) console.error("no material", k);
        m.castShadow = k !== "visor";
        m.receiveShadow = true;
        p.add(m);
      }
    };
    put(G.body, body);
    g.add(body);
    const wheels = G.wheels.map((w) => {
      const o = new THREE.Group(),
        s = new THREE.Group();
      o.position.set(...w.at);
      o.rotation.order = "YXZ";
      put(w.parts, s);
      o.add(s);
      g.add(o);
      return { o, s, front: w.at[0] < 0, r: w.at[1] };
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(...ride.blob).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: makeCar.tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    m.position.y = 0.015;
    m.renderOrder = 1;
    g.add(m);
    scene.add(g);
    return { g, body, wheels, mats, light: mats.light, blob: m };
  }
  {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(64, 32, 4, 64, 32, 62);
    g.addColorStop(0, "rgba(0,0,0,.75)");
    g.addColorStop(0.6, "rgba(0,0,0,.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.scale(1, 0.5);
    x.translate(0, 32);
    x.fillStyle = g;
    x.fillRect(0, -64, 128, 192);
    makeCar.tex = new THREE.CanvasTexture(c);
  }
  function garage(k) {
    rideKey = k;
    ride = RIDES[k];
    T.tune(T.SPECS[k]);
    ride.geo ??= [ride.build(Q.car), ride.build(Math.min(ride.lo, Q.car * 0.5))];
    for (const v of views) scene.remove(v.g);
    views.length = 0;
    for (let i = 0; i < 6; i++) views.push(makeCar(i));
    tell({ car: k });
  }
  garage(RIDES[news.car] ? news.car : "mfe");
  function pose(v, x, z, hx, hz, slip, roll, pitch, steer, dist) {
    v.g.position.set(x, 0, z);
    v.g.rotation.y = Math.atan2(hz, -hx) - slip;
    v.body.rotation.x = roll;
    v.body.rotation.z = pitch;
    v.body.position.y = -Math.abs(pitch) * 0.4 - 0.012 + (v.bob || 0);
    for (const w of v.wheels) {
      w.s.rotation.z += dist / w.r;
      w.s.rotation.z %= 6.283185;
      if (w.front) w.o.rotation.y = -steer * 0.3 + slip;
    }
  }

  /* ── what the cars and the wet road see: one face of a small cube per frame, and a mirrored view ── */
  const cube = Q.cube
      ? new THREE.WebGLCubeRenderTarget(Q.cube, {
          type: THREE.HalfFloatType,
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
        })
      : null,
    eye = cube ? new THREE.CubeCamera(0.6, 9000, cube) : null;
  let face = 0;
  if (eye) {
    eye.coordinateSystem = renderer.coordinateSystem;
    eye.updateCoordinateSystem();
    eye.children.forEach((c) => {
      c.layers.set(0);
      c.layers.enable(2);
    });
    scene.add(eye);
    look.uCube.value = cube.texture;
  } else {
    const c = new THREE.WebGLCubeRenderTarget(4);
    look.uCube.value = c.texture;
  }
  const mraw = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }),
    mirror = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    }),
    mcam = new THREE.PerspectiveCamera();
  mcam.layers.set(0);
  mcam.layers.enable(2);
  look.uMirror.value = mirror.texture;
  const noCube = new THREE.WebGLCubeRenderTarget(4).texture,
    noTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  noTex.needsUpdate = true;
  function side(fn) {
    const m0 = look.uMirror.value,
      c0 = look.uCube.value;
    look.uMirror.value = noTex;
    look.uCube.value = noCube;
    const a = renderer.shadowMap.autoUpdate,
      b = look.uPlanar.value,
      c = look.uLive.value;
    renderer.shadowMap.autoUpdate = false;
    look.uPlanar.value = 0;
    look.uLive.value = 0;
    puff.visible = false;
    fn();
    puff.visible = true;
    renderer.shadowMap.autoUpdate = a;
    look.uPlanar.value = b;
    look.uLive.value = c;
    look.uMirror.value = m0;
    look.uCube.value = c0;
  }
  function reflections(all) {
    const wantLive = eye && steps.refl ? 1 : 0,
      wantMir = steps.refl && (look.uWet.value > 0.02 || Q.planarDry) ? 1 : 0;
    if (wantLive)
      side(() => {
        const c = me,
          own = views[0].g;
        eye.position.set(c.x, 1.0, c.z);
        eye.updateMatrixWorld(true);
        own.visible = false;
        for (let k = 0; k < (all ? 6 : 1); k++) {
          face = (face + 1) % 6;
          sky.position.copy(eye.position);
          renderer.setRenderTarget(cube, face);
          renderer.render(scene, eye.children[face]);
        }
        own.visible = true;
      });
    if (wantMir)
      side(() => {
        const p = camera.position,
          d = camera.getWorldDirection(V(0, 0, 0)),
          u = V(0, 1, 0).applyQuaternion(camera.quaternion);
        mcam.position.set(p.x, -p.y, p.z);
        mcam.up.set(u.x, -u.y, u.z).multiplyScalar(-1);
        mcam.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z);
        mcam.projectionMatrix.copy(camera.projectionMatrix);
        mcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
        mcam.updateMatrixWorld();
        look.uMirM.value
          .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
          .multiply(mcam.projectionMatrix)
          .multiply(mcam.matrixWorldInverse);
        sky.position.copy(mcam.position);
        renderer.setRenderTarget(mraw);
        renderer.clear();
        renderer.render(scene, mcam);
        post.clean(mraw.texture, mirror);
      });
    look.uLive.value = wantLive;
    look.uPlanar.value = wantMir;
    sky.position.copy(camera.position);
    renderer.setRenderTarget(null);
  }

  /* ── race ── */
  const RIV = [0, 1, 2, 3, 4].map((i) => ({
    i: i + 1,
    skill: [0.99, 0.975, 0.96, 0.945, 0.93][i],
    lane: 0,
    s: 0,
    lap: 0,
    v: 0,
    d: 0,
    pd: 0,
    yaw: 0,
  }));
  let me = newCar(LEN - 60, 0),
    mode = "show",
    clock = 0,
    race = 0,
    lights = 0,
    lapT = 0,
    best = 0,
    done = false,
    laps = options.laps ?? 3,
    place0 = 6;
  const total = (c) => c.lap * LEN + c.s;
  function grid() {
    const slot = (k) => [LEN - (10.6 + k * 8), (k % 2 ? -1 : 1) * 2.4];
    RIV.forEach((r, k) => {
      const [s, d] = slot(k);
      Object.assign(r, { s, d, pd: d, v: 0, lap: -1, lane: d - get(T.RL, s) });
    });
    const [s, d] = slot(5);
    me = newCar(s, d);
    me.lap = -1;
    snap = true;
  }
  function parade() {
    // attract mode: a pack running nose to tail
    const s0 = 3080;
    RIV.forEach((r, k) => {
      const s = s0 + [96, 62, 34, -24, -52][k];
      Object.assign(r, { s, lap: 0, v: get(T.VREF, s) * 0.9, d: get(T.RL, s), lane: 0, pd: 0 });
    });
    me = newCar(s0, get(T.RL, s0));
    me.v = get(T.VREF, s0) * 0.9;
    snap = true;
  }
  let snap = true;
  function rail(r, dt, skill, all) {
    // rivals follow the ideal line at a fraction of the ideal speed
    let want = get(T.VREF, r.s + r.v * 0.1) * skill,
      block = 0;
    for (const o of all) {
      if (o === r) continue;
      let g = total(o) - total(r);
      if (g > 2 && g < 8 + r.v * 0.45) {
        const lat = o.d - r.d;
        if (Math.abs(lat) < T.CAR.half * 2 + 0.35) {
          if (g < 9 + Math.max(0, r.v - o.v) * 0.8) want = Math.min(want, o.v - 0.4);
          const w = get(T.WR, o.s),
            l = get(T.WL, o.s);
          block = (o.d > (w - l) / 2 ? -1 : 1) * 2.6 + (o.d - get(T.RL, r.s));
        }
      }
    }
    r.v += clamp(want - r.v, -T.gripA(r.v) * 0.95 * dt, (T.engineA(r.v) - T.dragA(r.v)) * dt);
    r.v = Math.max(0, r.v);
    r.lane = lerp(r.lane, block, 1 - Math.exp(-dt * (block ? 1.5 : 0.45)));
    const w = get(T.WR, r.s) - T.CAR.half - 0.12,
      l = get(T.WL, r.s) - T.CAR.half - 0.12;
    const nd = clamp(get(T.RL, r.s) + r.lane, -l, w),
      od = r.d;
    r.d = lerp(r.d, nd, 1 - Math.exp(-dt * 4));
    r.pd = lerp(r.pd, (r.d - od) / Math.max(r.v * dt, 0.02), 1 - Math.exp(-dt * 10));
    r.s += (r.v * dt) / Math.max(0.5, 1 - get(T.K, r.s) * r.d);
    if (r.s >= LEN) {
      r.s -= LEN;
      r.lap++;
    }
  }
  function bump() {
    for (const r of RIV) {
      let g = total(r) - total(me);
      if (Math.abs(g) > T.CAR.len + 0.2) continue;
      const e = me.d - r.d,
        wd = T.CAR.half * 2;
      if (Math.abs(e) > wd) continue;
      if (Math.abs(g) > T.CAR.len * 0.66) {
        if (g > 0) {
          const dv = me.v - r.v;
          if (dv > 0) {
            me.v -= dv * 0.7;
            r.v += dv * 0.3;
            if (dv > 4) spark(me.x + me.hx * 2.6, 0.3, me.z + me.hz * 2.6, 10, me);
          }
        } else if (r.v > me.v) r.v = me.v * 0.98;
      } else {
        const p = place(me.s, me.d),
          push = (wd - Math.abs(e)) * (e >= 0 ? 1 : -1);
        me.x += -p.tz * push * 0.5;
        me.z += p.tx * push * 0.5;
        r.lane -= push * 0.5;
        r.d -= push * 0.3;
      }
    }
  }

  /* ── input ── */
  const key = {},
    inp = { steer: 0, gas: 0, brake: 0, assist: true };
  let pad = null;
  const MAP = {
    ArrowLeft: "l",
    KeyA: "l",
    ArrowRight: "r",
    KeyD: "r",
    ArrowUp: "g",
    KeyW: "g",
    ArrowDown: "b",
    KeyS: "b",
    Space: "b",
  };
  // Keys only count during a race, so they still scroll the page at other times.
  const tidy = new AbortController(),
    on = { signal: tidy.signal },
    typing = (e) =>
      e.target instanceof Element && e.target.closest("input,select,textarea,[contenteditable]");
  addEventListener(
    "keydown",
    (e) => {
      if (mode !== "race" || e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
      const k = MAP[e.code];
      if (k) {
        if (e.code === "Space" && e.target instanceof Element && e.target.closest("button,a"))
          return;
        key[k] = 1;
        e.preventDefault();
      } else if (e.repeat) return;
      else if (e.code === "KeyC") nextCam();
      else if (e.code === "KeyR") drive();
      else if (e.code === "KeyM") sound(!snd);
      else if (e.code === "KeyT") weather(!wet);
      else if (e.code === "Escape") show();
    },
    on,
  );
  const letGo = () => {
    for (const k in key) key[k] = 0;
  };
  addEventListener(
    "keyup",
    (e) => {
      const k = MAP[e.code];
      if (k) key[k] = 0;
    },
    on,
  );
  addEventListener("blur", letGo, on);
  const PRESS = { left: "l", right: "r", gas: "g", brake: "b" };
  function read() {
    let st = (key.r ? 1 : 0) - (key.l ? 1 : 0),
      g = key.g ? 1 : 0,
      b = key.b ? 1 : 0;
    if (touch && !key.b) g = 1;
    try {
      pad = [...(navigator.getGamepads?.() || [])].find((p) => p && p.axes.length > 1);
    } catch {
      pad = null;
    }
    if (pad) {
      const a = pad.axes[0];
      if (Math.abs(a) > 0.08) st = a * Math.abs(a) ** 0.4;
      g = Math.max(g, pad.buttons[7]?.value || 0);
      b = Math.max(b, pad.buttons[6]?.value || 0);
    }
    inp.steer = clamp(st, -1, 1);
    inp.gas = g;
    inp.brake = b;
  }

  /* ── particles: sparks, tyre smoke, grass, spray ── */
  const PN = Q.crowd < 1 ? 900 : 2600,
    pp = new Float32Array(PN * 3),
    pc = new Float32Array(PN * 4),
    ps = new Float32Array(PN * 2),
    P = [...Array(PN)].map(() => ({ l: 0 }));
  let pi = 0;
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  pg.setAttribute("col", new THREE.BufferAttribute(pc, 4));
  pg.setAttribute("siz", new THREE.BufferAttribute(ps, 2));
  const puff = new THREE.Points(
    pg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { h: { value: 800 }, uNoise: look.uNoise, back: { value: 0 } },
      vertexShader:
        "attribute vec4 col;attribute vec2 siz;varying vec4 c;varying float r;uniform float h;void main(){c=col;r=siz.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(siz.x*h/max(-m.z,.3),900.);c.a*=smoothstep(.4,2.6,-m.z);if(col.a==0.)gl_PointSize=0.;gl_Position=projectionMatrix*m;}",
      fragmentShader:
        "varying vec4 c;varying float r;uniform sampler2D uNoise;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;if(c.a<0.){float k=max(1.-d,0.);gl_FragColor=vec4(c.rgb*k*k*-c.a,0.);return;}float n=texture2D(uNoise,q*.42+r).g*.65+texture2D(uNoise,q*1.1-r*1.7).g*.35;float a=c.a*smoothstep(1.,.15,d+(.5-n)*.9);gl_FragColor=vec4(c.rgb*(.8+.4*n)*a,a);}",
    }),
  );
  puff.frustumCulled = false;
  puff.renderOrder = 6;
  puff.layers.set(1);
  scene.add(puff);
  function emit(x, y, z, vx, vy, vz, life, size, grow, col, a, grav) {
    const p = P[(pi = (pi + 1) % PN)];
    Object.assign(p, {
      x,
      y,
      z,
      vx,
      vy,
      vz,
      l: life,
      L: life,
      size,
      grow,
      col,
      a,
      grav,
      r: Math.random(),
    });
  }
  const R = () => Math.random() - 0.5;
  function spark(x, y, z, n, c) {
    if (!steps.dust || wet > 0.5) return;
    for (let i = 0; i < n; i++)
      emit(
        x + R() * 0.3,
        y + R() * 0.1,
        z + R() * 0.3,
        c.hx * c.v * 0.72 + R() * 7,
        1 + Math.random() * 4.5,
        c.hz * c.v * 0.72 + R() * 7,
        0.25 + Math.random() * 0.5,
        0.05,
        0,
        [9, 3.4, 0.9],
        -1,
        9.8,
      );
  }
  function smoke(x, z, c, n, col = [0.62, 0.61, 0.6], a = 0.16) {
    if (!steps.dust) return;
    for (let i = 0; i < n; i++)
      emit(
        x + R() * 0.3,
        0.12,
        z + R() * 0.3,
        c.hx * c.v * 0.22 + R() * 2,
        0.6 + Math.random(),
        c.hz * c.v * 0.22 + R() * 2,
        0.7 + Math.random() * 0.7,
        0.5,
        3.2,
        col,
        a,
        -0.3,
      );
  }
  function spray(c, dt, k) {
    if (!steps.dust || look.uWet.value < 0.3 || c.v < 14) return;
    const f = clamp(c.v / (ride.electric ? 48 : 75), 0, 1),
      n = dt * k * (20 + 70 * f) * (ride.electric ? 0.75 : 1);
    let m = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
    while (m--) {
      const q = Math.random() < 0.5 ? -ride.wz : ride.wz,
        b = Math.random() * 0.4,
        wx = ride.wx + 0.3;
      emit(
        c.x - c.hx * (wx + b) - c.hz * q + R() * 0.35,
        0.25 + Math.random() * 0.35,
        c.z - c.hz * (wx + b) + c.hx * q + R() * 0.35,
        c.hx * c.v * (0.42 + R() * 0.2) - c.hz * q * 1.6 + R() * 1.5,
        1.6 + Math.random() * 2.6 * f,
        c.hz * c.v * (0.42 + R() * 0.2) + c.hx * q * 1.6 + R() * 1.5,
        0.55 + Math.random() * 0.7,
        0.55,
        3.6 + 3 * f,
        [0.5, 0.5, 0.52],
        0.1 + 0.09 * f,
        1.1,
      );
    }
  }
  function dust(dt) {
    for (let i = 0; i < PN; i++) {
      const p = P[i];
      if (p.l <= 0) {
        ps[i * 2] = 0;
        pc[i * 4 + 3] = 0;
        continue;
      }
      p.l -= dt;
      p.vy -= p.grav * dt;
      const dr = p.a > 0 ? Math.exp(-dt * 1.6) : 1;
      p.vx *= dr;
      p.vz *= dr;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.03) {
        p.y = 0.03;
        p.vy *= -0.4;
      }
      p.size += p.grow * dt;
      const k = clamp(p.l / p.L, 0, 1);
      pp.set([p.x, p.y, p.z], i * 3);
      ps[i * 2] = p.size;
      ps[i * 2 + 1] = p.r;
      pc.set([...p.col, p.a * k * (p.a > 0 ? Math.min(1, (1 - k) * 8 + 0.1) : 1)], i * 4);
    }
    for (const k in pg.attributes) pg.attributes[k].needsUpdate = true;
  }

  /* ── realism steps ── */
  const steps = {};
  let level = 0,
    goal = 12,
    tour = 0,
    mix = {},
    wet = 0;
  function setLevel(n) {
    level = n;
    Object.assign(steps, {
      leaf: n > 0,
      tex: n > 1,
      sky: n > 2,
      shadow: n > 3,
      ao: n > 4,
      refl: n > 5,
      rub: n > 6,
      haze: n > 7,
      crowd: n > 8,
      dust: n > 9,
      blur: n > 10,
      grade: n > 11,
    });
    world.groups.treesReal.visible = world.grass.group.visible = steps.leaf;
    world.groups.treesFlat.visible = !steps.leaf;
    world.groups.crowd.visible = steps.crowd;
    suns.forEach((l) => (l.castShadow = steps.shadow));
    wide.shadow.needsUpdate = true;
    views.forEach((v) => (v.blob.visible = !steps.shadow));
    tell({ level: n });
    wake();
  }
  const F = [new THREE.Color("#b9d3e6"), new THREE.Color("#b3b0a6"), new THREE.Color("#9aa3a8")],
    S0 = [new THREE.Color("#ffffff"), new THREE.Color("#ffcb8f"), new THREE.Color("#ffd0a0")];
  function ease(dt, now) {
    const k = now ? 1 : 1 - Math.exp(-dt * 5),
      f = (o, v) => (o.value = Math.abs(o.value - v) < 0.004 ? v : lerp(o.value, v, k));
    f(look.uTex, +steps.tex);
    f(look.uSky, +steps.sky);
    f(look.uRefl, +steps.refl);
    f(look.uRub, +steps.rub);
    f(look.uWet, wet && steps.sky ? 1 : 0);
    for (const q of ["ao", "blur", "grade", "haze", "shadow"]) {
      mix[q] ??= { value: 0 };
      f(mix[q], +steps[q]);
    }
    post.on.ao = mix.ao.value;
    post.on.blur = calm ? 0 : mix.blur.value;
    post.on.grade = mix.grade.value;
    post.on.shaft = mix.haze.value;
    const s = look.uSky.value,
      w = look.uWet.value;
    scene.environment = envs[w > 0.5 ? 1 : 0];
    scene.fog.density = lerp(0.00003, lerp(0.00016, 0.00034, w), mix.haze.value);
    scene.fog.color.copy(F[0]).lerp(F[1].clone().lerp(F[2], w), s);
    sun.intensity = lerp(2.6, lerp(7.6, 3.6, w), s);
    sun.color.copy(S0[0]).lerp(S0[1].clone().lerp(S0[2], w), s);
    hemi.intensity = lerp(1.5, lerp(0.42, 0.3, w), s);
    scene.environmentIntensity = lerp(0.35, lerp(1.15, 1.0, w), s);
  }
  function buildUp() {
    show();
    setLevel(0);
    tour = calm ? 0 : 2.6;
    if (calm) setLevel(12);
  }

  /* ── modes ── */
  const CAMS = ["chase", "onboard", "trackside", "cinema"];
  let cam = 0;
  function nextCam() {
    cam = (cam + 1) % 4;
    snap = true;
    tell({ camera: CAMS[cam] });
    wake();
  }
  function drive() {
    tour = 0;
    if (level < 12) setLevel(12);
    if (cam > 1) {
      cam = 3;
      nextCam();
    }
    mode = "race";
    race = 0;
    lights = 0;
    lapT = 0;
    best = 0;
    done = false;
    letGo();
    grid();
    audio();
    tell({ mode, finished: false, best: 0, time: 0, lap: 1, lights: 0 });
    wake();
  }
  function show() {
    mode = "show";
    tour = 0;
    letGo();
    parade();
    world.lamps.forEach((l) => l.material.color.set("#200"));
    tell({ mode, finished: false, lights: 0 });
    wake();
  }
  function weather(on) {
    wet = on ? 1 : 0;
    tell({ wet: !!wet });
    if (level < 3) {
      setLevel(12);
      tour = 0;
    }
    wake();
  }
  function setCar(k) {
    if (!RIDES[k] || k === rideKey) return;
    garage(k);
    setLevel(level);
    mode === "race" ? drive() : parade();
    wake();
  }

  /* ── sound: a small V6 made of oscillators ── */
  let ac = null,
    snd = false,
    eng;
  function audio() {
    if (!snd || ac) return;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const out = ac.createGain(),
        lp = ac.createBiquadFilter(),
        sh = ac.createWaveShaper();
      out.gain.value = 0;
      lp.type = "lowpass";
      lp.Q.value = 1.2;
      sh.curve = new Float32Array(256).map((_, i) => Math.tanh((i / 128 - 1) * 2.4));
      const os = [
        [1, "sawtooth", 0.34],
        [0.5, "square", 0.2],
        [1.5, "sawtooth", 0.16],
        [3, "triangle", 0.12],
      ].map(([m, t, g]) => {
        const o = ac.createOscillator(),
          q = ac.createGain();
        o.type = t;
        q.gain.value = g;
        o.connect(q).connect(sh);
        o.start();
        return [o, m];
      });
      const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate),
        d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ns = ac.createBufferSource();
      ns.buffer = nb;
      ns.loop = true;
      const nf = ac.createBiquadFilter(),
        ng = ac.createGain();
      nf.type = "bandpass";
      nf.frequency.value = 900;
      ng.gain.value = 0;
      ns.connect(nf).connect(ng).connect(out);
      ns.start();
      sh.connect(lp).connect(out).connect(ac.destination);
      eng = { out, lp, os, ng };
    } catch {
      ac = null;
    }
  }
  function sound(on) {
    snd = on;
    tell({ sound: snd });
    audio();
    if (ac) snd && running ? ac.resume() : ac.suspend();
  }
  function hum() {
    if (!ac || !snd) return;
    const t = ac.currentTime;
    if (ride.electric) {
      const f = 60 + me.v * 21,
        L = clamp((me.kw || 0) / 80, 0, 1);
      eng.os.forEach(([o], i) =>
        o.frequency.setTargetAtTime(f * [1, 2.01, 3.98, 8.02][i], t, 0.03),
      );
      eng.lp.frequency.setTargetAtTime(500 + me.v * 60 + L * 2400, t, 0.05);
      eng.out.gain.setTargetAtTime(me.v > 0.5 ? 0.045 + 0.05 * L : 0.0, t, 0.1);
      eng.ng.gain.setTargetAtTime(clamp(me.v / 46, 0, 1) * 0.7 + (me.lock ? 0.6 : 0), t, 0.08);
      return;
    }
    const f = 70 + me.rpm * 235;
    for (const [o, m] of eng.os) o.frequency.setTargetAtTime(f * m, t, 0.03);
    eng.lp.frequency.setTargetAtTime(
      700 + me.rpm * (inp.gas || mode === "show" ? 4200 : 1500),
      t,
      0.05,
    );
    eng.out.gain.setTargetAtTime(0.1, t, 0.1);
    eng.ng.gain.setTargetAtTime(clamp(me.v / 90, 0, 1) * 0.5 + (me.lock ? 0.5 : 0), t, 0.08);
  }

  /* ── map ── */
  let mx = null,
    mapPts; // the page can hand over a canvas of 184 by 500
  {
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (let i = 0; i < T.N; i++) {
      a = Math.min(a, T.X[i]);
      b = Math.max(b, T.X[i]);
      c = Math.min(c, T.Z[i]);
      d = Math.max(d, T.Z[i]);
    }
    const k = 228 / (d - c);
    mapPts = (x, z) => [(x - (a + b) / 2) * k + 46, (z - c) * k + 11];
  }
  function drawMap() {
    if (!mx) return;
    mx.setTransform(2, 0, 0, 2, 0, 0);
    mx.clearRect(0, 0, 92, 250);
    mx.lineJoin = "round";
    for (const [w, c] of [
      [5, "rgba(0,0,0,.45)"],
      [2.4, "#fff"],
    ]) {
      mx.beginPath();
      for (let i = 0; i < T.N; i += 12) {
        const [x, y] = mapPts(T.X[i], T.Z[i]);
        i ? mx.lineTo(x, y) : mx.moveTo(x, y);
      }
      mx.closePath();
      mx.lineWidth = w;
      mx.strokeStyle = c;
      mx.stroke();
    }
    const dot = (x, z, c, r) => {
      const [a, b] = mapPts(x, z);
      mx.beginPath();
      mx.arc(a, b, r, 0, 7);
      mx.fillStyle = c;
      mx.fill();
      mx.lineWidth = 1.2;
      mx.strokeStyle = "#111";
      mx.stroke();
    };
    RIV.forEach((r) => {
      const p = place(r.s, r.d);
      dot(p.x, p.z, ride.dots[r.i], 3);
    });
    dot(me.x, me.z, ride.dots[0], 4.6);
  }

  /* ── update ── */
  let acc = 0,
    camP = V(0, 0, 0),
    camL = V(0, 0, 0),
    fov = 60,
    shake = 0,
    hud = 0,
    prev = null;
  function sim(dt) {
    clock += dt;
    look.uTime.value = clock;
    if (mode === "show") {
      // the pack circulates on its own
      me.lap = me.lap | 0;
      const all = [me, ...RIV];
      const m = { s: me.s, d: me.d, v: me.v, lap: me.lap, lane: me.lane || 0, pd: me.pd || 0 };
      rail(m, dt, 0.93, RIV);
      const p = place(m.s, m.d),
        q = place(m.s + 0.5, m.d);
      let hx = p.tx - p.tz * m.pd,
        hz = p.tz + p.tx * m.pd,
        l = Math.hypot(hx, hz);
      const a0 = me.v;
      Object.assign(me, m, { x: p.x, z: p.z, hx: hx / l, hz: hz / l });
      const k = get(T.K, m.s);
      me.ay = lerp(me.ay, k * m.v * m.v, 0.1);
      me.ax = lerp(me.ax, (m.v - a0) / dt, 0.08);
      me.slip = lerp(me.slip, clamp(k * 2.2, -0.09, 0.09), 0.1);
      me.steer = lerp(me.steer, clamp(k * 14, -1, 1), 0.12);
      const g = clamp((me.v * 3.6) / 345, 0, 1) * 8;
      me.gear = Math.max(1, Math.ceil(g));
      me.kw = clamp(((me.ax + T.dragA(me.v)) * T.CAR.mass * me.v) / 1000, 0, T.CAR.power / 1000);
      me.rpm = lerp(me.rpm, 0.45 + 0.55 * (g % 1), 0.15);
      me.hit = me.off = me.lock = 0;
      // keep the pack together so there is always something to watch
      RIV.forEach((r, i) => {
        const gap = total(r) - total(me),
          w = [78, 48, 25, -20, -44][i];
        rail(r, dt, 0.93 + clamp((w - gap) * 0.004, -0.12, 0.1), all);
      });
    } else {
      read();
      inp.wet = wet;
      if (lights < 6) {
        lights += dt * 1.15;
        world.lamps.forEach((l, i) =>
          l.material.color
            .set(lights > i + 1 && lights < 6 ? "#ff2a12" : "#200")
            .multiplyScalar(lights > i + 1 && lights < 6 ? 4 : 1),
        );
        tell({ lights: Math.min(6, Math.floor(lights)) });
        me.rpm = lerp(me.rpm, inp.gas ? 0.95 : 0.35, 0.1);
      } else {
        race += dt;
        acc += dt;
        const l0 = me.lap;
        while (acc >= STEP) {
          step(me, done ? { steer: 0, gas: 0.35, brake: 0, assist: true } : inp);
          acc -= STEP;
          if (me.hit > 1.5) {
            shake = Math.min(0.5, me.hit * 0.05);
            const p = place(me.s, me.d + Math.sign(me.d) * 1.0);
            spark(p.x, 0.5, p.z, Math.min(26, (me.hit * 2) | 0), me);
          }
        }
        lapT += dt;
        if (me.lap > l0) {
          if (l0 >= 0) {
            best = best ? Math.min(best, lapT) : lapT;
            tell({ best });
          }
          lapT = 0;
          if (me.lap >= laps && !done) finish();
        }
        const mine = total(me);
        RIV.forEach((r) =>
          rail(r, dt, r.skill * (1 + clamp((mine - total(r)) / 2600, -0.09, 0.03)), [me, ...RIV]),
        );
        bump();
      }
    }
    // effects
    const c = me,
      rx = -c.hz,
      rz = c.hx;
    if (c.off > 0.3 && c.v > 8)
      for (const q of [-ride.wz, ride.wz])
        smoke(
          c.x - c.hx * ride.wx + rx * q,
          c.z - c.hz * ride.wx + rz * q,
          c,
          1,
          [0.34, 0.3, 0.19],
          0.22,
        );
    if (c.lock)
      for (const q of [-ride.wz, ride.wz])
        smoke(c.x + c.hx * ride.wx + rx * q, c.z + c.hz * ride.wx + rz * q, c, 1);
    if (c.v > 76 && Math.random() < dt * 7) spark(c.x - c.hx * 1.2, 0.05, c.z - c.hz * 1.2, 9, c);
    for (const r of RIV)
      if (r.v > 76 && Math.random() < dt * 3) {
        const p = place(r.s, r.d);
        spark(p.x, 0.05, p.z, 8, { hx: p.tx, hz: p.tz, v: r.v });
      }
    spray(c, dt, 1);
    for (const r of RIV) {
      const g = Math.abs(total(r) - total(me));
      if (g < 260) {
        const p = place(r.s, r.d);
        spray({ x: p.x, z: p.z, hx: p.tx, hz: p.tz, v: r.v }, dt, g < 90 ? 1 : 0.5);
      }
    }
    dust(dt);
    const kd = c.d > 0 ? c.d - get(T.WR, c.s) : -c.d - get(T.WL, c.s),
      onK = kd > -1 && kd < 0.9 && get(c.d > 0 ? T.KR : T.KL, c.s) > 0.5;
    views[0].bob = onK ? 0.02 + 0.012 * Math.sin(clock * 70) : 0;
    if (onK && c.v > 12) shake = Math.max(shake, 0.035);
    heat.value = clamp(
      heat.value + dt * ((c.ax < -9 ? 1.5 : 0) * (1 - heat.value) - 0.38 * heat.value),
      0,
      1,
    );
    pose(
      views[0],
      c.x,
      c.z,
      c.hx,
      c.hz,
      c.slip,
      clamp(c.ay * 0.0009, -0.03, 0.03),
      clamp(c.ax * 0.00055, -0.022, 0.012),
      c.steer * clamp(18 / Math.max(c.v, 8), 0.12, 1),
      c.v * dt,
    );
    if (mfeMats.tsal) mfeMats.tsal.emissiveIntensity = (clock * 3) % 1 < 0.5 ? 7 : 0.6;
    const braking = c.ax < -6;
    c.g = braking;
    views[0].light.emissiveIntensity = braking ? 9 : (clock * 5) % 1 < 0.5 ? 1 : 3;
    for (const r of RIV) {
      const p = place(r.s, r.d),
        k = get(T.K, r.s);
      let hx = p.tx - p.tz * r.pd,
        hz = p.tz + p.tx * r.pd;
      const l = Math.hypot(hx, hz);
      r.yaw = lerp(r.yaw, k, 0.1);
      pose(
        views[r.i],
        p.x,
        p.z,
        hx / l,
        hz / l,
        clamp(r.yaw * 2.2, -0.09, 0.09),
        clamp(r.yaw * r.v * r.v * 0.0009, -0.03, 0.03),
        0,
        clamp(r.yaw * 12, -1, 1),
        r.v * dt,
      );
    }
  }
  function finish() {
    done = true;
    tell({ finished: true, position: position() });
  }
  const position = () => 1 + RIV.filter((r) => total(r) > total(me)).length;
  let cut_ = false,
    shot = { t: 0, k: 0 },
    focusD = 10,
    aper = 0;
  function trackside(c, span = 130) {
    // stand at the barrier just ahead, on whichever side has a clear view across the track
    const at = Math.round((c.s + 40) / span) * span,
      key = span + ":" + at;
    if (trackside.key === key && !snap) return [trackside.p, key];
    const open_ = (p, s) => {
      let n = 0;
      for (const u of [-30, 0, 35, 60]) {
        const q = place(s + u, get(T.RL, s + u));
        for (let t = 0.12; t < 0.95; t += 0.09) {
          const x = lerp(p.x, q.x, t),
            z = lerp(p.z, q.z, t),
            k = T.locate(x, z, at, 170),
            i = k.i;
          if (k.d < T.WR[i] + T.BR[i] + 0.3 && k.d > -T.WL[i] - T.BL[i] - 0.3) n++;
        }
      }
      return n;
    };
    let best = null,
      bs = -1;
    for (const o of [0, -35, 30, 55])
      for (const sd of [1, -1]) {
        const s = at + o,
          i = Math.round((((s % LEN) + LEN) % LEN) / T.DS) % T.N,
          p = place(s, sd > 0 ? T.WR[i] + T.BR[i] - 0.7 : -T.WL[i] - T.BL[i] + 0.7),
          v = open_(p, c.s) - (o ? 1 : 0) + (T.K[i] * sd < -0.002 ? 2 : 0);
        if (v > bs) {
          bs = v;
          best = { x: p.x, z: p.z };
        }
      }
    trackside.key = key;
    trackside.p = best;
    return [best, key];
  }
  function shoot(dt) {
    const c = me,
      slow = snap ? 1 : 1 - Math.exp(-dt * 5),
      tall = clamp(1.15 - camera.aspect, 0, 0.65),
      lk = V(0, 0, 0);
    aper = 0;
    let up = 0,
      kind = cam === 3 ? null : cam;
    if (cam === 3) {
      shot.t -= dt;
      if (shot.t <= 0 || snap) {
        shot.k = (shot.k + 1) % 6;
        shot.t = [7, 5, 6, 5, 7, 5][shot.k];
        cut_ = true;
      }
      kind = ["t", "front", "low", "wheel", "t2", "heli"][shot.k];
    }
    const s = views[0].g.rotation.y,
      bx = -Math.cos(s),
      bz = Math.sin(s);
    if (kind === 0) {
      const back = ride.back + c.v * 0.01 + tall * 1.7 * ride.s,
        h = ride.h + tall * 0.9 * ride.s;
      if (!camP.h || snap) camP.h = [c.hx, c.hz];
      const a = 1 - Math.exp(-dt * 7);
      camP.h = [lerp(camP.h[0], c.hx, a), lerp(camP.h[1], c.hz, a)];
      const l = Math.hypot(...camP.h),
        hx = camP.h[0] / l,
        hz = camP.h[1] / l;
      camP.set(c.x - hx * back, h, c.z - hz * back);
      lk.set(c.x + hx * 9, 0.92 - tall * 0.9, c.z + hz * 9);
      camL.copy(lk);
      fov = lerp(fov, 50 + c.v * (ride.electric ? 0.3 : 0.2) + tall * 16, slow);
      focusD = 60;
      aper = 0.0;
    } else if (kind === 1) {
      camP.set(c.x + bx * ride.eye[0], ride.eye[1], c.z + bz * ride.eye[0]);
      camL.lerp(lk.set(c.x + bx * 20, ride.electric ? -2.2 : 0.55, c.z + bz * 20), snap ? 1 : 0.6);
      fov = lerp(fov, (ride.electric ? 72 : 66) + c.v * 0.1 + tall * 14, slow);
    } else if (kind === 2 || kind === "t" || kind === "t2") {
      const [p, at] = trackside(c, kind === "t2" ? 110 : 140);
      camP.set(p.x, kind === "t2" ? 0.45 : 2.4, p.z);
      camL.lerp(lk.set(c.x + c.hx * 1.5, 0.6, c.z + c.hz * 1.5), snap || camP.q !== at ? 1 : 0.5);
      if (camP.q !== at) {
        camP.q = at;
        cut_ = true;
      }
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      fov = clamp(
        2 * Math.atan(((kind === "t2" ? 4.6 : 6) * (ride.s * 0.4 + 0.6)) / Math.max(d, 4)) * 57.3,
        11,
        78,
      );
      focusD = d;
      aper = clamp(5 / fov, 0.0, 0.42);
    } else {
      const t = clock,
        O = {
          front: [-7.5 + Math.sin(t * 0.3) * 0.6, 2.6, 0.95, 1.5, 0, 0.55, 30],
          low: [5.2, -1.9, 0.42, -3, 0.4, 0.45, 46],
          wheel: [-0.15, 1.42, 0.62, -3.4, 0.55, 0.38, 62],
          heli: [14, 9, 13, -2, 0, 0, 36],
        }[kind];
      const [a, b, h, la, lb, lh, f] = O.map((v, k) =>
        k < 5 && kind !== "heli" ? v * ride.s * (k === 2 ? 1.12 : 1) : v,
      );
      camP.set(c.x - bx * a - bz * b, h, c.z - bz * a + bx * b);
      camL.set(c.x - bx * la - bz * lb, lh, c.z - bz * la + bx * lb);
      fov = f + tall * 18;
      focusD = camP.distanceTo(V(c.x, 0.5, c.z));
      aper = kind === "front" ? 0.55 : kind === "heli" ? 0 : 0.22;
      up = kind === "wheel" ? 0.02 : 0;
    }
    if (test.free) {
      const [p, l, f] = test.free;
      camP.copy(p);
      camL.copy(l);
      fov = f;
      shake = 0;
      aper = 0;
      kind = "heli";
    }
    shake *= Math.exp(-dt * 6);
    const still = kind === 2 || kind === "t" || kind === "t2" || kind === "heli",
      j =
        (shake +
          Math.max(0, c.v - (ride.electric ? 26 : 55)) * 0.00022 +
          (c.off > 0.3 ? 0.03 : 0)) *
        (calm ? 0 : still ? 0.25 : 1);
    camera.position.copy(camP).add(V(R() * j, R() * j, R() * j));
    camera.position.y = Math.max(0.16, camera.position.y);
    camera.lookAt(camL);
    if (!still) camera.rotateZ(clamp(c.ay * -0.0006, -0.025, 0.025) * (calm ? 0 : 1) + up);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (snap || cut_) {
      post.first = true;
      wide.shadow.needsUpdate = true;
    }
    const jump = snap || cut_;
    cut_ = snap = false;
    // sunlight follows the action, snapped to whole shadow pixels so edges don't crawl
    const dir = camera.getWorldDirection(V(0, 0, 0)),
      fl = Math.hypot(dir.x, dir.z) || 1,
      aim = (l, ahead, ext, fromCam) => {
        const f = fromCam
            ? V(
                camera.position.x + (dir.x / fl) * ahead,
                0,
                camera.position.z + (dir.z / fl) * ahead,
              )
            : V(c.x + (dir.x / fl) * ahead, 0, c.z + (dir.z / fl) * ahead),
          g = (2 * ext) / l.shadow.mapSize.x;
        if (test.shade) f.set(test.shade[0], 0, test.shade[1]);
        const xx = V(0, 1, 0).cross(SUN).normalize(),
          yy = SUN.clone().cross(xx),
          a = Math.round(f.dot(xx) / g) * g,
          b = Math.round(f.dot(yy) / g) * g,
          d = f.dot(SUN);
        f.copy(xx).multiplyScalar(a).addScaledVector(yy, b).addScaledVector(SUN, d);
        l.target.position.copy(f);
        l.position.copy(f).addScaledVector(SUN, 320);
        l.target.updateMatrixWorld();
        l.updateMatrixWorld();
        return f;
      };
    shoot.f = aim(sun, still ? 0 : NEAR * 0.52, NEAR, false);
    shoot.n = (shoot.n | 0) + 1;
    if (jump || shoot.n % 4 === 0) {
      aim(wide, FAR * 0.58, FAR, true);
      wide.shadow.needsUpdate = true;
    }
    wide.shadow.radius = Q.taa ? shoot.n % 64 : 0;
    look.uFrame.value = wide.shadow.radius;
    world.update(camera, shoot.f, c.s);
    return jump;
  }
  function paintFrame(dt, all) {
    const j = shoot(dt);
    reflections(all || j);
    const w = look.uWet.value;
    post.render(scene, camera, {
      shutter: clamp((0.55 * (1 / 60)) / Math.max(dt, 0.004), 0.2, 1.2),
      focus: focusD,
      aperture: aper,
      lights: suns,
      sun: SUN,
      sunSeen: SUNV,
      rays: lerp(0.42, 0.55, w),
      rayColor: sun.color.clone().multiplyScalar(sun.intensity * 0.26),
      dt,
      flare: lerp(1, 0.5, w),
    });
  }
  function readout(dt) {
    hud += dt;
    if (hud < 0.1) return;
    hud = 0;
    if (ride.electric && mode === "race")
      me.kw = clamp(((me.ax + T.dragA(me.v)) * T.CAR.mass * me.v) / 1000, 0, 80);
    // Before the start line it is still January 1.
    const along = me.lap < 0 ? 0 : me.s / LEN,
      ahead = (options.goals?.flags ?? []).findIndex((f) => f.place > along);
    tell({
      month: Math.min(11, Math.floor(along * 12)),
      next: ahead,
      position: done ? news.position : position(),
      speed: Math.round(me.v * 3.6),
      kilowatts: ride.electric ? Math.round(me.kw || 0) : null,
      gear: ride.electric ? null : me.gear,
      ...(mode === "race" ? { lap: clamp(me.lap + 1, 1, laps), time: me.lap < 0 ? 0 : lapT } : {}),
    });
    drawMap();
  }

  /* ── size, and a quality step-down when frames come slowly ── */
  let ratio = Math.min(devicePixelRatio || 1, Q.dpr),
    tier = 0;
  function resize() {
    const w = panel.clientWidth,
      h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    fn = 0;
    const a = Math.round(w * ratio),
      b = Math.round(h * ratio);
    post.size(a, b);
    for (const t of [mraw, mirror])
      t.setSize(Math.max(8, Math.round(a * Q.planar)), Math.max(8, Math.round(b * Q.planar)));
    camera.aspect = w / h;
    puff.material.uniforms.h.value = h * ratio * 0.9;
  }
  function slower() {
    // The first step only lowers the resolution, so skip it when that is low already.
    tier += tier === 0 && ratio <= 1 ? 2 : 1;
    const d = [
      () => {
        ratio = Math.min(ratio, 1);
      },
      () => {
        Q.planarDry = false;
        Q.shafts = false;
        Q.lod0 = Math.min(Q.lod0, 20);
        Q.lod1 = Math.min(Q.lod1, 80);
      },
      () => {
        suns.forEach((l) => {
          l.shadow.mapSize.setScalar(1024);
          l.shadow.map?.dispose();
          l.shadow.map = null;
        });
        wide.shadow.needsUpdate = true;
      },
      () => {
        ratio = 0.75;
        Q.dof = false;
        Q.ao = false;
      },
      () => {
        ratio = 0.6;
        world.grass.group.traverse((o) => {
          if (o.isMesh) o.layers.disableAll();
        });
      },
    ][tier - 1];
    d?.();
    resize();
  }
  let last = 0,
    fa = 0,
    fn = 0,
    running = false,
    seen = false,
    ended = false,
    ready = false,
    raf = 0,
    woken = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000 || 0.016;
    last = now;
    const dt = Math.min(raw, 0.05);
    if (!calm || mode === "race" || fn < 3) {
      sim(dt);
      if (tour > 0) {
        tour -= dt;
        if (tour <= 0 && level < 12) {
          setLevel(level + 1);
          tour = level < 12 ? 2.9 : 0;
        }
      }
    }
    ease(dt);
    hum();
    readout(dt);
    paintFrame(dt);
    fn++;
    if (raw < 0.25) {
      fa += raw;
      if (fn % 45 === 0) {
        const fps = 45 / fa;
        fa = 0;
        if (fn >= 90 && fps < (touch ? 28 : 40) && tier < 5 && auto) slower();
      }
    }
    // With reduced motion the picture is still, so stop drawing once it has settled.
    if (calm && mode === "show" && tour <= 0 && fn > 30 && now - woken > 1500) {
      cancelAnimationFrame(raf);
      running = false;
    }
  }
  /** Runs only while someone can see it. */
  function runOrPause() {
    const run = ready && seen && !document.hidden && !ended;
    if (run && !running) {
      running = true;
      last = woken = performance.now();
      fa = 0;
      fn = 0;
      raf = requestAnimationFrame(frame);
      if (snd) ac?.resume();
    } else if (!run && running) {
      running = false;
      cancelAnimationFrame(raf);
      letGo();
      ac?.suspend();
    }
  }
  function wake() {
    fn = 0;
    woken = performance.now();
    runOrPause();
  }
  const watchSize = new ResizeObserver(() => {
      resize();
      if (ready && !ended) {
        paintFrame(0.016);
        wake();
      }
    }),
    watchScreen = new IntersectionObserver((e) => {
      seen = e.at(-1).isIntersecting;
      runOrPause();
    });
  const test = { free: null, shade: null };
  function stop() {
    if (ended) return;
    ended = true;
    runOrPause();
    cancelAnimationFrame(raf);
    tidy.abort();
    watchSize.disconnect();
    watchScreen.disconnect();
    ac?.close();
    ac = null;
    const free = (m) => {
      for (const k in m) if (m[k]?.isTexture) m[k].dispose();
      m.dispose();
    };
    scene.traverse((o) => {
      o.geometry?.dispose();
      [o.material].flat().forEach((m) => m && free(m));
      if (o.isInstancedMesh) o.dispose();
    });
    for (const k in tex) tex[k].dispose?.();
    for (const k in look) {
      if (look[k].value?.isTexture) look[k].value.dispose();
    }
    suns.forEach((l) => l.shadow.map?.dispose());
    envs.forEach((t) => t.dispose());
    cube?.dispose();
    mraw.dispose();
    mirror.dispose();
    post.dispose();
  }

  /**
   * Gets every program ready a few at a time, and draws each one once. All at
   * once would jam the graphics card and freeze the whole page for seconds.
   */
  async function prepare() {
    const drawn = [],
      kinds = new Map();
    scene.traverse((o) => {
      if (!o.isMesh && !o.isPoints) return;
      drawn.push([o, o.layers.mask, o.frustumCulled]);
      const kind = [o.material].flat().map((m) => m.uuid) + !!o.isInstancedMesh + !!o.instanceColor;
      if (!kinds.has(kind)) kinds.set(kind, o);
    });
    const all = [...kinds.values()],
      passes = post.passes(),
      steps_ = all.length / BATCH + passes.length;
    let n = 0;
    const next = async () => {
      tell({ loading: 0.6 + (0.38 * ++n) / steps_ });
      await pause();
      check();
    };
    for (const [o] of drawn) {
      o.layers.mask = 0;
      o.frustumCulled = false;
    }
    try {
      for (let i = 0; i < all.length; i += BATCH) {
        const some = all.slice(i, i + BATCH);
        renderer.setRenderTarget(post.scene);
        const waits = some.map((o) => renderer.compileAsync(o, camera, scene));
        renderer.setRenderTarget(null);
        await Promise.all(waits);
        check();
        for (const o of some) o.layers.mask = 1;
        wide.shadow.needsUpdate = true;
        renderer.setRenderTarget(post.scene);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        for (const o of some) o.layers.mask = 0;
        await next();
      }
    } finally {
      for (const [o, mask, culled] of drawn) {
        o.layers.mask = mask;
        o.frustumCulled = culled;
      }
    }
    for (const [m, target] of passes) {
      renderer.setRenderTarget(target);
      await renderer.compileAsync(new THREE.Mesh(post.quad.geometry, m), post.cam);
      check();
      renderer.setRenderTarget(null);
      await next();
    }
  }

  resize();
  parade();
  setLevel(calm ? 12 : (options.level ?? 12));
  ease(0, true);
  // Prepare everything the full look needs before showing it, so nothing stutters
  // later. On a first visit the graphics card can need many seconds for this, so
  // it happens in the background and the page stays usable.
  if (!lab) {
    const want = level;
    setLevel(12);
    ease(0, true);
    for (const t of Object.values(tex)) {
      renderer.initTexture(t);
      await pause();
      check();
    }
    await prepare();
    check();
    sim(0.016);
    paintFrame(0.016, true);
    await pause();
    check();
    paintFrame(0.016, true);
    setLevel(want);
    ease(0, true);
  }
  panel.append(renderer.domElement);
  watchSize.observe(panel);
  watchScreen.observe(panel);
  document.addEventListener("visibilitychange", runOrPause, on);
  if (lab)
    Object.assign(test, {
      THREE,
      T,
      scene,
      camera,
      renderer,
      post,
      Q,
      me: () => me,
      RIV,
      views,
      look,
      suns,
      setLevel,
      drive,
      show,
      ease,
      sim,
      key,
      inp,
      nextCam,
      position,
      weather,
      garage,
      setCar,
      shot,
      state: () => ({ mode, lights, race, done, best, lapT, cam, level, wet, running, tier }),
      jump(s, ahead = [26, 50, 78, -20, -44]) {
        me = Object.assign(newCar(s, get(T.RL, s)), { v: get(T.VREF, s) * 0.9 });
        RIV.forEach((r, i) => {
          const q = (((s + ahead[i]) % LEN) + LEN) % LEN;
          Object.assign(r, {
            s: q,
            lap: 0,
            d: get(T.RL, q),
            v: get(T.VREF, q) * 0.9,
            lane: 0,
            pd: 0,
          });
        });
        snap = true;
      },
      /** One finished frame of a film. */
      film(dt) {
        sim(dt);
        ease(dt);
        paintFrame(dt);
      },
      /** The same moment again, with its own haze. */
      still(fog) {
        if (fog) scene.fog.density = fog;
        cut_ = false;
        wide.shadow.needsUpdate = true;
        shoot.n = 3;
        paintFrame(0.0165);
      },
      settle(n = 6, a = true) {
        for (let i = 0; i < n; i++) {
          sim(0.004);
          ease(0, true);
          paintFrame(0.0165, a && i === 0);
        }
        hud = 1;
        readout(0);
      },
    });
  return {
    stop,
    begin() {
      ready = !lab;
      tell({ ready: true, loading: 1 });
      runOrPause();
    },
    drive,
    watch: show,
    buildUp,
    setLevel(n) {
      tour = 0;
      setLevel(clamp(Math.round(n), 0, 12));
    },
    nextCamera: nextCam,
    setCar,
    setWet: weather,
    setAssists(v) {
      inp.assist = v;
      tell({ assists: v });
    },
    setSound: sound,
    press(k, v) {
      if (PRESS[k]) key[PRESS[k]] = v ? 1 : 0;
    },
    drawMapOn(c) {
      mx = c?.getContext("2d") ?? null;
      drawMap();
    },
    test,
  };
}
