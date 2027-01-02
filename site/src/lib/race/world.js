/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars */
// Circuit, island and city. Surfaces use photographed materials; the shared look uniforms dial realism up step by step.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "./track.js";
import { V, look, patch, std, noiseTexture, FONT } from "./gfx.js";
import { loadTrees, buildTrees, buildGrass } from "./flora.js";
const { N, DS, LEN, X, Z, TX, TZ, K, WR, WL, BR, BL, KR, KL, RL, place, get, clamp, lerp } = T;
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  rr = (a, b) => a + (b - a) * rnd();
const canvas = (w, h, f) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/* ── coordinates: traced from OpenStreetMap at 1.674 m per pixel, two overlapping views ── */
const A = (px, py) => [-346 + (px - 550) * 1.674, -(1266 - (py - 523.5) * 1.674)],
  B = (px, py) => [-189 + (px - 550) * 1.674, -(211 - (py - 523.5) * 1.674)];
const ISLAND = [
  A(462, -150),
  A(470, 55),
  A(492, 200),
  A(500, 330),
  A(505, 430),
  A(480, 560),
  A(463, 690),
  A(420, 765),
  A(408, 850),
  A(401, 935),
  B(308, 300),
  B(312, 400),
  B(330, 475),
  B(355, 545),
  B(395, 632),
  B(440, 702),
  B(500, 772),
  B(580, 846),
  B(650, 887),
  B(720, 914),
  B(790, 937),
  B(850, 962),
  B(880, 900),
  B(850, 840),
  B(735, 392),
  B(690, 215),
  B(655, 55),
  A(712, 500),
  A(665, 250),
  A(625, 55),
  A(560, -150),
];
const BASIN = [
  A(548, 155),
  A(607, 165),
  A(645, 360),
  A(695, 600),
  B(655, 180),
  B(693, 361),
  B(740, 590),
  B(778, 780),
  B(725, 800),
  B(717, 700),
  B(692, 520),
  B(652, 330),
  A(702, 860),
  A(657, 660),
  A(604, 440),
  A(588, 330),
  A(563, 200),
];
const LAKE = [
  B(500, 372),
  B(520, 372),
  B(530, 322),
  B(588, 322),
  B(598, 420),
  B(605, 470),
  B(602, 520),
  B(607, 560),
  B(598, 600),
  B(612, 680),
  B(598, 748),
  B(575, 762),
  B(545, 740),
  B(527, 690),
  B(530, 642),
  B(507, 640),
  B(502, 560),
  B(490, 520),
  B(457, 498),
  B(457, 478),
  B(490, 468),
  B(505, 440),
  B(505, 395),
];
const HELENE = [
  A(365, 55),
  A(385, 170),
  A(415, 300),
  A(393, 420),
  A(350, 600),
  A(312, 720),
  A(300, 800),
  A(250, 862),
  A(190, 820),
  A(130, 700),
  A(60, 560),
  A(20, 380),
  A(20, 55),
  A(40, -250),
  A(150, -480),
  A(300, -420),
  A(350, -200),
];
const EAST = [
  [-140, -2300],
  [213, -995],
  [363, 420],
  [640, 1400],
  [7000, 1400],
  [7000, -4600],
  [-900, -4600],
];
const WEST = [
  [-1650, 700],
  [-1500, 40],
  [-1560, -420],
  [-1780, -900],
  [-1900, -1700],
  [-2000, -3200],
  [-2500, -5200],
  [-9000, -5200],
  [-9000, 3600],
  [-1900, 3600],
  [-1700, 1800],
];
const inside = (p, x, z) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [d, e] = p[j];
    if (b > z !== e > z && x < ((d - a) * (z - b)) / (e - b) + a) c = !c;
  }
  return c;
};
const onIsland = (x, z) => inside(ISLAND, x, z) && !inside(BASIN, x, z) && !inside(LAKE, x, z);
const shapeOf = (p, holes = []) => {
  const s = new THREE.Shape(p.map((q) => new THREE.Vector2(q[0], -q[1])));
  s.holes = holes.map((h) => new THREE.Path(h.map((q) => new THREE.Vector2(q[0], -q[1]))));
  return s;
};

