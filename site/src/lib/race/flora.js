/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars */
// Trees with real branches up close, lighter ones further out and pictures of themselves beyond; and grass blades.
import * as THREE from "three";
import { V, lerp, clamp, look, patch, std, SUN, NEAR } from "./gfx.js";
const TAU = Math.PI * 2;

const WIND =
  "uniform float uTime;vec3 sway(vec3 p,vec3 o,float k){float h=max(p.y-1.2,0.)*.09,t=uTime*1.25+o.x*.11+o.z*.07;float g=.6+.4*sin(uTime*.31+o.x*.013);p.xz+=vec2(sin(t)+.4*sin(t*2.3+1.),cos(t*.83)+.4*sin(t*1.9))*h*h*.09*g;p+=vec3(sin(t*5.1+p.x*3.+p.y*2.),sin(t*6.3+p.z*3.),cos(t*4.7+p.y*3.))*.020*k*g;return p;}";
const FADE = `attribute vec3 iF;varying vec3 vF;`; // fade, tint, species
const CUT = `{float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFrame*vec2(5.588,3.17),vec2(.06711056,.00583715))));if(vF.x>0.?n>vF.x:n<1.+vF.x)discard;}`;
const TINT = `{float q=vF.y;diffuseColor.rgb*=mix(vec3(.84,1.,.70),vec3(1.10,1.06,.74),q)*mix(.86,1.1,fract(q*7.3));}`;

export async function loadTrees(base) {
  const [J, packed] = await Promise.all([
    fetch(base + "trees.json").then((r) => r.json()),
    fetch(base + "trees.dat").then((r) => {
      if (!r.ok) throw new Error("trees.dat");
      return r.blob();
    }),
  ]);
  // Squeezed with gzip, and unpacked here because servers don't compress .dat files.
  const B = await new Response(
    packed.stream().pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const geo = (o) => {
    const g = new THREE.BufferGeometry(),
      p = new Float32Array(new Int16Array(B, o.pos, o.n * 3)),
      u = new Float32Array(new Int16Array(B, o.uv, o.n * 2));
    for (let i = 0; i < p.length; i++) p[i] /= 1000;
    for (let i = 0; i < u.length; i++) u[i] /= 1000;
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(u, 2));
    g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(B, o.nor, o.n * 4), 4, true));
    g.setIndex(
      new THREE.BufferAttribute(
        o.wide ? new Uint32Array(B, o.idx, o.i) : new Uint16Array(B, o.idx, o.i),
        1,
      ),
    );
    return g;
  };
  return J.map((t) => ({
    ...t,
    lod: t.lod.map((l) => ({ bark: geo(l.bark), leaf: geo(l.leaf) })),
  }));
}

