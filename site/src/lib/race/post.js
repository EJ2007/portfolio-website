// From rendered light to finished picture: contact shading, light shafts, temporal smoothing, motion blur, focus, glow, exposure and film response.
import * as THREE from "three";
const VS = "varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}",
  T = (v) => ({ value: v }),
  M4 = () => T(new THREE.Matrix4()),
  V2 = () => T(new THREE.Vector2());
const pass = (fs, u, d) =>
  new THREE.ShaderMaterial({
    vertexShader: VS,
    fragmentShader: "varying vec2 uv0;\n" + fs,
    uniforms: u,
    ...(d && { defines: d }),
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
const IGN =
  "float ign(vec2 p,float f){return fract(52.9829189*fract(dot(p+f*vec2(5.588,3.17),vec2(.06711056,.00583715))));}";
const HAL = [...Array(8)].map((_, i) => {
  const h = (n, b) => {
    let f = 1,
      r = 0;
    while (n > 0) {
      f /= b;
      r += f * (n % b);
      n = (n / b) | 0;
    }
    return r;
  };
  return [h(i + 1, 2) - 0.5, h(i + 1, 3) - 0.5];
});
export class Post {
  constructor(r, Q) {
    this.r = r;
    this.Q = Q;
    this.on = { ao: 1, blur: 1, grade: 1, shaft: 1 };
    this.frame = 0;
    const HF = THREE.HalfFloatType,
      rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
    this.scene = new THREE.WebGLRenderTarget(4, 4, {
      type: HF,
      samples: Q.msaa,
      depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType),
    });
    this.ao = [rt(), rt()];
    this.ray = [rt(), rt()];
    this.hist = [rt(), rt()];
    this.tmp = [rt(), rt()];
    this.g = [...Array(6)].map(() => rt());
    this.up = [...Array(5)].map(() => rt());
    this.exp = [
      rt({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
      rt({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
    ];
    this.exp.forEach((t) => t.setSize(1, 1));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.prev = new THREE.Matrix4();
    this.first = true;
    this.mAO = pass(
      IGN +
        `uniform sampler2D dep;uniform mat4 ip,pm;uniform vec2 px;uniform float f;
      vec3 P(vec2 u){vec4 p=ip*vec4(vec3(u,texture2D(dep,u).r)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=P(uv0);if(-p.z>220.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
        vec3 a1=P(uv0+vec2(px.x,0.))-p,a2=p-P(uv0-vec2(px.x,0.)),b1=P(uv0+vec2(0.,px.y))-p,b2=p-P(uv0-vec2(0.,px.y));vec3 n=normalize(cross(abs(a1.z)<abs(a2.z)?a1:a2,abs(b1.z)<abs(b2.z)?b1:b2));
        float a=ign(gl_FragCoord.xy,f)*6.2832,o=0.,w=0.,j=ign(gl_FragCoord.yx+17.,f);
        for(int i=0;i<14;i++){float big=step(6.5,float(i)),R=mix(.35,mix(1.6,3.4,smoothstep(8.,70.,-p.z)),big);vec2 rad=R*vec2(pm[0][0],pm[1][1])*.5/-p.z;float r=(mod(float(i),7.)+j)/7.;float t=a+float(i)*2.39996;vec3 q=P(uv0+vec2(cos(t),sin(t))*rad*max(r,.06))-p;float d=length(q)+1e-4;float k=mix(1.25,1.,big);
          o+=k*max(dot(n,q)/d-.09-.0014*-p.z,0.)*smoothstep(R*1.5,R*.25,d);w+=k;}
        gl_FragColor=vec4(pow(clamp(1.-o/w*2.5*(1.-smoothstep(150.,220.,-p.z)),0.,1.),1.15),-p.z,0.,1.);}`,
      { dep: T(null), ip: M4(), pm: M4(), px: V2(), f: T(0) },
    );
    this.mAOb = pass(
      `uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,uv0);float s=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=texture2D(t,uv0+(vec2(float(i),float(j))+.5)*px).rg;float k=exp(-abs(q.g-c.g)*3./(1.+c.g*.04));s+=q.r*k;w+=k;}gl_FragColor=vec4(w>.01?s/w:c.r);}`,
      { t: T(null), px: V2() },
    );
    this.mRay = pass(
      `` +
        IGN +
        `uniform sampler2D dep,sm,sn;uniform mat4 ivp,s1,s0;uniform vec3 cp,sun;uniform float f,k;
      float lit(vec3 w){vec4 a=s0*vec4(w,1.);vec2 e=abs(a.xy-.5);if(max(e.x,e.y)<.49)return step(a.z-.0004,texture2D(sn,a.xy).r);vec4 q=s1*vec4(w,1.);e=abs(q.xy-.5);if(max(e.x,e.y)>.495)return 1.;return step(q.z-.0008,texture2D(sm,q.xy).r);}
      void main(){vec4 w=ivp*vec4(vec3(uv0,texture2D(dep,uv0).r)*2.-1.,1.);w/=w.w;vec3 d=w.xyz-cp;float L=min(length(d),190.);d=normalize(d);float j=ign(gl_FragCoord.xy,f),a=0.,tr=1.,pt=0.;
        for(int i=0;i<18;i++){float u=(float(i)+j)/18.;float t=L*u*u;float dt=max(t-pt,0.);pt=t;vec3 p=cp+d*t;float den=.0042*exp(-max(p.y,0.)*.10)+.0011;a+=lit(p)*den*dt*tr;tr*=exp(-den*dt);}
        float c=dot(d,sun);float ph=.16*(1.-.55)/(1.)+ .62*(1.-.62*.62)/pow(1.+.62*.62-2.*.62*c,1.5)*.25;gl_FragColor=vec4(a*ph*k,-1.,0.,1.);}`,
      {
        dep: T(null),
        sm: T(null),
        sn: T(null),
        ivp: M4(),
        s1: M4(),
        s0: M4(),
        cp: T(new THREE.Vector3()),
        sun: T(new THREE.Vector3()),
        f: T(0),
        k: T(1),
      },
    );
    this.mRayb = pass(
      `uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=texture2D(t,uv0+vec2(float(i),float(j))*px).r;gl_FragColor=vec4(s/25.);}`,
      { t: T(null), px: V2() },
    );
    // light + contact shading + shafts, then blended with the previous frames
    this.mMix = pass(
      `uniform sampler2D t,ao,ray;uniform float kAO;uniform vec3 rc;void main(){vec4 c=texture2D(t,uv0);vec3 x=min(c.rgb,vec3(40.));float o=mix(1.,texture2D(ao,uv0).r,kAO);float l=dot(x,vec3(.3,.6,.1));o=mix(o,1.,smoothstep(1.2,4.,l));x*=mix(vec3(o),vec3(pow(o,.75),o,pow(o,1.15)),.35);x+=texture2D(ray,uv0).r*rc;gl_FragColor=vec4(x,c.a);}`,
      { t: T(null), ao: T(null), ray: T(null), kAO: T(0), rc: T(new THREE.Vector3()) },
    );
    this.mTAA = pass(
      `uniform sampler2D t,h,dep;uniform mat4 ivp,pvp;uniform vec2 px,jit;uniform float reset;
      vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
      void main(){vec4 c=texture2D(t,uv0);vec3 m=vec3(0.),q=vec3(0.),x=tm(c.rgb);float dn=1.,al=c.a;vec2 du=uv0;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 o=vec2(float(i),float(j))*px;vec4 s=texture2D(t,uv0+o);vec3 k=tm(s.rgb);m+=k;q+=k*k;float d=texture2D(dep,uv0+o).r;if(d<dn){dn=d;du=uv0+o;al=s.a;}}
        m/=9.;q=sqrt(max(q/9.-m*m,0.));vec4 w=ivp*vec4(vec3(uv0,dn)*2.-1.,1.);w/=w.w;vec4 p=pvp*w;vec2 u=al<.5?uv0:p.xy/p.w*.5+.5;
        if(reset>.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.){gl_FragColor=c;return;}
        vec2 s=1./px,z=u*s-.5,f=fract(z);z-=f;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wm=w1+w2,o=w2/wm;vec2 a=(z-.5)*px,b=(z+.5+o)*px,e=(z+2.5)*px;
        vec4 H=texture2D(h,vec2(b.x,b.y))*wm.x*wm.y+texture2D(h,vec2(a.x,b.y))*w0.x*wm.y+texture2D(h,vec2(e.x,b.y))*w3.x*wm.y+texture2D(h,vec2(b.x,a.y))*wm.x*w0.y+texture2D(h,vec2(b.x,e.y))*wm.x*w3.y;H/=wm.x*wm.y+(w0.x+w3.x)*wm.y+(w0.y+w3.y)*wm.x;
        vec3 y=tm(max(H.rgb,0.));float vel=length((uv0-u)*s);y=clamp(y,m-q*1.35,m+q*1.35);float k=mix(.075,.22,clamp(vel*.02,0.,1.));if(al<.5)k=.30;
        gl_FragColor=vec4(un(mix(y,x,k)),c.a);}`,
      {
        t: T(null),
        h: T(null),
        dep: T(null),
        ivp: M4(),
        pvp: M4(),
        px: V2(),
        jit: V2(),
        reset: T(0),
      },
    );
    this.mMove = pass(
      IGN +
        `uniform sampler2D t,dep;uniform mat4 ivp,pvp,ip;uniform float k,f,foc,ap,asp;uniform vec2 px;
      float z(vec2 u){vec4 p=ip*vec4(vec3(u,texture2D(dep,u).r)*2.-1.,1.);return -p.z/p.w;}
      void main(){vec4 c=texture2D(t,uv0);vec3 s=c.rgb;float j=ign(gl_FragCoord.xy,f);
        if(k>0.&&c.a>.5){vec4 w=ivp*vec4(vec3(uv0,texture2D(dep,uv0).r)*2.-1.,1.);w/=w.w;vec4 q=pvp*w;vec2 v=(uv0-(q.xy/q.w*.5+.5))*k;float l=length(v);v*=min(1.,.05/max(l,1e-5));if(l>.0006){float n=1.;for(int i=0;i<14;i++){vec4 a=texture2D(t,uv0+v*((float(i)+j)/14.-.5));if(a.a>.5){s+=min(a.rgb,vec3(20.));n+=1.;}}s/=n;}}
        if(ap>0.){float d=z(uv0),co=clamp(ap*abs(d-foc)/max(d,.1),0.,1.);if(co>.04){vec3 a=s;float n=1.;for(int i=0;i<26;i++){float r=sqrt((float(i)+j)/26.),t0=float(i)*2.39996+j*6.28;vec2 u=uv0+vec2(cos(t0)/asp,sin(t0))*r*co*.013;float e=z(u),q=clamp(ap*abs(e-foc)/max(e,.1),0.,1.);float w=e<d-.5?q:1.;vec3 b=min(texture2D(t,u).rgb,vec3(14.));w*=1.+.6*smoothstep(1.,5.,max(b.r,b.g));a+=b*w;n+=w;}s=a/n;}}
        gl_FragColor=vec4(s,1.);}`,
      {
        t: T(null),
        dep: T(null),
        ivp: M4(),
        pvp: M4(),
        ip: M4(),
        k: T(0),
        f: T(0),
        foc: T(10),
        ap: T(0),
        asp: T(1),
        px: V2(),
      },
    );
    this.mDown = pass(
      `uniform sampler2D t;uniform vec2 px;uniform float cut;vec3 S(vec2 o){vec3 c=min(texture2D(t,uv0+o*px).rgb,vec3(30.));return cut>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c;}
      void main(){vec3 c=S(vec2(0.))*.125+(S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.)))*.125+(S(vec2(-2.,0.))+S(vec2(2.,0.))+S(vec2(0.,-2.))+S(vec2(0.,2.)))*.0625+(S(vec2(-2.,-2.))+S(vec2(2.,-2.))+S(vec2(-2.,2.))+S(vec2(2.,2.)))*.03125;gl_FragColor=vec4(c,1.);}`,
      { t: T(null), px: V2(), cut: T(0) },
    );
    this.mUp = pass(
      `uniform sampler2D a,b;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture2D(b,uv0+vec2(float(i),float(j))*px).rgb*float((2-abs(i))*(2-abs(j)));gl_FragColor=vec4(mix(texture2D(a,uv0).rgb,s/16.,k),1.);}`,
      { a: T(null), b: T(null), px: V2(), k: T(0.6) },
    );
    this.mExp = pass(
      `uniform sampler2D t,p;uniform float k;void main(){float s=0.,w=0.;for(int i=0;i<8;i++)for(int j=0;j<8;j++){vec2 u=(vec2(float(i),float(j))+.5)/8.;float q=1.-.6*length(u-vec2(.5,.42));s+=log(max(dot(texture2D(t,u).rgb,vec3(.21,.72,.07)),.004))*q;w+=q;}float e=exp(s/w);float g=clamp(.235/e,.55,1.75);g=mix(1.,g,.75);float o=texture2D(p,vec2(.5)).r;gl_FragColor=vec4(o>0.?mix(o,g,k):g);}`,
      { t: T(null), p: T(null), k: T(1) },
    );
    this.mOut = pass(
      `#include <common>\n#include <tonemapping_pars_fragment>\nuniform sampler2D t,b,b4,e;uniform float kG,seed,asp,sharp,wet;uniform vec2 px,sp;uniform float sv;
      void main(){vec2 c0=uv0-.5;float r2=dot(c0*vec2(min(asp,1.6),1.),c0*vec2(min(asp,1.6),1.));vec2 ca=c0*r2*.0022*kG;
        vec3 c=texture2D(t,uv0).rgb;if(kG>0.){c.r=texture2D(t,uv0+ca).r;c.b=texture2D(t,uv0-ca).b;}
        if(sharp>0.){vec3 n=texture2D(t,uv0+vec2(0.,px.y)).rgb,s=texture2D(t,uv0-vec2(0.,px.y)).rgb,w=texture2D(t,uv0-vec2(px.x,0.)).rgb,q=texture2D(t,uv0+vec2(px.x,0.)).rgb;vec3 mn=min(c,min(min(n,s),min(w,q))),mx=max(c,max(max(n,s),max(w,q)));vec3 a=sqrt(clamp(min(mn,2.-mx)/max(mx,1e-3),0.,1.))*-.17*sharp;vec3 z=(c+(n+s+w+q)*a)/(1.+4.*a);c=mix(c,max(z,0.),step(max(mx.r,mx.g),1.8));}
        vec3 bl=texture2D(b,uv0).rgb;c=mix(c,bl,.075*kG);
        float vis=sv>0.?sv*smoothstep(1.2,5.,dot(texture2D(b4,sp).rgb,vec3(.333))):0.;if(vis>0.){vec2 d=(uv0-sp)*vec2(asp,1.);float l=length(d);c+=vec3(1.,.72,.42)*kG*vis*(.20*exp(-l*4.5)+.05*exp(-l*1.4));vec2 g=(uv0-(1.-sp))*vec2(asp,1.);c+=kG*vis*(vec3(.25,.5,.9)*.022*smoothstep(.11,.09,abs(length(g)-.02))+vec3(.9,.5,.2)*.016*smoothstep(.05,.0,abs(length((uv0-(.5+(.5-sp)*.55))*vec2(asp,1.))-.05)));}
        float ex=mix(1.,texture2D(e,vec2(.5)).r,kG);c*=ex*mix(1.05,1.62,kG);
        vec3 plain=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
        vec3 a=AgXToneMapping(c);a=max(a,0.);float y=dot(a,vec3(.2126,.7152,.0722));a=pow(a,vec3(1.27));float y2=dot(a,vec3(.2126,.7152,.0722));a=max(mix(vec3(y2),a,1.46),0.);
        a*=mix(vec3(.985,.995,1.02),vec3(1.045,1.0,.945),smoothstep(.03,.6,y));a*=1.-.36*smoothstep(.12,.62,r2);
        vec3 o=mix(plain,a,kG);o=mix(o*12.92,1.055*pow(max(o,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,o));
        float n=fract(sin(dot(gl_FragCoord.xy+seed*61.,vec2(12.9898,78.233)))*43758.5453)-.5;o+=n*mix(.004,.026*(1.-.6*y),kG);gl_FragColor=vec4(o,1.);}`,
      {
        t: T(null),
        b: T(null),
        b4: T(null),
        e: T(null),
        toneMappingExposure: T(1),
        kG: T(0),
        seed: T(0),
        asp: T(1),
        sharp: T(0),
        wet: T(0),
        px: V2(),
        sp: V2(),
        sv: T(0),
      },
    );
    const one = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1),
      no = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    one.needsUpdate = no.needsUpdate = true;
    this.white = one;
    this.black = no;
  }
  /** Every finishing step and what it draws on, so they can be prepared early. */
  passes() {
    const off = [this.cleaner(), this.mAO, this.mAOb, this.mRay, this.mRayb, this.mMix, this.mTAA, this.mMove, this.mDown, this.mUp, this.mExp];
    return [...off.map((m) => [m, this.tmp[0]]), [this.mOut, null]];
  }
  size(w, h) {
    this.w = w;
    this.h = h;
    const s = (t, k) => t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
    s(this.scene, 1);
    this.ao.forEach((t) => s(t, 2));
    this.ray.forEach((t) => s(t, 2.5));
    this.hist.forEach((t) => s(t, 1));
    this.tmp.forEach((t) => s(t, 1));
    this.g.forEach((t, i) => s(t, 2 ** (i + 1)));
    this.up.forEach((t, i) => s(t, 2 ** (i + 1)));
    this.first = true;
  }
  /** copy without stray infinities or blinding dots, which would smear through the smaller versions */
  clean(t, to) {
    const m = this.cleaner();
    m.uniforms.t.value = t;
    this.go(m, to);
  }
  cleaner() {
    return (this.mClean ??= pass(
      `uniform sampler2D t;void main(){vec3 c=texture2D(t,uv0).rgb;bool ok=c.r>=0.&&c.r<1e4&&c.g>=0.&&c.g<1e4&&c.b>=0.&&c.b<1e4;gl_FragColor=vec4(ok?min(c,vec3(9.)):vec3(.2),1.);}`,
      { t: T(null) },
    ));
  }
  go(m, target) {
    this.quad.material = m;
    this.r.setRenderTarget(target);
    this.r.render(this.quad, this.cam);
  }
  /** o: shutter, focus, aperture, lights [near,far], sun, rays, dt */
  render(scene, cam, o = {}) {
    const r = this.r,
      on = this.on,
      Q = this.Q,
      f = ++this.frame % 64,
      taa = Q.taa && !this.noTAA;
    const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      ivp = vp.clone().invert(),
      e = cam.projectionMatrix.elements,
      j = HAL[this.frame % 8],
      k8 = e[8],
      k9 = e[9];
    if (this.first) this.prev.copy(vp);
    if (taa) {
      e[8] += (j[0] * 2) / this.w;
      e[9] += (j[1] * 2) / this.h;
    }
    r.setRenderTarget(this.scene);
    r.render(scene, cam);
    const dep = this.scene.depthTexture;
    let u;
    e[8] = k8;
    e[9] = k9;
    const doAO = on.ao > 0.01 && Q.ao;
    if (doAO) {
      u = this.mAO.uniforms;
      u.dep.value = dep;
      u.ip.value.copy(cam.projectionMatrixInverse);
      u.pm.value.copy(cam.projectionMatrix);
      u.px.value.set(1 / this.w, 1 / this.h);
      u.f.value = taa ? f : 0;
      this.go(this.mAO, this.ao[0]);
      this.mAOb.uniforms.t.value = this.ao[0].texture;
      this.mAOb.uniforms.px.value.set(2 / this.w, 2 / this.h);
      this.go(this.mAOb, this.ao[1]);
    }
    const doRay = on.shaft > 0.01 && Q.shafts && o.lights?.[1].shadow.map && o.lights[0].castShadow;
    if (doRay) {
      u = this.mRay.uniforms;
      u.dep.value = dep;
      u.sn.value = o.lights[0].shadow.map.depthTexture;
      u.sm.value = o.lights[1].shadow.map.depthTexture;
      u.s0.value.copy(o.lights[0].shadow.matrix);
      u.s1.value.copy(o.lights[1].shadow.matrix);
      u.ivp.value.copy(ivp);
      u.cp.value.copy(cam.position);
      u.sun.value.copy(o.sun);
      u.f.value = taa ? f : 0;
      u.k.value = on.shaft * (o.rays ?? 1);
      this.go(this.mRay, this.ray[0]);
      this.mRayb.uniforms.t.value = this.ray[0].texture;
      this.mRayb.uniforms.px.value.set(1.2 / this.ray[0].width, 1.2 / this.ray[0].height);
      this.go(this.mRayb, this.ray[1]);
    }
    u = this.mMix.uniforms;
    u.t.value = this.scene.texture;
    u.ao.value = doAO ? this.ao[1].texture : this.white;
    u.ray.value = doRay ? this.ray[1].texture : this.black;
    u.kAO.value = on.ao;
    if (o.rayColor) u.rc.value.set(o.rayColor.r, o.rayColor.g, o.rayColor.b);
    this.go(this.mMix, this.tmp[0]);
    let cur = this.tmp[0];
    if (taa) {
      const a = this.hist[this.frame & 1],
        b = this.hist[1 - (this.frame & 1)];
      u = this.mTAA.uniforms;
      u.t.value = cur.texture;
      u.h.value = b.texture;
      u.dep.value = dep;
      u.ivp.value.copy(ivp);
      u.pvp.value.copy(this.prev);
      u.px.value.set(1 / this.w, 1 / this.h);
      u.reset.value = this.first ? 1 : 0;
      this.go(this.mTAA, a);
      cur = a;
    }
    const sh = on.blur * (o.shutter ?? 1),
      ap = Q.dof ? (o.aperture || 0) * on.grade : 0;
    if (sh > 0.01 || ap > 0) {
      u = this.mMove.uniforms;
      u.t.value = cur.texture;
      u.dep.value = dep;
      u.ivp.value.copy(ivp);
      u.pvp.value.copy(this.prev);
      u.ip.value.copy(cam.projectionMatrixInverse);
      u.k.value = sh;
      u.f.value = f;
      u.foc.value = o.focus || 10;
      u.ap.value = ap;
      u.asp.value = this.w / this.h;
      this.go(this.mMove, this.tmp[1]);
      cur = this.tmp[1];
    }
    if (on.grade > 0.01) {
      let src = cur;
      for (let i = 0; i < 6; i++) {
        u = this.mDown.uniforms;
        u.t.value = src.texture;
        u.px.value.set(1 / src.width, 1 / src.height);
        u.cut.value = i ? 0 : 1;
        this.go(this.mDown, this.g[i]);
        src = this.g[i];
      }
      let b = this.g[5];
      for (let i = 4; i >= 0; i--) {
        u = this.mUp.uniforms;
        u.a.value = this.g[i].texture;
        u.b.value = b.texture;
        u.px.value.set(1 / b.width, 1 / b.height);
        u.k.value = 0.62;
        this.go(this.mUp, this.up[i]);
        b = this.up[i];
      }
      const p = this.exp[this.frame & 1],
        q = this.exp[1 - (this.frame & 1)];
      u = this.mExp.uniforms;
      u.t.value = this.g[4].texture;
      u.p.value = q.texture;
      u.k.value = this.first || this.hard ? 1 : 1 - Math.exp(-(o.dt || 0.016) * 1.6);
      this.go(this.mExp, p);
      this.eNow = p;
    }
    u = this.mOut.uniforms;
    u.t.value = cur.texture;
    u.b.value = on.grade > 0.01 ? this.up[0].texture : this.black;
    u.b4.value = this.g[2].texture;
    u.e.value = on.grade > 0.01 ? this.eNow.texture : this.white;
    u.kG.value = on.grade;
    u.seed.value = Math.random();
    u.asp.value = this.w / this.h;
    u.sharp.value = taa ? 0.9 : 0.35;
    u.px.value.set(1 / this.w, 1 / this.h);
    {
      const sv = o.sunSeen || o.sun || cam.position,
        p = new THREE.Vector3().copy(cam.position).addScaledVector(sv, 1000).applyMatrix4(vp);
      const fr = new THREE.Vector3().copy(sv).dot(cam.getWorldDirection(new THREE.Vector3())) > 0;
      u.sp.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
      const ed = Math.max(Math.abs(p.x), Math.abs(p.y));
      u.sv.value = fr ? Math.max(0, 1 - Math.max(0, ed - 0.7) / 0.8) * (o.flare ?? 1) : 0;
    }
    this.go(this.mOut, null);
    this.prev.copy(vp);
    this.first = false;
  }
  dispose() {
    for (const t of [
      this.scene,
      this.ao,
      this.ray,
      this.hist,
      this.tmp,
      this.g,
      this.up,
      this.exp,
    ].flat())
      t.dispose();
    for (const k in this) if (this[k]?.isMaterial) this[k].dispose();
    this.white.dispose();
    this.black.dispose();
    this.quad.geometry.dispose();
  }
}