/** ribbon along the track; f(i,j) gives [offset, height, u] for column j */
function ribbon(cols, f, step = 1, extra) {
  const p = [],
    a = [],
    b = [],
    ix = [],
    M = Math.floor(N / step);
  for (let i = 0; i <= M; i++) {
    const k = (i * step) % N,
      s = i === M ? LEN : k * DS;
    for (let j = 0; j < cols; j++) {
      const [d, y] = f(k, j);
      p.push(X[k] - TZ[k] * d, y, Z[k] + TX[k] * d);
      a.push(s, d, RL[k]);
      b.push(...(extra ? extra(k, j) : [0, 0, 0, 0]));
    }
  }
  for (let i = 0; i < M; i++)
    for (let j = 0; j < cols - 1; j++) {
      const q = i * cols + j,
        r = q + cols;
      ix.push(q, q + 1, r, q + 1, r + 1, r);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("trk", new THREE.Float32BufferAttribute(a, 3));
  g.setAttribute("ext", new THREE.Float32BufferAttribute(b, 4));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** cut a long ribbon into pieces so the ones out of view are skipped */
function pieces(g, mat, parent, n = 24, o = {}) {
  const c = g.index.count,
    per = Math.ceil(c / n / 6) * 6,
    ix = g.index.array;
  for (let i = 0; i < c; i += per) {
    const h = new THREE.BufferGeometry();
    for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    h.setIndex(new THREE.BufferAttribute(ix.slice(i, i + per), 1));
    const b = new THREE.Box3(),
      v = V(0, 0, 0);
    for (let j = i; j < Math.min(i + per, c); j += 3)
      b.expandByPoint(v.fromBufferAttribute(g.attributes.position, ix[j]));
    h.boundingBox = b;
    h.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
    h.boundingSphere.radius += 6;
    const m = new THREE.Mesh(h, mat);
    Object.assign(m, o);
    parent.add(m);
  }
}

export async function buildWorld(scene, renderer, tex, Q, base) {
  seed = 11; // the same stands and buildings every time
  const W = new THREE.Group();
  scene.add(W);
  const out = { W, groups: {} };
  const grp = (n) => {
    const g = new THREE.Group();
    W.add(g);
    out.groups[n] = g;
    return g;
  };
  const mesh = (g, m, p = W, o = {}) => {
    const q = new THREE.Mesh(g, m);
    Object.assign(q, o);
    p.add(q);
    return q;
  };

  /* water */
  const water = std(
    { color: "#12363f", roughness: 0.1 },
    {
      key: "water",
      mirror: true,
      color: `vec2 p=vW.xz;float dist=length(vW-cameraPosition),far=clamp(dist/1500.,0.,1.);
     vec4 a=nz(p*.031+vec2(uTime*.010,uTime*.006)),b=nz(p*.0093-vec2(uTime*.0035,-uTime*.005)),c=nz(p*.0011),e=nz(p*.11+vec2(-uTime*.03,uTime*.02));
     vec2 q=(a.ba-.5)*.42+(b.ba-.5)*.62+(e.ba-.5)*.30*(1.-smoothstep(20.,160.,dist));bump=vec3(q.x,0.,q.y)*mix(.42,.10,sqrt(far));diffuseColor.rgb*=mix(1.,.55+.7*c.g,uTex);mirrorK=1.-smoothstep(500.,1400.,dist);`,
      rough:
        "roughnessFactor=mix(roughnessFactor,.24,smoothstep(100.,1600.,length(vW-cameraPosition)));",
    },
  );
  mesh(new THREE.PlaneGeometry(18000, 18000).rotateX(-Math.PI / 2), water, W).position.y = -1.7;

  /* land */
  const GRASS = `vec2 p=vW.xz;float dist=length(vW-cameraPosition);vec4 a=nz(p*.11),b=nz(p*.013),c=nz(p*.0021);float gn=1.-smoothstep(25.,130.,dist);
     vec3 g1=texture2D(tGrassC,p*.62).rgb,g2=texture2D(tGrassC,p.yx*.171+.37).rgb;vec4 gN=texture2D(tGrassN,p*.62);
     vec3 g=mix(vec3(.092,.150,.032),vec3(.190,.238,.066),b.g);g=mix(g,vec3(.29,.255,.11),smoothstep(.55,.85,c.g)*.5);
     float gl=dot(g1,vec3(.3,.6,.1))/.085*.6+dot(g2,vec3(.3,.6,.1))/.085*.4;g*=mix(mix(1.,gl,.45),mix(.35,1.,gN.b)*gl,gn);g*=1.-.40*uWet;
     bump=vec3(gN.r-.5,0.,gN.g-.5)*1.5*gn;occl=mix(1.,gN.b,gn*.5);`;
  const land = std(
    { color: "#6fa34a", envMapIntensity: 0.7 },
    {
      key: "land",
      color:
        GRASS +
        `float sh=shade(p);g*=mix(1.,.60,sh);occl*=mix(1.,.55,sh);g=mix(g,vec3(.13,.095,.055)*(.5+a.r),sh*smoothstep(.45,.75,nz(p*.07).g)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,g,uTex);`,
    },
  );
  const flat = (s, y, m, p = W) => {
    const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return mesh(g, m, p, { receiveShadow: true });
  };
  flat(shapeOf(ISLAND, [BASIN, LAKE]), -0.12, land);
  const city = std(
    { color: "#7d9a68" },
    {
      key: "mainland",
      color: `vec4 b=nz(vW.xz*.0047),c=nz(vW.xz*.021);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.075,.11,.04),vec3(.21,.20,.175),smoothstep(.45,.6,b.g+.2*(c.r-.5))),uTex);`,
    },
  );
  flat(shapeOf(HELENE), -0.1, land);
  flat(shapeOf(EAST), -0.1, city);
  flat(shapeOf(WEST), -0.1, city);
  const stone = std(
    { color: "#a9a59b", side: 2 },
    {
      key: "stone",
      color: `vec2 q=vec2(vW.x+vW.z,vW.y);vec3 t=texture2D(tConcC,q*.35).rgb;vec4 a=nz(q*.16);diffuseColor.rgb*=mix(vec3(1.),t/.28*(.35+.8*a.g)*mix(.35,1.,smoothstep(-1.7,-.9,vW.y)),uTex);`,
    },
  );
  for (const P of [ISLAND, BASIN, LAKE, HELENE]) {
    const p = [],
      ix = [];
    P.concat([P[0]]).forEach(([x, z], i) => {
      p.push(x, -0.1, z, x, -2.4, z);
      if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    mesh(g, stone);
  }

  /* the track: one strip from barrier to barrier, with raised kerbs, painted in the shader */
  const TAR = `vec4 n1=nz(p*.23),n2=nz(p*.017);vec2 tu=p*.43;vec3 t1=texture2D(tTarC,tu).rgb,t2=texture2D(tTarC,vec2(tu.y,-tu.x)*.31+.2).rgb;vec4 tN=texture2D(tTarN,tu);vec4 tN2=texture2D(tTarN,p*1.31+.4);
     float near=1.-smoothstep(12.,95.,dist),close=1.-smoothstep(5.,26.,dist);
     vec3 tar=vec3(.108,.106,.103)*mix(1.,dot(t1,vec3(.333))/.040,mix(.35,.75,near))*mix(1.,dot(t2,vec3(.333))/.040,.45);tar*=mix(1.,.55+.9*n1.r,close*.5);float tr=mix(.74,tN.b*1.12,near);`;
  const eL = [-1, -0.45, -1.34, -1.16, -0.12, 0],
    KN = eL.length;
  const cols = [
    ...eL.map((v, i) => ["l", i]),
    ["c", 0.25],
    ["c", 0.5],
    ["c", 0.75],
    ...eL.map((v, i) => ["r", KN - 1 - i]),
  ];
  const strip = ribbon(
    cols.length,
    (i, j) => {
      const [k, v] = cols[j];
      if (k === "c") return [lerp(-WL[i], WR[i], v), 0];
      const w = k === "l" ? WL[i] : WR[i],
        b = k === "l" ? BL[i] : BR[i],
        q = k === "l" ? KL[i] : KR[i],
        h = q * [0, 0, 0, 0.052, 0.012, 0][v];
      const e =
        v === 0
          ? b
          : v === 1
            ? Math.max(b * 0.55, Math.min(b * 0.98, 1.45))
            : Math.min(b * 0.97 - 0.02 * (v - 2), -eL[v]);
      return [(k === "l" ? -1 : 1) * (w + e), h];
    },
    2,
    (i) => [WR[i], WL[i], KR[i], KL[i]],
  );
  const road = std(
    { color: "#ffffff", roughness: 0.86 },
    {
      key: "road",
      mirror: true,
      vert: "attribute vec3 trk;attribute vec4 ext;varying vec3 vT;varying vec4 vE;//main\nvT=trk;vE=ext;",
      head: "varying vec3 vT;varying vec4 vE;float gr=.8;",
      color: `float s=vT.x,d=vT.y,L=${LEN.toFixed(2)};${GRASS}${TAR}
     float e=min(vE.x-d,vE.y+d),side=step(0.,d),kerb=step(.5,mix(vE.w,vE.z,side)),aa=fwidth(d)*.75+1e-4,on=smoothstep(-aa,aa,e);
     vec4 n3=nz(vec2(s*.0021,d*.11)),n4=nz(vec2(s*.0007+.3,d*.37)),n5=nz(vec2(s*.013,d*.9));
     vec3 wn=texture2D(tWorn,vec2(s/17.,d/17.+.31)).rgb;float wl=dot(wn,vec3(.333))/.375;tar*=mix(1.,wl,.85);
     float ptc=smoothstep(.615,.622,n3.g),edgeP=ptc*(1.-smoothstep(.622,.632,n3.g));tar*=1.-.20*ptc;tar=mix(tar,vec3(.02),edgeP*.55*near);
     float jn=d+.25*(n2.g-.5),seam=max(band(jn,-.018,.018),band(jn-mix(-3.6,3.6,step(0.,d)),-.012,.012));tar=mix(tar,vec3(.018),seam*.65*near);
     vec4 cr=texture2D(tCrack,p*.24);float ck=smoothstep(.10,.32,length(cr.rg-.5))*smoothstep(.50,.62,n2.g)*near;tar*=1.-.55*ck;
     vec3 flatTar=vec3(.205,.21,.225);
     float r=abs(d-vT.z),rub=exp(-r*r/2.6)*.34+(exp(-pow(r-.82,2.)*9.))*.30;
     float skid=smoothstep(.66,.80,n4.g)*smoothstep(3.4,.4,r)*(.5+.5*n5.g);
     float ru=uRub*clamp(rub*(.75+.5*n3.g)+skid*.5,0.,.85);tar=mix(tar,vec3(.020,.019,.020),ru);
     float marb=uRub*uTex*near*step(.77,texture2D(uNoise,p*.9).r)*smoothstep(2.,3.4,r)*smoothstep(0.,.5,e)*.65;tar=mix(tar,vec3(.015),marb);
     float stain=smoothstep(.70,.82,nz(p*.047+.6).g);tar*=1.-.22*stain;
     vec3 t=mix(flatTar*mix(1.,.8,uRub*rub),tar,uTex);
     float chip=smoothstep(.30,.62,tN2.b+.35*(n1.r-.4));vec3 paint=mix(vec3(.80),mix(tar*1.2,vec3(.66,.65,.62)*(.75+.4*n1.r),mix(.94,mix(.55,1.,chip),near)),uTex);float pm=0.;
     pm=max(pm,band(e,.06,.20)*(1.-.45*uRub*uTex*rub));float back=mod(L-s,L);pm=max(pm,band(back,.2,.9)*step(.2,e));
     for(int i=0;i<10;i++){float b=back-(9.+8.*float(i));float lane=(mod(float(i),2.)<.5?1.:-1.)*2.4;float w=abs(d-lane);pm=max(pm,step(abs(b),4.)*(band(b,-.08,.08)*step(w,1.25)+band(w,1.13,1.25)*step(0.,b)*step(b,1.3)));}
     t=mix(t,paint,pm*mix(1.,1.-.5*ru,uTex));
     float kt=-e;float stripe=smoothstep(-.03,.03,sin(s*3.14159/1.5));vec3 kc=mix(vec3(.62,.028,.022),vec3(.74,.73,.70),stripe);kc*=mix(vec3(1.),(.55+.55*n1.r)*(t1/.045*.35+.65),uTex);kc=mix(kc,vec3(.03),uRub*uTex*(smoothstep(.5,.85,nz(vec2(s*.012,kt*.55+.2)).g)*.75+.12));
     float isK=kerb*step(0.,kt)*(1.-smoothstep(1.16-aa,1.16+aa,kt));
     float astro=kerb*step(1.16,kt)*(1.-smoothstep(2.05,2.08,kt));
     float apron=(1.-kerb)*step(0.,kt)*(1.-smoothstep(.55,.60+aa,kt+.12*(n2.g-.5)));
     vec3 base=mix(vec3(.435,.64,.29)*.62,g*mix(1.,.62,shade(p)),uTex);occl*=mix(1.,.62,shade(p)*(1.-on));
     base=mix(base,mix(vec3(.10,.30,.12),vec3(.020,.085,.040)*(.6+.8*a.r),uTex),astro);
     base=mix(base,mix(flatTar,vec3(.155,.148,.135)*(.55+.9*t1.r/.045*.5+.3*n1.r),uTex),apron*.9);
     float dust=uTex*smoothstep(2.0,.0,kt)*(1.-on)*(1.-isK)*(1.-astro)*(.25+.5*n1.g);base=mix(base,vec3(.215,.185,.13)*(.7+.6*n1.r),dust*.8);
     base=mix(base,kc,isK);
     float bar=min(vE.x-d,0.);diffuseColor.rgb=mix(base,t,on);
     float hard=max(max(on,isK),apron*.7);vec3 tb=vec3(tN.r-.5,0.,tN.g-.5)*1.1*near+vec3(tN2.r-.5,0.,tN2.g-.5)*.8*close+vec3(cr.r-.5,0.,cr.g-.5)*1.6*ck;
     bump=mix(bump,tb*(1.-.45*ru)*(1.-.4*pm),hard);occl=mix(occl,1.,hard);gr=mix(.92,tr*(1.-.22*ru)-.10*pm,hard);
     if(isK>.5){float w=fract(s*2.2);bump+=vec3(1.,0.,1.)*(w<.8?.10:-.42)*near*.5;gr=.62;}
     // a drying track: standing water off line, a dry groove on it
     float pud=smoothstep(.50,.66,nz(p*.021+.13).g*.75+nz(p*.083).g*.25+.10*smoothstep(2.2,.2,e)),dryl=exp(-r*r/3.2)*(.72+.4*n3.g);
     wetness=uWet*hard*clamp(.86+.35*pud-.62*dryl,0.,1.);float wat=uWet*hard*pud*(1.-smoothstep(.25,.6,dryl));
     diffuseColor.rgb*=mix(1.,.40,wetness);gr=mix(gr,.30,wetness);gr=mix(gr,.035,wat);bump*=mix(1.,.55,wetness);bump*=1.-.94*wat;bump+=vec3(sin(p.x*3.+uTime*2.),0.,cos(p.y*3.3+uTime*1.7))*.006*wat;
     mirrorK=hard*mix(.55,1.,wetness);`,
      rough: "roughnessFactor=gr;",
    },
  );
  pieces(strip, road, W, 22, { receiveShadow: true });

  /* barriers, fence and posts */
  const wallMat = std(
    { color: "#c9c7c1", side: 2, roughness: 0.8 },
    {
      key: "wall",
      live: true,
      vert: "attribute vec3 trk;varying vec3 vT;//main\nvT=trk;",
      head: "varying vec3 vT;",
      color: `float s=vT.x,dist=length(vW-cameraPosition),near=1.-smoothstep(20.,110.,dist);vec2 q=vec2(s*.31,vW.y*.31);vec3 k1=texture2D(tConcC,q).rgb,k2=texture2D(tConcC,q*.27+.4).rgb;vec4 kn=texture2D(tConcN,q);vec4 a=nz(vec2(s*.09,vW.y*.35)),b=nz(vec2(s*.011,vW.y*.12+.4));float j=band(mod(s,4.),0.,.035);
     vec3 c=vec3(.42,.41,.385)*mix(1.,dot(k1,vec3(.333))/.27,.75)*mix(1.,dot(k2,vec3(.333))/.27,.8)*(.80+.38*b.g);c=mix(c,vec3(.03),j*.8);
     float drip=smoothstep(.52,.80,nz(vec2(s*.21,vW.y*.05+.3)).r)*smoothstep(.2,1.,vW.y);c*=1.-.38*drip;c*=mix(.42,1.,smoothstep(0.,.42,vW.y+.22*(a.g-.5)));
     float blk=floor(s/24.),pick=fract(sin(blk*12.98)*43758.5),painted=step(.52,pick);
     vec3 pc=pick>.86?vec3(.50,.035,.028):pick>.70?vec3(.026,.075,.25):vec3(.62,.61,.58);
     float zone=painted*step(.12,vW.y)*step(vW.y,.93),wear=smoothstep(.10,.22,nz(vec2(s*.41,vW.y*1.7)).g*.6+nz(vec2(s*1.3,vW.y*4.1)).r*.35+.10*smoothstep(.1,.5,vW.y));
     c=mix(c,mix(c*.9,pc*(.62+.55*b.g)*(.8+.3*a.r),wear),zone);
     float sc=uRub*(smoothstep(.60,.80,nz(vec2(s*.0045,vW.y*.5)).g)*smoothstep(.8,.3,vW.y)*.8+smoothstep(.72,.8,nz(vec2(s*.021,vW.y*2.3+.7)).r)*.5);c=mix(c,vec3(.022),sc*.8);
     c*=1.-uWet*.45*smoothstep(.75,.0,vW.y+.4*(b.g-.5));
     diffuseColor.rgb=mix(mix(vec3(.62),pc*1.1,zone),c,uTex);bump=vec3(kn.r-.5+a.b-.5,0.,kn.g-.5+a.a-.5)*.45*near;occl=mix(.5,1.,smoothstep(0.,.6,vW.y));`,
      rough: "roughnessFactor=mix(roughnessFactor,.32,uWet*.7);",
    },
  );
  const fenceMat = patch(
    new THREE.MeshStandardMaterial({
      color: "#787f84",
      roughness: 0.42,
      metalness: 0.7,
      transparent: true,
      depthWrite: false,
      side: 2,
    }),
    {
      key: "fence",
      vert: "attribute vec3 trk;varying vec3 vT;//main\nvT=trk;",
      head: "varying vec3 vT;",
      color: `vec2 q=vec2(vT.x,vW.y)/.085;vec2 w=max(fwidth(q),1e-4);vec2 g=abs(fract(q)-.5);vec2 l2=smoothstep(.5-.035-w,vec2(.5),g)*step(w,vec2(.55));float l=max(l2.x,l2.y);
     float cable=band(mod(vW.y-1.05,.75),0.,.03);float frame=band(mod(vT.x,4.),0.,.05);float k=max(mix(l*.62,.085,smoothstep(.22,.6,max(w.x,w.y))),max(cable,frame)*.75);diffuseColor.a=k*mix(.6,1.,uTex);`,
    },
  );
  const posts = [];
  for (const s of [1, -1]) {
    const w = (i) => (s > 0 ? WR[i] + BR[i] : -WL[i] - BL[i]);
    pieces(
      ribbon(
        5,
        (i, j) => [w(i) + s * [-0.1, 0.0, 0.03, 0.3, 0.36][j], [0, 0.42, 1.02, 1.02, 0][j]],
        2,
      ),
      wallMat,
      W,
      22,
      { castShadow: true, receiveShadow: true },
    );
    pieces(
      ribbon(4, (i, j) => [w(i) + s * [0.18, 0.18, 0.02, -0.42][j], [1.0, 3.2, 3.65, 3.95][j]], 2),
      fenceMat,
      W,
      22,
      { renderOrder: 4 },
    );
    for (let q = 0; q < LEN; q += 4) {
      const i = Math.round(q / DS) % N;
      posts.push([q, w(i) + s * 0.22, s]);
    }
  }
  {
    const g = mergeGeometries([
        new THREE.BoxGeometry(0.1, 2.5, 0.1).translate(0, 2.0, 0),
        new THREE.BoxGeometry(0.09, 0.54, 0.09).rotateX(-0.42).translate(0, 3.47, -0.1),
        new THREE.BoxGeometry(0.09, 0.52, 0.09).rotateX(-1.02).translate(0, 3.83, -0.41),
      ]),
      m = new THREE.InstancedMesh(
        g,
        std({ color: "#53585c", roughness: 0.5, metalness: 0.45 }, { key: "post" }),
        posts.length,
      ),
      o = new THREE.Object3D();
    posts.forEach(([s, d, sd], i) => {
      const p = place(s, d);
      o.position.set(p.x, 0, p.z);
      o.rotation.y = Math.atan2(-p.tz, p.tx) + (sd < 0 ? Math.PI : 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.frustumCulled = false;
    m.castShadow = true;
    W.add(m);
  }

  /* objects aligned with the track */
  const turn = (o, s, d, y = 0) => {
    const p = place(s, d);
    o.position.set(p.x, y, p.z);
    o.rotation.y = Math.atan2(-p.tz, p.tx);
    return o;
  }; // local +x runs with the lap, +z is right
  const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const plain = (color, rough = 0.7, metal = 0, o = {}) =>
    std(
      { color, roughness: rough, metalness: metal, ...o },
      {
        key: "plain",
        color:
          "vec4 a=nz(vec2(vW.x+vW.z,vW.y*1.3)*.05);diffuseColor.rgb*=mix(1.,.80+.36*a.g,uTex);",
      },
    );
  const C = {
    conc: plain("#b9b7b0"),
    white: plain("#e4e2dc", 0.5),
    dark: plain("#24272b", 0.5, 0.2),
    steel: plain("#8b9196", 0.4, 0.6),
    red: plain("#c62f22", 0.5),
    blue: plain("#1f4a8c", 0.5),
    glass: std(
      { color: "#23323c", roughness: 0.08, metalness: 0.5 },
      {
        key: "glass",
        color:
          "float g=band(mod(vW.x+vW.z,3.),0.,.12)+band(mod(vW.y,3.2),0.,.14);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),clamp(g,0.,1.)*.7);",
      },
    ),
    gold: plain("#c9a662", 0.3, 0.6),
  };
  const solid = (geos, m, s, d, y = 0, p = W) => {
    const q = mesh(Array.isArray(geos) ? mergeGeometries(geos) : geos, m, p, {
      castShadow: true,
      receiveShadow: true,
    });
    return turn(q, s, d, y);
  };
  const sign = (txt, bg, fg, w = 1024, h = 96) =>
    new THREE.MeshStandardMaterial({
      roughness: 0.75,
      side: 2,
      map: canvas(w, h, (x) => {
        x.fillStyle = bg;
        x.fillRect(0, 0, w, h);
        x.fillStyle = fg;
        x.font = `600 ${h * 0.72}px ${FONT.name}`;
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillText(txt, w / 2, h * 0.54, w * 0.94);
      }),
    });

  // wall lettering, on straight pieces only
  {
    const S = [
      sign("MONTRÉAL", "#b3261e", "#fff"),
      sign("CIRCUIT GILLES-VILLENEUVE", "#f1efe8", "#16181b"),
      sign("ÎLE NOTRE-DAME", "#17386e", "#fff"),
      sign("PARC JEAN-DRAPEAU", "#1d5c3c", "#fff"),
    ];
    let k = 0;
    for (let s = 60; s < LEN - 60; s += 62)
      for (const side of [1, -1]) {
        let ok = 1;
        for (let q = -8; q <= 8; q += 2) if (Math.abs(get(K, s + q)) > 0.0016) ok = 0;
        if (s > 3960 && s < 4100) ok = 0;
        if (!ok || k++ % 3) continue;
        const i = Math.round(s / DS) % N,
          d = side > 0 ? WR[i] + BR[i] - 0.09 : -WL[i] - BL[i] + 0.09;
        const m = solid(new THREE.PlaneGeometry(9.6, 0.8), S[((k / 3) | 0) % 4], s, d, 0.54);
        m.castShadow = false;
        if (side > 0) m.rotation.y += Math.PI;
      }
    // the wall at the last corner
    for (const [s, t] of [
      [4030, "BIENVENUE"],
      [4046, "AU QUÉBEC"],
    ]) {
      const i = Math.round(s / DS) % N,
        m = solid(
          new THREE.PlaneGeometry(14, 0.86),
          sign(t, "#1f55a5", "#fff", 1400, 86),
          s,
          WR[i] + BR[i] - 0.12,
          0.54,
        );
      m.rotation.y += Math.PI;
      m.castShadow = false;
    }
  }

  // start gantry, footbridges
  const span = (s, h, txt, bg, fg) => {
    const i = Math.round((((s % LEN) + LEN) % LEN) / DS) % N,
      r = WR[i] + BR[i] + 1.2,
      l = WL[i] + BL[i] + 1.2,
      w = r + l,
      mid = (r - l) / 2;
    solid(
      [
        box(1.6, 0.25, w, 0, h),
        box(1.6, 0.25, w, 0, h + 2.2),
        ...[...Array(9)].map((_, q) => box(0.12, 2.2, 0.12, 0, h + 1.1, -w / 2 + (w * q) / 8)),
        box(0.7, h + 2.2, 0.7, 0, (h + 2.2) / 2, -w / 2),
        box(0.7, h + 2.2, 0.7, 0, (h + 2.2) / 2, w / 2),
      ],
      C.steel,
      s,
      mid,
    );
    for (const f of [-1, 1]) {
      const m = solid(
        new THREE.PlaneGeometry(w * 0.92, 1.9),
        sign(txt, bg, fg, 1024, 128),
        s,
        mid,
        h + 1.15,
      );
      m.rotation.y += (f * Math.PI) / 2;
      m.translateZ(0.86);
    }
  };
  span(1, 6.4, "GRAND PRIX · MONTRÉAL", "#101214", "#f1efea");
  span(1560, 6.2, "ÎLE NOTRE-DAME", "#17386e", "#fff");
  span(3250, 6.4, "MONTRÉAL", "#b3261e", "#fff");
  {
    const g = [];
    for (let i = 0; i < 5; i++) g.push(box(0.25, 0.9, 0.42, -1.05, 0, (i - 2) * 0.75));
    out.lampBox = solid(g, C.dark, 1, 0, 5.7);
    out.lamps = [];
    for (let i = 0; i < 5; i++) {
      const m = mesh(
        new THREE.SphereGeometry(0.17, 14, 10),
        new THREE.MeshBasicMaterial({ color: "#200" }),
      );
      turn(m, -0.15, (i - 2) * 0.75, 5.6);
      out.lamps.push(m);
    }
  }

  /* pit lane, pit building and tower on the left of the start straight */
  {
    const tarmac = std(
      { color: "#fff", roughness: 0.86 },
      {
        key: "tarmac",
        mirror: true,
        color: `${GRASS}${TAR}tar*=.95*(.8+.4*n2.g);diffuseColor.rgb=mix(vec3(.24,.245,.25),tar,uTex);bump=vec3(tN.r-.5,0.,tN.g-.5)*near;occl=1.;wetness=uWet*(.6+.4*smoothstep(.45,.6,n2.g));diffuseColor.rgb*=1.-.55*wetness;mirrorK=mix(.5,1.,uWet);`,
        rough: "roughnessFactor=mix(.84,mix(.30,.05,smoothstep(.5,.62,nz(vW.xz*.021).g)),uWet);",
      },
    );
    const M = 180,
      p = [],
      ix = [];
    for (let i = 0; i <= M; i++) {
      const s = 4040 + i * 2.5,
        k = Math.round((s % LEN) / DS) % N,
        q = -(WL[k] + BL[k]);
      for (const d of [q - 0.35, q - 32]) {
        const a = place(s, d);
        p.push(a.x, -0.02, a.z);
      }
      if (i) ix.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i, 2 * i + 1, 2 * i - 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {
      g.setIndex(ix.reverse());
      g.computeVertexNormals();
    }
    mesh(g, tarmac, W, { receiveShadow: true });
    const L = 290,
      b = [box(L, 0.5, 17.6, 0, 5.0), box(L, 0.35, 19, 0, 10.6, -0.6), box(L, 5, 1, 0, 2.5, -8)],
      d0 = -(WL[0] + BL[0] + 23);
    for (let i = 0; i <= 29; i++) b.push(box(0.7, 5, 16, -L / 2 + i * 10, 2.5));
    for (let i = 0; i <= 58; i++) b.push(box(0.14, 5.2, 0.35, -L / 2 + i * 5, 7.8, 8.1));
    solid(b, C.white, 4245, d0);
    solid([box(L - 6, 4.9, 13.4, 0, 7.75, 0.6)], C.glass, 4245, d0);
    solid([box(L - 4, 4.6, 0.3, 0, 2.4, -5)], C.dark, 4245, d0);
    solid(
      [
        box(L, 0.09, 0.09, 0, 6.35, 8.9),
        box(L, 0.06, 0.06, 0, 6.0, 8.9),
        box(L, 0.06, 0.06, 0, 5.65, 8.9),
      ],
      C.steel,
      4245,
      d0,
    );
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.8, 1.6) });
    const gl = mesh(
      mergeGeometries(
        [...Array(29)].map((_, i) =>
          mergeGeometries([
            box(7.6, 0.06, 0.25, -L / 2 + 5 + i * 10, 4.55, 4),
            box(7.6, 0.06, 0.25, -L / 2 + 5 + i * 10, 4.55, -1),
          ]),
        ),
      ),
      glow,
    );
    turn(gl, 4245, d0);
    out.glow = [gl];
    const col = ["#c62f22", "#1f4a8c", "#e8e4da", "#0f7f86", "#e08a1e", "#20242a"];
    for (let c = 0; c < 6; c++) {
      const l = [],
        m = [];
      for (let i = c; i < 29; i += 6) {
        l.push(box(8.6, 1.0, 0.22, -L / 2 + 5 + i * 10, 4.45, 8.1));
        l.push(box(0.25, 3.4, 9, -L / 2 + 5 + i * 10 - 4.3, 1.7, 1));
        m.push(box(3.2, 1.9, 0.3, -L / 2 + 3 + i * 10, 1.0, -4.4));
        m.push(box(1.0, 1.1, 0.8, -L / 2 + 7.2 + i * 10, 0.55, -2.5));
      }
      solid(l, plain(col[c], 0.45), 4245, d0);
      solid(m, C.dark, 4245, d0);
    }
    solid([box(330, 0.95, 0.4, 0, 0.5)], C.conc, 4245, d0 + 14.5);
    solid(
      [...Array(12)].map((_, i) =>
        mergeGeometries([
          box(3.4, 0.12, 1.6, -130 + i * 23, 2.55),
          box(0.1, 2.1, 0.1, -131.5 + i * 23, 1.5, 0.7),
          box(0.1, 2.1, 0.1, -128.5 + i * 23, 1.5, 0.7),
          box(2.6, 0.7, 0.12, -130 + i * 23, 1.8, -0.6),
        ]),
      ),
      C.dark,
      4245,
      d0 + 14,
    );
    solid([box(12, 24, 12, 0, 12)], C.white, 4110, d0 - 2);
    solid([box(15, 4.4, 15, 0, 20.5)], C.glass, 4110, d0 - 2);
    solid([box(16, 0.5, 16, 0, 23), box(16, 0.5, 16, 0, 18)], C.white, 4110, d0 - 2);
  }

  /* grandstands: scaffolded rows that follow the track, with people in them */
  const crowd = grp("crowd"),
    STANDS = [
      [4030, 4358 + 70, 1, 3, 13, 1],
      [330, 425, -1, 5, 13, 0],
      [150, 232, 1, 3, 9, 0],
      [2612, 2708, -1, 4, 13, 0],
      [2790, 2990, 1, 3, 10, 0],
      [3800, 3915, -1, 3, 9, 0],
      [1165, 1235, 1, 4, 8, 0],
      [3420, 3520, 1, 4, 8, 0],
    ],
    seats = [];
  out.stands = STANDS;
  const tarp = ["#1b3f7d", "#b3261e", "#e9e6df", "#1d5c3c"].map((c) =>
    std(
      { color: c, roughness: 0.65, side: 2 },
      {
        key: "tarp",
        color:
          "vec4 a=nz(vec2(vW.x+vW.z,vW.y*.6)*.06);diffuseColor.rgb*=mix(1.,.78+.4*a.g,uTex);bump=vec3(a.b-.5,0.,a.a-.5)*.9;",
      },
    ),
  );
  for (const [si, [a, b, side, gap, rows, roof]] of STANDS.entries()) {
    const n = Math.round((b - a) / 10),
      g = [],
      rf = [],
      se = [],
      sc = [],
      tp = [];
    for (let q = 0; q < n; q++) {
      const s = a + (q + 0.5) * 10,
        i = Math.round((((s % LEN) + LEN) % LEN) / DS) % N,
        d0 = side > 0 ? WR[i] + BR[i] + gap : -WL[i] - BL[i] - gap,
        o = new THREE.Object3D();
      const far = 1 + Math.max(0, -side * K[i]) * (gap + rows * 0.45);
      turn(o, s, d0);
      if (side < 0) o.rotation.y += Math.PI;
      o.updateMatrix();
      const put = (x, l) => {
          x.applyMatrix4(o.matrix);
          l.push(x);
        },
        w = 10.1 * far,
        D = rows * 0.86,
        H = 1.7 + rows * 0.46;
      for (let r = 0; r < rows; r++) {
        put(box(w, 0.07, 0.88, 0, 1.9 + r * 0.46, r * 0.86), g);
        put(box(w, 0.4, 0.05, 0, 1.7 + r * 0.46, r * 0.86 - 0.42), g);
        put(box(w * 0.98 - 1.1, 0.06, 0.38, -0.55, 2.32 + r * 0.46, r * 0.86 + 0.16), se);
        put(box(w * 0.98 - 1.1, 0.3, 0.05, -0.55, 2.52 + r * 0.46, r * 0.86 + 0.36), se);
      }
      put(box(w, 0.06, 0.06, 0, 3.0, -0.48), sc);
      put(box(w, 0.05, 0.05, 0, 2.6, -0.48), sc);
      put(box(w, 0.85, 0.05, 0, 1.75, -0.52), tp);
      put(box(w, 0.07, 0.07, 0, H + 1.25, D), sc);
      put(box(w, 0.05, 0.05, 0, H + 0.8, D), sc);
      put(box(w, 2.4, 0.04, 0, H - 1.2, D + 0.06), tp);
      for (let c = 0; c < 3; c++) {
        const x = -w / 2 + (w * c) / 3;
        for (let r = 0; r <= rows; r += 3) {
          const z = r * 0.86 - 0.3,
            h = 1.8 + r * 0.46;
          put(box(0.07, h, 0.07, x, h / 2, z), sc);
          if (r) {
            const l = Math.hypot(2.58, h * 0.8);
            put(
              new THREE.BoxGeometry(0.05, l, 0.05)
                .rotateX(-Math.atan2(2.58, h * 0.8))
                .translate(x, h * 0.45, z - 1.29),
              sc,
            );
          }
        }
        put(box(0.07, H + 1.3, 0.07, x, (H + 1.3) / 2, D), sc);
      }
      if (roof) {
        put(box(w, 0.22, D * 1.12, 0, 4.9 + H, D * 0.46), rf);
        put(box(0.32, H + 4.9, 0.32, -w / 2, (H + 4.9) / 2, D + 0.5), sc);
        for (const z of [0.05, 0.3, 0.55, 0.8, 1]) put(box(w, 0.12, 0.12, 0, 4.6 + H, D * z), sc);
        put(
          new THREE.BoxGeometry(0.16, D * 1.1, 0.16)
            .rotateX(Math.PI / 2 - 0.0)
            .translate(-w / 2, 4.45 + H, D * 0.5),
          sc,
        );
      }
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < Math.floor((w - 1.2) / 0.55); c++)
          if (rnd() < 0.9)
            seats.push(
              V(-w / 2 + 0.35 + c * 0.55 + rr(-0.06, 0.06), 1.94 + r * 0.46, r * 0.86 + 0.1)
                .applyMatrix4(o.matrix)
                .toArray()
                .concat(o.rotation.y + rr(-0.25, 0.25)),
            );
    }
    for (const e of [0, n - 1]) {
      const s = a + (e + 0.5) * 10,
        i = Math.round((((s % LEN) + LEN) % LEN) / DS) % N,
        o = new THREE.Object3D();
      turn(o, s, side > 0 ? WR[i] + BR[i] + gap : -WL[i] - BL[i] - gap);
      if (side < 0) o.rotation.y += Math.PI;
      o.updateMatrix();
      const x = (e ? 1 : -1) * (side > 0 ? 1 : -1) * 5.1,
        sh = new THREE.Shape(
          [
            [-0.5, 1.2],
            [-0.5, 2.6],
            [rows * 0.86, 2.7 + rows * 0.46],
            [rows * 0.86, rows * 0.46 - 0.2],
          ].map((q) => new THREE.Vector2(...q)),
        );
      tp.push(
        new THREE.ShapeGeometry(sh)
          .rotateY(-Math.PI / 2)
          .translate(x, 0, 0)
          .applyMatrix4(o.matrix),
      );
    }
    const mm = (l, m, c = true) => {
      if (l.length)
        mesh(mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g))), m, W, {
          castShadow: c,
          receiveShadow: true,
        });
    };
    mm(g, C.steel);
    mm(se, [C.blue, C.red, C.gold, C.blue, C.red, C.blue, C.red, C.blue][si], false);
    mm(rf, C.white);
    mm(sc, C.steel);
    mm(tp, tarp[si % 4]);
  }
  {
    // people: three poses, a simpler shape for those far away
    const part = (g, p) => {
        g = g.index ? g.toNonIndexed() : g;
        g.deleteAttribute("uv");
        g.setAttribute(
          "part",
          new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(p), 1),
        );
        return g;
      },
      tube = (a, b, r, p, n = 5) => {
        const d = b.clone().sub(a),
          g = new THREE.CylinderGeometry(r * 0.8, r, d.length(), n, 1);
        g.applyQuaternion(
          new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()),
        );
        const c = a.clone().add(b).multiplyScalar(0.5);
        return part(g.translate(c.x, c.y, c.z), p);
      };
    const body = (hip, sit, arms) => {
      const l = [],
        ch = hip + 0.52;
      l.push(
        part(
          new THREE.CylinderGeometry(0.19, 0.15, 0.5, 7, 1)
            .scale(1, 1, 0.62)
            .translate(0, hip + 0.27, 0),
          0,
        ),
        part(
          new THREE.SphereGeometry(0.185, 7, 4, 0, 6.3, 0, 1.6)
            .scale(1, 0.42, 0.62)
            .translate(0, hip + 0.51, 0),
          0,
        ),
        part(
          new THREE.SphereGeometry(0.105, 8, 6).scale(0.9, 1.15, 1).translate(0, ch + 0.19, 0),
          1,
        ),
        part(
          new THREE.SphereGeometry(0.118, 8, 4, 0, 6.3, 0, 1.5)
            .scale(0.92, 1.08, 1.05)
            .translate(0, ch + 0.215, 0.012),
          3,
        ),
        tube(V(0, ch - 0.02, 0), V(0, ch + 0.12, 0), 0.055, 1),
      );
      for (const s of [-1, 1]) {
        if (sit)
          l.push(
            tube(V(s * 0.09, hip + 0.03, 0), V(s * 0.11, hip + 0.05, -0.42), 0.085, 2),
            tube(V(s * 0.11, hip + 0.04, -0.42), V(s * 0.11, hip - 0.4, -0.4), 0.065, 2),
          );
        else l.push(tube(V(s * 0.09, hip + 0.03, 0), V(s * 0.1, 0, 0), 0.085, 2));
        const e = arms(s);
        l.push(tube(V(s * 0.2, hip + 0.48, 0), e[0], 0.052, 0), tube(e[0], e[1], 0.042, 1));
      }
      return mergeGeometries(l);
    };
    const poses = [
        body(0.42, true, (s) => [V(s * 0.27, 0.68, -0.06), V(s * 0.12, 0.56, -0.3)]),
        body(0.86, false, (s) => [V(s * 0.33, 1.58, -0.06), V(s * 0.24, 1.92, -0.1)]),
        body(0.86, false, (s) => [V(s * 0.27, 1.08, -0.1), V(s * 0.07, 1.32, -0.28)]),
      ],
      lo = part(
        new THREE.CylinderGeometry(0.18, 0.2, 0.62, 5, 1).scale(1, 1, 0.7).translate(0, 0.72, 0),
        0,
      ),
      lh = part(new THREE.IcosahedronGeometry(0.125, 0).translate(0, 1.16, 0), 1),
      lw = mergeGeometries([
        lo,
        lh,
        part(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 4, 1).translate(0, 0.24, -0.12), 2),
      ]);
    const mat = patch(
      new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.82, envMapIntensity: 0.8 }),
      {
        key: "crowd",
        vert: "attribute float part;varying float vH;varying float vS;//main\nvH=part;vS=fract(sin(instanceMatrix[3].x*12.98+instanceMatrix[3].z*78.2)*43758.5);",
        head: "varying float vH,vS;",
        color: `vec3 skin=mix(vec3(.55,.34,.24),vec3(.13,.07,.045),smoothstep(.55,1.,vS));vec3 hair=vS<.45?mix(vec3(.05,.03,.02),vec3(.30,.19,.09),vS*2.):diffuseColor.rgb*.8;vec3 leg=mix(vec3(.05,.07,.13),vec3(.26,.23,.18),step(.6,fract(vS*7.)));diffuseColor.rgb=vH<.5?diffuseColor.rgb*(.8+.4*nz(vW.xy*1.3).g):vH<1.5?skin:vH<2.5?leg:hair;occl=mix(.55,1.,smoothstep(.0,.6,fract(vW.y/.46)));`,
      },
    );
    const old = mat.onBeforeCompile;
    mat.onBeforeCompile = (s) => {
      old(s);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfloat ph=fract(instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7);{float t=uTime*(2.2+ph*3.)+ph*40.;float up=step(.6,ph);transformed.y+=max(0.,sin(t))*.09*up;transformed.x+=sin(t*.5)*.05*position.y;transformed.z+=cos(t*.37)*.03*position.y;}",
        );
    };
    const cols = [
        "#a8332a",
        "#dedbd3",
        "#1d2025",
        "#e6e3dc",
        "#27507f",
        "#c07a2a",
        "#6d7277",
        "#b23a2e",
        "#1c5c4c",
        "#cfae45",
        "#8a8d90",
        "#323a47",
        "#d9d4c8",
        "#5b2230",
      ].map((c) => new THREE.Color(c)),
      by = {},
      o = new THREE.Object3D(),
      keep = seats.filter(() => rnd() < Q.crowd);
    keep.forEach((q) => {
      (by[Math.round(q[0] / 45) + "," + Math.round(q[2] / 45)] ??= []).push(q);
    });
    out.people = keep.length;
    out.crowdBlocks = [];
    for (const l of Object.values(by)) {
      const P = [[], [], []];
      l.forEach((q) => {
        const r = rnd();
        P[r < 0.52 ? 0 : r < 0.8 ? 2 : 1].push(q);
      });
      const B = { hi: [], lo: null, c: V(0, 0, 0) };
      const make = (geo, list, cast) => {
        const m = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((q, i) => {
          o.position.set(q[0], q[1], q[2]);
          o.rotation.y = q[3];
          o.scale.setScalar(0.88 + 0.22 * ((((q[0] * 7.1) % 1) + 1) % 1));
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
          m.setColorAt(
            i,
            cols[Math.abs((Math.sin(q[0] * 91 + q[2] * 17) * 1e4) | 0) % cols.length],
          );
        });
        m.computeBoundingSphere();
        m.receiveShadow = true;
        m.castShadow = cast;
        crowd.add(m);
        return m;
      };
      P.forEach((q, i) => {
        if (q.length) {
          const m = make(poses[i], q, true),
            n = q.length;
          m.layers.set(1);
          m.onBeforeShadow = (r, o, c, sc) => {
            m.count = sc.userData.near ? n : 0;
          };
          m.onAfterShadow = () => {
            m.count = n;
          };
          B.hi.push(m);
        }
      });
      B.lo = make(lw, l, false);
      B.c.copy(B.lo.boundingSphere.center);
      out.crowdBlocks.push(B);
    }
  }

  /* tyre walls where cars can run wide */
  {
    const list = [];
    for (const sd of [1, -1])
      for (let s = 0; s < LEN; s += 0.66) {
        const i = Math.round(s / DS) % N,
          b = sd > 0 ? BR[i] : BL[i];
        if (b < 7) continue;
        list.push([s, sd * ((sd > 0 ? WR[i] : WL[i]) + b - 0.42), sd]);
      }
    const ty = mergeGeometries(
        [0, 1, 2, 3].map((k) =>
          new THREE.TorusGeometry(0.215, 0.115, Q.crowd < 1 ? 6 : 9, Q.crowd < 1 ? 10 : 16)
            .rotateX(Math.PI / 2)
            .scale(1, 0.98, 1)
            .translate(0, 0.13 + k * 0.235, 0),
        ),
      ),
      belt = box(0.67, 0.92, 0.035, 0, 0.5, -0.345),
      m1 = std(
        { color: "#17181a", roughness: 0.88 },
        {
          key: "tyrewall",
          color:
            "vec4 a=nz(vec2(vW.x+vW.z,vW.y)*.8);diffuseColor.rgb*=.7+.7*a.g;occl=.45+.5*smoothstep(.1,.9,vW.y);",
        },
      ),
      m2 = std(
        { color: "#fff", roughness: 0.5 },
        {
          key: "belt",
          color:
            "vec4 a=nz(vec2(vW.x+vW.z,vW.y)*.31);diffuseColor.rgb*=mix(1.,.6+.6*a.g,uTex);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),uTex*smoothstep(.62,.8,nz(vec2((vW.x+vW.z)*.06,vW.y*.9)).g)*.7);",
        },
      );
    const o = new THREE.Object3D(),
      c = [new THREE.Color("#b3261e"), new THREE.Color("#e6e2d8"), new THREE.Color("#1f4a8c")],
      by = {};
    list.forEach((q) => (by[Math.floor(q[0] / 90) + "," + q[2]] ??= []).push(q));
    for (const l of Object.values(by)) {
      const a = new THREE.InstancedMesh(ty, m1, l.length),
        b = new THREE.InstancedMesh(belt, m2, l.length);
      l.forEach(([s, d, sd], i) => {
        const p = place(s, d);
        o.position.set(p.x, 0, p.z);
        o.rotation.y = Math.atan2(-p.tz, p.tx) + (sd < 0 ? Math.PI : 0);
        o.updateMatrix();
        a.setMatrixAt(i, o.matrix);
        b.setMatrixAt(i, o.matrix);
        b.setColorAt(i, c[Math.floor(s / 3.96) % 2 ? 1 : Math.floor(s / 60) % 2 ? 0 : 2]);
      });
      for (const m of [a, b]) {
        m.computeBoundingSphere();
        m.castShadow = m.receiveShadow = true;
        W.add(m);
      }
      a.layers.set(1);
    }
  }

  /* braking boards, marshal light panels, screens */
  for (const c of [235, 712, 1233, 2671, 3893])
    for (const [k, d] of [
      ["150", 150],
      ["100", 100],
      ["50", 50],
    ]) {
      const s = c - d,
        i = Math.round(s / DS) % N,
        m = solid(
          new THREE.PlaneGeometry(1.5, 1.0),
          sign(k, "#f1efe8", "#16181b", 192, 128),
          s,
          -(WL[i] + BL[i] - 0.08),
          1.62,
        );
      m.rotation.y += -Math.PI / 2 + 0.45;
      m.material.side = 0;
      const bk = solid(box(1.56, 1.06, 0.05), C.dark, s, -(WL[i] + BL[i] - 0.08), 1.62);
      bk.rotation.y = m.rotation.y;
      bk.translateZ(-0.04);
    }
  {
    const on = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 3.2, 0.55) });
    out.panels = on;
    for (const s of [250, 760, 1280, 1700, 2080, 2450, 2760, 3100, 3560, 3930, 4200]) {
      const i = Math.round(s / DS) % N,
        d = WR[i] + BR[i] + 0.1;
      const f = solid([box(1.5, 1.05, 0.16, 0, 2.9), box(0.12, 2.6, 0.12, 0, 1.4)], C.dark, s, d);
      f.rotation.y -= Math.PI / 2 - 0.5;
      const p = mesh(new THREE.PlaneGeometry(1.36, 0.9), on);
      turn(p, s, d, 2.9);
      p.rotation.y += -Math.PI / 2 + 0.5;
      p.translateZ(0.09);
    }
  }
  {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 432;
    const x = c.getContext("2d");
    x.fillStyle = "#0b1420";
    x.fillRect(0, 0, 768, 432);
    x.fillStyle = "#b3261e";
    x.fillRect(0, 0, 768, 58);
    x.fillStyle = "#fff";
    x.font = `600 38px ${FONT.name}`;
    x.fillText("GRAND PRIX · MONTRÉAL", 24, 43);
    x.strokeStyle = "#fff";
    x.lineWidth = 9;
    x.lineJoin = "round";
    x.beginPath();
    for (let i = 0; i < N; i += 16) {
      const a = (Z[i] + 1570) * 0.36 + 40,
        b = (X[i] + 575) * 0.42 + 110;
      i ? x.lineTo(a, b) : x.moveTo(a, b);
    }
    x.closePath();
    x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.5, 1.5, 1.6) });
    for (const [s, d, r] of [
      [470, -26, 0.5],
      [2560, 24, -0.6],
      [3700, 24, -0.7],
      [120, -34, 0.9],
    ]) {
      const f = solid(
        [
          box(13.4, 7.7, 0.5, 0, 8.4),
          box(0.4, 5, 0.4, -5, 2.4),
          box(0.4, 5, 0.4, 5, 2.4),
          box(12, 0.3, 0.3, 0, 4.2),
        ],
        C.dark,
        s,
        d,
      );
      f.rotation.y -= Math.PI / 2 + r;
      const p = mesh(new THREE.PlaneGeometry(12.8, 7.2), m);
      p.position.copy(f.position);
      p.position.y = 8.4;
      p.rotation.y = f.rotation.y;
      p.translateZ(0.28);
    }
  }

  // casino and its annex, dome, bridge, housing blocks
  {
    const [x, z] = B(515, 295),
      g = [],
      h = [];
    for (let i = 0; i < 7; i++) {
      const r = 46 - i * 4.2;
      g.push(new THREE.CylinderGeometry(r, r + 1.2, 1.0, 48).translate(0, 4 + i * 5.2, 0));
      h.push(new THREE.CylinderGeometry(r - 3, r - 3, 4.3, 48).translate(0, 6.6 + i * 5.2, 0));
    }
    const fins = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.283;
      fins.push(new THREE.BoxGeometry(3.4, 38, 0.5).translate(41, 19, 0).rotateZ(0.2).rotateY(a));
    }
    const at = (g, m) => {
      const q = mesh(g, m, W, { castShadow: true, receiveShadow: true });
      q.position.set(x, 0, z);
      return q;
    };
    at(mergeGeometries(g), C.white);
    at(mergeGeometries(h), C.glass);
    at(mergeGeometries(fins), C.white);
    const [x2, z2] = B(500, 352);
    const q = mesh(mergeGeometries([box(62, 3, 58, 0, 30), box(56, 30, 52, 0, 15)]), C.gold, W, {
      castShadow: true,
    });
    q.position.set(x2, 0, z2);
    const [x3, z3] = B(358, 410);
    const o = mesh(box(80, 9, 84, 0, 4.5), C.conc, W, { castShadow: true });
    o.position.set(x3 + 6, 0, z3);
  }
  {
    const [x, z] = A(344, 350),
      ico = new THREE.IcosahedronGeometry(38, 9),
      e = new THREE.EdgesGeometry(ico, 0.1),
      l = new THREE.LineSegments(
        e,
        new THREE.LineBasicMaterial({ color: "#dfe6ea", transparent: true, opacity: 0.55 }),
      );
    l.position.set(x, 25, z);
    W.add(l);
    const m = mesh(
      ico,
      new THREE.MeshStandardMaterial({
        color: "#bcd0da",
        transparent: true,
        opacity: 0.18,
        roughness: 0.2,
        depthWrite: false,
      }),
    );
    m.position.set(x, 25, z);
  }
  {
    const a = V(-770, 0, -905),
      b = V(-300, 0, -811),
      dir = b.clone().sub(a),
      L = dir.length(),
      o = new THREE.Group();
    o.position.copy(a).lerp(b, 0.5);
    o.rotation.y = Math.atan2(-dir.z, dir.x);
    W.add(o);
    const g = [box(L, 1.3, 17, 0, 6.9), box(L, 1.0, 0.4, 0, 8, 8.3), box(L, 1.0, 0.4, 0, 8, -8.3)];
    // piers stay clear of the road underneath
    for (let q = -L / 2 + 12; q < L / 2; q += 9) {
      const p = o.localToWorld(V(q, 0, 0).clone());
      o.updateMatrixWorld();
      const w = V(q, 0, 0).applyMatrix4(o.matrixWorld),
        n = T.locate(w.x, w.z, 1935, 300);
      if (Math.abs(n.d) < 13) continue;
      if (Math.round((q + L / 2 - 12) / 9) % 3) continue;
      g.push(box(1.6, 6.4, 13, q, 3.1));
    }
    mesh(mergeGeometries(g), C.conc, o, { castShadow: true, receiveShadow: true });
  }
  {
    const g = [];
    for (let i = 0; i < 260; i++) {
      const u = rr(-1, 1);
      g.push(
        box(
          12,
          9,
          11,
          u * 190 + rr(-5, 5),
          rr(0, 1) * (38 * (1 - Math.abs(Math.sin(u * 7)) * 0.55)) + 5,
          rr(-22, 22),
        ),
      );
    }
    const m = mesh(mergeGeometries(g), C.conc);
    m.position.set(-1634, 0, 14);
    m.rotation.y = 1.45;
  }

  // flags along the main stand
  {
    const m = new THREE.MeshLambertMaterial({ color: "#fff", side: 2 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = look.uTime;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfloat k=position.x;transformed.z+=sin(k*2.6-uTime*7.+instanceMatrix[3].z)*.22*k;transformed.y+=sin(k*1.9-uTime*5.)*.08*k;",
        );
    };
    const f = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(2.4, 1.5, 10, 1).translate(1.2, 10.8, 0),
        m,
        40,
      ),
      pole = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.05, 0.07, 11.6, 6).translate(0, 5.8, 0),
        C.steel,
        40,
      ),
      o = new THREE.Object3D(),
      c = ["#c62f22", "#f1efea", "#1f4a8c", "#f0c33c"].map((x) => new THREE.Color(x));
    for (let i = 0; i < 40; i++) {
      const s = 4040 + i * 9.5,
        k = Math.round((s % LEN) / DS) % N,
        p = place(s, i % 2 ? -(WL[k] + BL[k] + 1.2) : WR[k] + BR[k] + 1.8);
      o.position.set(p.x, 0, p.z);
      o.rotation.y = 0.35;
      o.updateMatrix();
      f.setMatrixAt(i, o.matrix);
      pole.setMatrixAt(i, o.matrix);
      f.setColorAt(i, c[i % 4]);
    }
    f.frustumCulled = pole.frustumCulled = false;
    crowd.add(f, pole);
  }

  /* trees: positions first, then models */
  const blocked = (x, z, m) => {
    let b = 1e9;
    for (let i = 0; i < N; i += 6) {
      const q = (x - X[i]) ** 2 + (z - Z[i]) ** 2;
      if (q < b) {
        b = q;
        blocked.i = i;
      }
    }
    b = Math.sqrt(b);
    const i = blocked.i,
      side = -(x - X[i]) * TZ[i] + (z - Z[i]) * TX[i] > 0;
    blocked.d = b - (side ? WR[i] + BR[i] : WL[i] + BL[i]);
    if (blocked.d < m) return true;
    const s = i * DS;
    for (const [a, e, sd, , rows] of STANDS)
      if (
        sd > 0 === side &&
        ((s > a - 12 && s < e + 12) || (s + LEN > a - 12 && s + LEN < e + 12)) &&
        blocked.d < rows + 14
      )
        return true;
    if ((s > 4060 || s < 160) && !side) return true;
    for (const [q, r] of [
      [B(515, 295), 66],
      [B(500, 352), 48],
      [B(362, 410), 66],
      [A(565, 335), 60],
    ])
      if (Math.hypot(x - q[0], z - q[1]) < r) return true;
    if (Math.abs((x + 535) * 0.196 - (z + 858) * 0.98) < 16 && Math.abs(x + 535) < 240) return true;
    return false;
  };
  const nearT = [],
    farT = [];
  for (let t = 0; t < 30000 && nearT.length < Math.round(1900 * Q.trees); t++) {
    const s = rnd() * LEN,
      side = rnd() < 0.5 ? 1 : -1,
      i = Math.round(s / DS) % N;
    const east = s > 2850 || s < 200;
    if (east && side < 0 && rnd() < 0.86) continue;
    const e = side * ((side > 0 ? WR[i] + BR[i] : WL[i] + BL[i]) + 3.2 + rnd() ** 1.5 * 38),
      p = place(s, e);
    if (!onIsland(p.x, p.z) || blocked(p.x, p.z, 3.4)) continue;
    if (nz2(p.x, p.z) < 0.33) continue;
    let ok = 1;
    for (let q = nearT.length - 1; q >= 0 && ok; q--)
      if (Math.hypot(nearT[q][0] - p.x, nearT[q][1] - p.z) < 4.6) ok = 0;
    if (ok) nearT.push([p.x, p.z, rr(0.72, 1.12)]);
  }
  function nz2(x, z) {
    return 0.5 + 0.5 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017);
  }
  for (let t = 0; t < 16000 && farT.length < Math.round(1700 * Q.trees); t++) {
    const h = rnd() < 0.6,
      x = h ? rr(-1250, -560) : rr(-600, 120),
      z = h ? rr(-2300, -690) : rr(-1700, 420);
    if (
      h
        ? !inside(HELENE, x, z) || Math.hypot(x + 691, z + 1556) < 60
        : !onIsland(x, z) || blocked(x, z, 42)
    )
      continue;
    farT.push([x, z, rr(0.8, 1.25)]);
  }
  for (let i = 0; i < Math.round(1300 * Q.trees); i++) {
    const z = rr(-2300, 900);
    farT.push([
      lerp(-60, 420, (z + 2300) / 3200) + 70 + rnd() ** 2 * 330,
      z + 18 * Math.sin(i),
      rr(0.6, 1.2),
    ]);
  }
  out.trees = nearT.length + farT.length;
  /* soft shade on the ground under the trees */
  {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 2048;
    const x = c.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, 1024, 2048);
    for (const [a, b, s] of nearT.concat(farT)) {
      const px = ((a + 900) / 1300) * 1024,
        py = ((b + 1800) / 2500) * 2048,
        r = 5.6 * s;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, "rgba(255,255,255,.75)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(px - r, py - r, 2 * r, 2 * r);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    look.uShade.value = t;
  }

  const types = await loadTrees(base);
  out.flora = buildTrees(
    W,
    renderer,
    tex,
    types,
    nearT.map((q) => q).concat(farT.map((q) => [...q, 1])),
    Q,
  );
  out.groups.treesReal = out.flora.root;
  out.grass = buildGrass(W, T, Q);
  {
    const simple = grp("treesFlat"),
      blob = () => {
        const g = mergeGeometries([
          new THREE.IcosahedronGeometry(2.3, 1).translate(0, 5.2, 0),
          new THREE.IcosahedronGeometry(1.6, 1).translate(1.2, 4.0, 0.5),
          new THREE.IcosahedronGeometry(1.5, 1).translate(-1.2, 4.3, -0.6),
        ]);
        g.computeVertexNormals();
        return g;
      },
      trunk = new THREE.CylinderGeometry(0.13, 0.24, 4, 6).translate(0, 2, 0),
      flatLeaf = new THREE.MeshLambertMaterial({ color: "#fff", flatShading: true }),
      bark = new THREE.MeshLambertMaterial({ color: "#6b5a49" }),
      o = new THREE.Object3D(),
      c = new THREE.Color();
    const plant = (l, g, m, tint) => {
      const q = new THREE.InstancedMesh(g, m, l.length);
      l.forEach(([x, z, s], i) => {
        const k = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1;
        o.position.set(x, -0.15, z);
        o.rotation.y = k * 6.28;
        o.scale.set(s * 1.2, s * 1.5, s * 1.2);
        o.updateMatrix();
        q.setMatrixAt(i, o.matrix);
        if (tint) q.setColorAt(i, c.setHSL(0.27 + 0.06 * k, 0.42, 0.3 + 0.08 * ((k * 13) % 1)));
      });
      q.frustumCulled = false;
      simple.add(q);
    };
    plant(nearT.concat(farT), blob(), flatLeaf, true);
    plant(nearT, trunk, bark);
  }

  /* the city: towers downtown, the mountain, two bridges */
  {
    const win = std(
      { color: "#fff", roughness: 0.35 },
      {
        key: "tower",
        color: `float f=fract(sin(dot(floor(vec2(vW.x+vW.z,vW.y)/vec2(4.,3.6)),vec2(12.9,78.2)))*43758.5);float g=smoothstep(900.,4200.,length(vW-cameraPosition));vec2 q=fract(vec2(vW.x+vW.z,vW.y)/vec2(4.,3.6));float w=step(.18,q.x)*step(.3,q.y);diffuseColor.rgb*=mix(1.,mix(1.,.45+.35*f,w*(1.-.55*g)),uTex);`,
      },
    );
    const L = [];
    const tw = (x, z, w, d, h, c) => L.push([x, z, w, d, h, c]);
    tw(-3400, 120, 52, 52, 205, "#b9a99a");
    tw(-3560, -60, 60, 60, 188, "#8e979f");
    tw(-3480, 300, 44, 44, 199, "#7f8f9c");
    tw(-3330, -230, 48, 48, 190, "#a7a29a");
    tw(-3700, 200, 46, 40, 165, "#8b98a3");
    tw(-3250, 420, 50, 42, 150, "#a99f92");
    tw(-3620, -330, 55, 45, 158, "#99a3aa");
    tw(-3150, -420, 60, 40, 128, "#a89f90");
    for (let i = 0; i < 150; i++) {
      const a = rnd() * 6.28,
        r = rnd() ** 0.7 * 900;
      tw(
        -3480 + Math.cos(a) * r * 0.75,
        -40 + Math.sin(a) * r * 1.5,
        rr(28, 60),
        rr(28, 60),
        rr(30, 125) * (1 - r / 1300),
        ["#a9a297", "#8e979f", "#b7aa99", "#7c8791", "#c2bbaf"][(rnd() * 5) | 0],
      );
    }
    for (let i = 0; i < 170; i++)
      tw(
        rr(-2900, -1900),
        rr(-2900, 900),
        rr(25, 80),
        rr(20, 60),
        rr(8, 30),
        ["#a88a78", "#a9a297", "#93897d"][(rnd() * 3) | 0],
      );
    for (let i = 0; i < 160; i++)
      tw(
        rr(520, 1500),
        rr(-2300, 700),
        rr(14, 45),
        rr(14, 40),
        rr(6, rnd() < 0.08 ? 48 : 14),
        ["#b09a88", "#b7b0a4", "#8f8a84"][(rnd() * 3) | 0],
      );
    const m = new THREE.InstancedMesh(box(1, 1, 1, 0, 0.5), win, L.length),
      o = new THREE.Object3D(),
      c = new THREE.Color();
    L.forEach(([x, z, w, d, h, k], i) => {
      o.position.set(x, -1, z);
      o.scale.set(w, h, d);
      o.rotation.y = 0.62;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(k));
    });
    m.frustumCulled = false;
    W.add(m);
    const g = new THREE.PlaneGeometry(5200, 3400, 60, 40).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 2300,
        z = p.getZ(i) / 1500,
        r = Math.hypot(x, z);
      p.setY(
        i,
        Math.max(0, 1 - r * r) ** 1.25 *
          205 *
          (1 + 0.16 * Math.sin(x * 7 + z * 4) + 0.09 * Math.sin(z * 13 - x * 5)) -
          2,
      );
    }
    g.computeVertexNormals();
    const h = mesh(
      g,
      std(
        { color: "#5d8050" },
        {
          key: "mount",
          color:
            "vec4 a=nz(vW.xz*.009);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.045,.085,.03),vec3(.13,.18,.06),a.g),uTex);",
        },
      ),
    );
    h.position.set(-5200, 0, -560);
    const bridge = (a, b, h, w, arch) => {
      const d = b.clone().sub(a),
        l = d.length(),
        G = new THREE.Group(),
        q = [box(l, 3, w, 0, h)];
      for (let x = -l / 2; x <= l / 2; x += arch ? 62 : 44) q.push(box(5, h, w * 0.8, x, h / 2));
      const top = (x) =>
        arch
          ? Math.abs(x) < 340
            ? 26 +
              62 * Math.exp(-(((Math.abs(x) - 168) / 70) ** 2)) -
              8 * Math.exp(-((x / 60) ** 2))
            : 12
          : 11;
      for (let x = -l / 2; x < l / 2 - 9; x += 18) {
        const t0 = top(x),
          t1 = top(x + 18);
        for (const z of [-w / 2, w / 2]) {
          q.push(box(1.2, t0, 1.2, x, h + t0 / 2, z));
          const s = Math.hypot(18, t1 - t0);
          q.push(
            new THREE.BoxGeometry(s, 1.5, 1.5)
              .rotateZ(Math.atan2(t1 - t0, 18))
              .translate(x + 9, h + (t0 + t1) / 2, z),
          );
          const e = Math.hypot(18, t1);
          q.push(
            new THREE.BoxGeometry(e, 1, 1)
              .rotateZ(Math.atan2(t1, 18))
              .translate(x + 9, h + t1 / 2, z),
          );
        }
      }
      G.position.copy(a).lerp(b, 0.5);
      G.rotation.y = Math.atan2(-d.z, d.x);
      W.add(G);
      mesh(mergeGeometries(q), arch ? plain("#5f7f76", 0.6) : plain("#59636b", 0.6), G);
    };
    bridge(V(-1950, 0, -2950), V(120, 0, -1960), 42, 22, true);
    bridge(V(-1700, 0, 1400), V(640, 0, 330), 13, 16, false);
  }

  /* once per frame: pick detail levels */
  out.update = (cam, focus, s) => {
    if (out.groups.treesReal.visible) out.flora.update(cam, focus);
    if (out.grass.group.visible) out.grass.update(s);
    const lens = cam.fov / 60;
    for (const B of out.crowdBlocks) {
      const d = B.c.distanceTo(cam.position) * lens,
        hi = Q.crowd >= 1 && d < Q.people;
      for (const m of B.hi) m.visible = hi;
      B.lo.layers.set(hi ? 2 : 0);
    }
  };
  return out;
}