export function buildTrees(scene, renderer, tex, types, list, Q) {
  // list: [x,z,scale] ; give each tree a species, one of four turns, and a tint
  const N = list.length,
    D = new Float32Array(N * 7);
  list.forEach(([x, z, s], i) => {
    const k = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5) % 1,
      k2 = (k * 17.3) % 1,
      sp = (k * types.length * 0.9999) | 0,
      p = nzv(x, z) > 0.5 ? (k2 < 0.55 ? 0 : sp) : sp;
    D.set([x, z, s * lerp(0.86, 1.12, k2), (k2 * 4) | 0, (k * 31.7) % 1, p, 0], i * 7);
  });
  function nzv(x, z) {
    return 0.5 + 0.5 * Math.sin(x * 0.031 + 2) * Math.cos(z * 0.023);
  }
  const root = new THREE.Group();
  scene.add(root);

  /* materials */
  const leafMat = (t, big) => {
    const H = types[t].H,
      W = types[t].w;
    const m = patch(
      new THREE.MeshStandardMaterial({
        map: tex["leaf" + types[t].leaf],
        alphaTest: 0.45,
        side: 2,
        roughness: 0.62,
        metalness: 0,
        envMapIntensity: 0.55,
      }),
      {
        key: "leaf" + t + (big ? "b" : "a"),
        vert: WIND + FADE + `varying float vO;varying vec3 vC;//main\nvF=iF;`,
        head: `varying vec3 vF;varying float vO;varying vec3 vC;`,
        color:
          CUT +
          TINT +
          `diffuseColor.rgb*=${types[t].leaf === 2 ? "vec3(.52,.80,.46)" : "vec3(1.05,1.08,.86)"}*mix(.62,1.12,vO);occl=mix(.30,1.,vO);`,
        norm: `{vec3 c=normalize(vC);normal=normalize(mix(normal*(dot(normal,c)<0.?-1.:1.),c,.72));}`,
        end: `{float b=pow(max(dot(-geometryViewDir,normalize((viewMatrix*vec4(${SUN.toArray().map((v) => v.toFixed(4))},0.)).xyz)),0.),3.);outgoingLight+=diffuseColor.rgb*vec3(1.05,1.12,.42)*sunCol*(.10+.52*b)*mix(.35,1.,vO)/3.14159;}`,
      },
    );
    m.defines = { ...m.defines, THIN: "" };
    m.alphaToCoverage = Q.msaa > 0;
    const o = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      o(s);
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      {vec3 c0=vec3(0.,${(H * 0.6).toFixed(2)},0.),q=(position-c0)/vec3(${W.toFixed(2)},${(H * 0.44).toFixed(2)},${W.toFixed(2)});vO=clamp(length(q)*.95+.22*q.y-.12,0.,1.);vC=(viewMatrix*vec4(mat3(instanceMatrix)*(q+vec3(0.,.12,0.)),0.)).xyz;transformed=sway(transformed,instanceMatrix[3].xyz,1.);}`,
      );
    };
    return m;
  };
  const depthMat = (map) => {
    const m = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map,
      alphaTest: map ? 0.4 : 0,
      side: 2,
    });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = look.uTime;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\n" + WIND)
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\ntransformed=sway(transformed,instanceMatrix[3].xyz,${map ? "1." : "0."});`,
        );
    };
    m.customProgramCacheKey = () => "sway" + !!map;
    return m;
  };
  const bark = patch(
    new THREE.MeshStandardMaterial({
      map: tex.barkC,
      normalMap: tex.barkN,
      color: "#b9ad9c",
      roughness: 0.95,
    }),
    {
      key: "bark",
      vert: WIND + FADE + "//main\nvF=iF;",
      head: "varying vec3 vF;",
      color:
        CUT +
        "occl=mix(.55,1.,smoothstep(0.,1.2,vW.y))*mix(1.,.55,smoothstep(3.,7.,vW.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.13,.045),.45*smoothstep(1.3,.0,vW.y)*nz(vW.xz*.4+vW.y*.2).g);",
    },
  );
  {
    const o = bark.onBeforeCompile;
    bark.onBeforeCompile = (s) => {
      o(s);
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed=sway(transformed,instanceMatrix[3].xyz,0.);",
      );
    };
  }

  /* dynamic lists: meshes per species and detail level */
  const cap = [Q.lod0 ? 90 : 1, Q.lod1 > 100 ? 420 : 170],
    sets = types.map((t, ti) =>
      t.lod.map((g, L) => {
        const n = cap[L],
          f = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
        f.setUsage(THREE.DynamicDrawUsage);
        const mk = (geo, mat, map) => {
          const G = geo.clone();
          G.setAttribute("iF", f);
          const m = new THREE.InstancedMesh(G, mat, n);
          m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          m.count = 0;
          m.frustumCulled = false;
          m.receiveShadow = true;
          m.layers.set(1);
          root.add(m);
          m.customDepthMaterial = map;
          return m;
        };
        const a = mk(g.bark, bark, depthMat(null)),
          b = mk(g.leaf, leafMat(ti, L), depthMat(tex["leaf" + t.leaf]));
        b.instanceMatrix = a.instanceMatrix;
        return { a, b, f, n: 0, cap: n };
      }),
    );
  // near shadow casters: the lighter mesh, only for the sharp shadow map
  const casters = types.map((t, ti) => {
    const mk = (geo, map) => {
      const m = new THREE.InstancedMesh(
        geo,
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
        90,
      );
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = true;
      m.customDepthMaterial = depthMat(map);
      m.userData.n = 0;
      m.renderOrder = -5;
      m.onBeforeShadow = (r, o, c, sc) => {
        m.count = sc.userData.near ? m.userData.n : 0;
      };
      m.onAfterShadow = () => {
        m.count = 0;
      };
      root.add(m);
      return m;
    };
    const a = mk(t.lod[1].bark, null),
      b = mk(t.lod[1].leaf, tex["leaf" + t.leaf]);
    b.instanceMatrix = a.instanceMatrix;
    return [a, b];
  });

  /* pictures of each tree, taken at load: colour and direction from 4 sides, plus its outline as the sun sees it */
  const C = Q.lod0 ? 384 : 256,
    cols = 4,
    rows = types.length,
    rt = () =>
      new THREE.WebGLRenderTarget(C * cols, C * rows, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        samples: 4,
      }),
    A = rt(),
    B = rt(),
    S = rt();
  {
    const sc = new THREE.Scene(),
      cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100),
      old = renderer.getClearColor(new THREE.Color()),
      oa = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    const shot = (mode, map, W, H, leaf) =>
      new THREE.ShaderMaterial({
        side: 2,
        uniforms: { map: { value: map } },
        vertexShader:
          "varying vec2 u;varying vec3 n,p;void main(){u=uv;n=normalMatrix*normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform sampler2D map;varying vec2 u;varying vec3 n,p;void main(){vec4 c=texture2D(map,u);${mode % 2 ? `if(c.a<.4)discard;c.rgb*=${leaf === 2 ? "vec3(.52,.80,.46)" : "vec3(1.05,1.08,.86)"};` : "c.rgb*=vec3(.62,.56,.48);"}vec3 q=(p-vec3(0.,${(H * 0.6).toFixed(2)},0.))/vec3(${W.toFixed(2)},${(H * 0.44).toFixed(2)},${W.toFixed(2)});float o=clamp(length(q)*.95+.22*q.y-.12,0.,1.);
      ${mode < 2 ? `gl_FragColor=vec4(sqrt(c.rgb*${mode % 2 ? "mix(.62,1.12,o)" : "1."}),1.);` : `vec3 m=normalize((viewMatrix*vec4(${mode % 2 ? "normalize(q+vec3(0.,.12,0.))" : "vec3(0.,0.,0.)"},0.)).xyz+normalize(n)*${mode % 2 ? ".35" : "1."});gl_FragColor=vec4(m*.5+.5,1.);gl_FragColor.b=${mode % 2 ? "o" : ".5"};`}}`,
      });
    renderer.autoClear = false;
    for (const [R, mo] of [
      [A, 0],
      [B, 2],
      [S, 0],
    ]) {
      renderer.setRenderTarget(R);
      renderer.clear();
      types.forEach((t, ti) => {
        const g = t.lod[0],
          w = t.w * 1.04,
          G = new THREE.Group();
        G.add(
          new THREE.Mesh(g.bark, shot(mo, tex.barkC, t.w, t.H)),
          new THREE.Mesh(g.leaf, shot(mo + 1, tex["leaf" + t.leaf], t.w, t.H, t.leaf)),
        );
        sc.add(G);
        for (let k = 0; k < 4; k++) {
          const r = Math.max(w, t.H * 0.52);
          cam.left = -r;
          cam.right = r;
          if (R === S) {
            G.rotation.y = (k * TAU) / 4;
            cam.bottom = -r;
            cam.top = r;
            const c = V(0, t.H * 0.5, 0);
            cam.position.copy(c).addScaledVector(SUN, 40);
            cam.up.set(0, 1, 0);
            cam.lookAt(c);
          } else {
            G.rotation.y = 0;
            cam.bottom = 0;
            cam.top = 2 * r;
            const a = (k * TAU) / 4;
            cam.position.set(Math.sin(a) * 40, 0, Math.cos(a) * 40);
            cam.up.set(0, 1, 0);
            cam.lookAt(0, 0, 0);
          }
          cam.updateProjectionMatrix();
          R.viewport.set(k * C, ti * C, C, C);
          R.scissor.set(k * C, ti * C, C, C);
          R.scissorTest = true;
          renderer.setRenderTarget(R);
          renderer.render(sc, cam);
        }
        sc.remove(G);
      });
      R.scissorTest = false;
      R.viewport.set(0, 0, C * cols, C * rows);
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    renderer.setClearColor(old, oa);
  }
  const RAD = types.map((t) => Math.max(t.w * 1.04, t.H * 0.52)),
    RS = `float rad(float s){return ${RAD.map((r, i) => (i < RAD.length - 1 ? `s<${i}.5?${r.toFixed(3)}:` : r.toFixed(3))).join("")};}float hgt(float s){return ${types.map((t, i) => (i < types.length - 1 ? `s<${i}.5?${t.H.toFixed(2)}:` : t.H.toFixed(2))).join("")};}`;
  const cards = (n, cast) => {
    const g = new THREE.InstancedBufferGeometry(),
      q = new THREE.PlaneGeometry(2, 2);
    g.index = q.index;
    g.setAttribute("position", q.attributes.position);
    g.setAttribute("normal", q.attributes.normal);
    g.setAttribute("uv", q.attributes.uv);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
      b = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    a.setUsage(THREE.DynamicDrawUsage);
    b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iP", a);
    g.setAttribute("iF", b);
    g.instanceCount = 0;
    return { g, a, b };
  };
  const far = cards(N),
    shad = cards(N);
  const cardMat = patch(
    new THREE.MeshStandardMaterial({
      roughness: 0.8,
      metalness: 0,
      side: 2,
      envMapIntensity: 0.55,
    }),
    {
      key: "card",
      vert: FADE + RS + "attribute vec4 iP;varying vec2 vA;varying vec3 vR,vU,vN2;//main\n",
      head: "varying vec3 vF,vR,vU,vN2;varying vec2 vA;uniform sampler2D tA,tB;",
      color:
        CUT +
        `vec4 c=texture2D(tA,vA);float lod=max(0.,log2(max(length(dFdx(vA)),length(dFdy(vA)))*${C}.*2.));if(c.a*(1.+lod*.22)<.42)discard;diffuseColor.rgb=pow(c.rgb/max(c.a,.05),vec3(2.));` +
        TINT +
        `vec3 m=texture2D(tB,vA).rgb/max(c.a,.05);occl=mix(.36,1.,m.b);`,
      norm: `{vec4 t=texture2D(tB,vA);vec2 m=(t.rg/max(t.a,.05))*2.-1.;vec3 w=normalize(vR*m.x+vU*m.y+vN2*sqrt(max(.05,1.-dot(m,m))));normal=normalize((viewMatrix*vec4(w,0.)).xyz);}`,
      end: `{float b=pow(max(dot(-geometryViewDir,normalize((viewMatrix*vec4(${SUN.toArray().map((v) => v.toFixed(4))},0.)).xyz)),0.),3.);outgoingLight+=diffuseColor.rgb*vec3(1.05,1.12,.42)*sunCol*(.10+.50*b)*occl/3.14159;}`,
    },
  );
  cardMat.defines = { ...cardMat.defines, THIN: "" };
  cardMat.userData.u = { tA: { value: A.texture }, tB: { value: B.texture } };
  const CARDPOS = (sun) => `float r=rad(iF.z)*iP.z;vec3 at=vec3(iP.x,-.12,iP.y);${
    sun
      ? `vec3 zz=vec3(${SUN.toArray().map((v) => v.toFixed(5))});vec3 xx=normalize(cross(vec3(0.,1.,0.),zz)),yy=cross(zz,xx);vec3 transformed=at+vec3(0.,hgt(iF.z)*.5*iP.z,0.)+(xx*position.x+yy*position.y)*r;vec2 cell=vec2(iP.w,iF.z);`
      : `vec3 zz=normalize(vec3(cameraPosition.x-at.x,0.,cameraPosition.z-at.z)),xx=vec3(zz.z,0.,-zz.x);float az=atan(zz.x,zz.z)-iP.w*1.5707963;float k=mod(floor(az/1.5707963+.5),4.);vec3 transformed=at+xx*position.x*r+vec3(0.,1.,0.)*(position.y+1.)*r;vec2 cell=vec2(k,iF.z);vR=xx;vU=vec3(0.,1.,0.);vN2=zz;`
  }
    vA=(cell+mix(vec2(.002),vec2(.998),uv))/vec2(4.,${rows}.);`;
  {
    const o = cardMat.onBeforeCompile;
    cardMat.onBeforeCompile = (s) => {
      o(s);
      s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vF=iF;" + CARDPOS(false));
    };
  }
  const farMesh = new THREE.Mesh(far.g, cardMat);
  farMesh.frustumCulled = false;
  farMesh.receiveShadow = true;
  root.add(farMesh);
  const shadDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: 2 });
  shadDepth.onBeforeCompile = (s) => {
    s.uniforms.tS = { value: S.texture };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 iP;attribute vec3 iF;varying vec2 vA;" + RS,
      )
      .replace("#include <begin_vertex>", CARDPOS(true));
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tS;varying vec2 vA;")
      .replace("#include <map_fragment>", "if(texture2D(tS,vA).a<.45)discard;");
  };
  const shadMesh = new THREE.Mesh(
    shad.g,
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  shadMesh.castShadow = true;
  shadMesh.frustumCulled = false;
  shadMesh.customDepthMaterial = shadDepth;
  shadMesh.renderOrder = -5;
  shad.g.instanceCount = 0;
  shadMesh.onBeforeShadow = (r, o, c, sc) => {
    shad.g.instanceCount = sc.userData.near && Q.lod1 > 40 ? 0 : shadMesh.userData.n | 0;
  };
  shadMesh.onAfterShadow = () => {
    shad.g.instanceCount = 0;
  };
  root.add(shadMesh);
  {
    let n = 0;
    for (let i = 0; i < N; i++) {
      const o = i * 7;
      if (list[i][3]) continue;
      shad.a.setXYZW(n, D[o], D[o + 1], D[o + 2], D[o + 3]);
      shad.b.setXYZ(n, 1, 0, D[o + 5]);
      n++;
    }
    shadMesh.userData.n = n;
    shad.a.needsUpdate = shad.b.needsUpdate = true;
  }

  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    Y = V(0, 1, 0),
    last = V(1e9, 0, 0),
    ld = V(0, 0, 0);
  const turns = [0, 1, 2, 3].map((k) => new THREE.Quaternion().setFromAxisAngle(Y, (k * TAU) / 4));
  /** choose what every tree is drawn with, given where the camera is and where the sharp shadows are centred */
  function update(cam, focus, force) {
    const p = cam.position,
      dir = cam.getWorldDirection(V(0, 0, 0));
    if (!force && p.distanceToSquared(last) < 1.2 && dir.dot(ld) > 0.9995) return;
    last.copy(p);
    ld.copy(dir);
    for (const s of sets) for (const l of s) l.n = 0;
    for (const c of casters) c[0].userData.n = 0;
    let nf = 0;
    const c0 = Q.lod0,
      c1 = Q.lod1,
      b0 = 7,
      b1 = 22,
      lens = clamp(Math.tan((cam.fov * Math.PI) / 360) / 0.6, 0.16, 1.3),
      cosF = Math.cos(
        Math.min(
          1.45,
          Math.atan(Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(1, cam.aspect)) + 0.12,
        ),
      );
    for (let i = 0; i < N; i++) {
      const o = i * 7,
        x = D[o],
        z = D[o + 1],
        dx = x - p.x,
        dz = z - p.z,
        real = Math.hypot(dx, dz),
        d = real * lens,
        sp = D[o + 5],
        s = D[o + 2];
      const fx = x - focus.x,
        fz = z - focus.z;
      const put = (set, fade) => {
        if (set.n >= set.cap) return;
        const k = set.n++;
        M.compose(V(x, -0.12, z), turns[D[o + 3]], V(s, s, s));
        set.a.instanceMatrix.array.set(M.elements, k * 16);
        set.f.setXYZ(k, fade, D[o + 4], sp);
      };
      if (fx * fx + fz * fz < (NEAR + 14) ** 2 && Q.lod1 > 40) {
        const c = casters[sp],
          k = c[0].userData.n;
        if (k < 90) {
          M.compose(V(x, -0.12, z), turns[D[o + 3]], V(s, s, s));
          c[0].instanceMatrix.array.set(M.elements, k * 16);
          c[0].userData.n = c[1].userData.n = k + 1;
        }
      }
      const cs = (dx * dir.x + dz * dir.z) / Math.max(real, 0.01);
      if (real > 14 && cs < cosF * Math.max(0.2, Math.hypot(dir.x, dir.z)) - 9 / real) continue;
      if (c0 && d < c0 + b0) put(sets[sp][0], d > c0 ? 1 - (d - c0) / b0 : 1);
      if (d > c0 && d < c1 + b1)
        put(sets[sp][1], d < c0 + b0 && c0 ? -(1 - (d - c0) / b0) : d > c1 ? 1 - (d - c1) / b1 : 1);
      if (d > c1 && nf < N) {
        far.a.setXYZW(nf, x, z, s, D[o + 3]);
        far.b.setXYZ(nf, d < c1 + b1 ? -(1 - (d - c1) / b1) : 1, D[o + 4], sp);
        nf++;
      }
    }
    far.g.instanceCount = nf;
    far.a.needsUpdate = far.b.needsUpdate = true;
    for (const s of sets)
      for (const l of s) {
        l.a.count = l.b.count = l.n;
        l.a.instanceMatrix.needsUpdate = true;
        l.f.needsUpdate = true;
      }
    for (const c of casters) {
      c[0].instanceMatrix.needsUpdate = true;
    }
    update.stats = [sets.reduce((a, s) => a + s[0].n, 0), sets.reduce((a, s) => a + s[1].n, 0), nf];
  }
  // for reflections and small views every tree is a card
  const cardsOnly = (on) => {
    if (on) {
      cardsOnly.n = far.g.instanceCount;
      let n = 0;
      for (let i = 0; i < N; i++) {
        const o = i * 7;
        far.a.setXYZW(n, D[o], D[o + 1], D[o + 2], D[o + 3]);
        far.b.setXYZ(n, 1, D[o + 4], D[o + 5]);
        n++;
      }
      far.g.instanceCount = n;
      far.a.needsUpdate = far.b.needsUpdate = true;
    }
  };
  // a second, fixed set of cards on layer 2 serves those views
  const all = cards(N);
  for (let i = 0; i < N; i++) {
    const o = i * 7;
    all.a.setXYZW(i, D[o], D[o + 1], D[o + 2], D[o + 3]);
    all.b.setXYZ(i, 1, D[o + 4], D[o + 5]);
  }
  all.g.instanceCount = N;
  const allMesh = new THREE.Mesh(all.g, cardMat);
  allMesh.frustumCulled = false;
  allMesh.receiveShadow = true;
  allMesh.layers.set(2);
  farMesh.layers.set(1);
  root.add(allMesh);
  return {
    root,
    update,
    stats: () => update.stats,
    atlas: [A, B, S],
    nearCast: casters,
    far: farMesh,
  };
}

/* ── grass: clumps of blades on the verges, made in 10 m pieces as the car goes by ── */
export function buildGrass(scene, T, Q) {
  const { place, LEN, N, DS, WR, WL, BR, BL, KR, KL } = T,
    PER = Math.round(5200 * Q.blades),
    CH = 10,
    COUNT = Math.ceil(LEN / CH),
    pos = [],
    nor = [],
    ix = [];
  let sd = 3;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let b = 0; b < 9; b++) {
    const a = rnd() * TAU,
      r = Math.sqrt(rnd()) * 0.15,
      h = 0.6 + rnd() * 0.6,
      w = 0.0055 + rnd() * 0.004,
      l = (0.25 + rnd() * 0.7) * h,
      x = Math.cos(a * 3.1) * r,
      z = Math.sin(a * 3.1) * r,
      cx = Math.cos(a),
      cz = Math.sin(a),
      k = pos.length / 3;
    for (const [t, q] of [
      [0, 1],
      [0.5, 0.8],
      [1, 0.05],
    ]) {
      const y = t * h,
        f = t * t * l * 0.5;
      pos.push(
        x - cz * w * q + cx * f,
        y,
        z + cx * w * q + cz * f,
        x + cz * w * q + cx * f,
        y,
        z - cx * w * q + cz * f,
      );
      nor.push(cx * 0.35, 0.9, cz * 0.35, cx * 0.35, 0.9, cz * 0.35);
    }
    ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4, k + 3, k + 5, k + 4);
  }
  const g0 = new THREE.BufferGeometry();
  g0.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g0.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g0.setIndex(ix);
  const mat = patch(
    new THREE.MeshStandardMaterial({ roughness: 0.75, side: 2, envMapIntensity: 0.6 }),
    {
      key: "blade",
      vert: "attribute vec4 iP;attribute vec2 iR;varying float vY,vT;//main\n",
      head: "varying float vY,vT;",
      color: `vec4 b=nz(vW.xz*.013),c=nz(vW.xz*.0021);vec3 g=mix(vec3(.100,.172,.034),vec3(.205,.268,.066),b.g);g=mix(g,vec3(.31,.27,.11),smoothstep(.55,.85,c.g)*.5+step(.93,vT)*.6);diffuseColor.rgb=g*mix(.80,1.6,vY)*(.8+.4*vT);occl=mix(.6,1.,vY);`,
      end: `{float b=pow(max(dot(-geometryViewDir,normalize((viewMatrix*vec4(${SUN.toArray().map((v) => v.toFixed(4))},0.)).xyz)),0.),2.);outgoingLight+=diffuseColor.rgb*vec3(1.,1.1,.4)*sunCol*(.08+.5*b)*vY/3.14159;}`,
    },
  );
  mat.defines = { ...mat.defines, THIN: "" };
  const o = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    o(s);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `
    float dc=distance(cameraPosition.xz,iP.xy),sh=1.-smoothstep(${(Q.grass * 0.62).toFixed(1)},${Q.grass.toFixed(1)},dc);float cs=cos(iR.x),sn=sin(iR.x);vec3 transformed=position*vec3(1.+dc*.03,iP.w*sh,1.+dc*.03);transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;
    vY=clamp(position.y,0.,1.);vT=iR.y;transformed.xz+=vec2(sin(uTime*2.1+iP.x*.7),cos(uTime*1.7+iP.y*.6))*.035*vY*vY*iP.w/.1;transformed+=vec3(iP.x,-.012,iP.y);`,
      );
  };
  const group = new THREE.Group();
  scene.add(group);
  const pool = [],
    need = Math.ceil(Q.grass / CH) * 2 + 4;
  for (let i = 0; i < need; i++) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = g0.index;
    g.setAttribute("position", g0.attributes.position);
    g.setAttribute("normal", g0.attributes.normal);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(PER * 4), 4),
      b = new THREE.InstancedBufferAttribute(new Float32Array(PER * 2), 2);
    a.setUsage(THREE.DynamicDrawUsage);
    b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iP", a);
    g.setAttribute("iR", b);
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.layers.set(1);
    g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 20);
    group.add(m);
    pool.push({ m, g, a, b, id: -1 });
  }
  const P = {};
  function fill(c, id) {
    c.id = id;
    sd = id * 7919 + 17;
    let n = 0,
      area = 0;
    const s0 = id * CH;
    for (const side of [1, -1]) {
      for (let k = 0; k < PER * 3 && n < PER * (side > 0 ? 0.5 : 1); k++) {
        const s = s0 + rnd() * CH,
          i = Math.round(s / DS) % N,
          w = side > 0 ? WR[i] : WL[i],
          b = side > 0 ? BR[i] : BL[i],
          kb = (side > 0 ? KR[i] : KL[i]) > 0.5,
          in0 = kb ? 1.32 : 0.62,
          width = b - in0 - 0.06;
        if (rnd() * 12 > width + 3) continue;
        const e = in0 + rnd() * width;
        if (width < 0.1) continue;
        const ed = Math.min(1, (e - in0) / 0.7);
        if (rnd() > 0.35 + 0.65 * ed) continue;
        place(s, side * (w + e), P);
        const near = Math.max(0, 1 - (b - e) / 0.5);
        c.a.setXYZW(
          n,
          P.x,
          P.z,
          0,
          (0.055 + 0.05 * rnd() + 0.1 * near * rnd()) * (0.55 + 0.45 * ed),
        );
        c.b.setXY(n, rnd() * TAU, rnd());
        n++;
      }
    }
    c.g.instanceCount = n;
    c.a.needsUpdate = c.b.needsUpdate = true;
    place(s0 + CH / 2, 0, P);
    c.g.boundingSphere.center.set(P.x, 0, P.z);
  }
  return {
    group,
    update(s, ahead = 1) {
      if (!Q.grass) return;
      const c = Math.floor(s / CH),
        b = Math.ceil(Q.grass / CH) + 1,
        want = new Set();
      for (let k = -2; k <= b; k++) want.add((((c + k * ahead) % COUNT) + COUNT) % COUNT);
      const free = pool.filter((p) => !want.has(p.id));
      for (const p of pool) want.delete(p.id);
      let budget = 6;
      for (const id of want) {
        const p = free.pop();
        if (!p || !budget--) break;
        fill(p, id);
      }
      for (const p of free) ((p.g.instanceCount = 0), (p.id = -1));
    },
  };
}
