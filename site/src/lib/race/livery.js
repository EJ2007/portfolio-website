// Paint and lettering for MFE 26, drawn on one canvas. Sponsor logos are left off on purpose.
import * as THREE from "three";
const W = 2048,
  SX = W / 2.42,
  SY = 700 / 0.8,
  px = (x) => (x + 0.66) * SX,
  py = (y) => (0.8 - y) * SY;
/** red: flame colour, edge: outline, num: race number, own: true puts the team's lettering on */
export function livery({ red = "#d0121b", edge = "#f3f1ec", num = "17", own = true }) {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  g.lineJoin = g.lineCap = "round";
  // a tongue of flame: starts wide at (x,y), sweeps back `len` metres, bends by `bend`, flicks at the end
  const tongue = (x, y, len, th, ang, bend, flick = 0) => {
    const L = [],
      R = [],
      n = 34;
    let a = ang,
      cx = x,
      cy = y;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = th * (0.55 + 0.45 * Math.sin((Math.min(1, t * 2.4) * Math.PI) / 2)) * (1 - t) ** 0.85;
      const nx = -Math.sin(a),
        ny = Math.cos(a);
      L.push([cx + (nx * w) / 2, cy + (ny * w) / 2]);
      R.unshift([cx - (nx * w) / 2, cy - (ny * w) / 2]);
      a += bend / n + (flick * t * t * 3) / n;
      cx += (Math.cos(a) * len) / n;
      cy += (Math.sin(a) * len) / n;
    }
    return L.concat(R);
  };
  const trace = (p) => {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))));
    g.closePath();
  };
  const F = [
    // measured by eye from the side photo
    tongue(-0.52, 0.3, 0.95, 0.105, 0.52, -0.95, 0.5),
    tongue(-0.3, 0.345, 0.88, 0.085, 0.34, -0.1, -0.9),
    tongue(-0.15, 0.385, 0.62, 0.08, 0.62, -1.35, 1.1),
    tongue(-0.05, 0.3, 0.92, 0.08, -0.1, 0.55, -0.9),
    tongue(0.05, 0.235, 1.02, 0.075, -0.28, 0.72, -0.3),
    tongue(0.2, 0.43, 0.66, 0.08, 0.18, -0.85, 1.6),
    tongue(0.32, 0.3, 0.8, 0.07, 0.3, -0.72, 1.3),
    tongue(0.42, 0.18, 0.95, 0.07, -0.02, 0.45, 0.3),
    tongue(0.62, 0.395, 0.62, 0.075, -0.3, 0.85, 0.4),
    tongue(0.8, 0.245, 0.72, 0.07, 0.38, -0.55, 0.9),
    tongue(1.0, 0.33, 0.62, 0.08, 0.1, 0.35, 0.5),
    tongue(0.95, 0.13, 0.7, 0.055, 0.1, 0.3, 0.2),
  ];
  g.save();
  g.beginPath();
  g.rect(0, 0, W, 700);
  g.clip();
  g.strokeStyle = edge;
  g.lineWidth = 15;
  F.forEach((p) => {
    trace(p);
    g.stroke();
  });
  const gr = g.createLinearGradient(0, py(0.55), 0, py(0.08));
  gr.addColorStop(0, red);
  gr.addColorStop(1, red);
  g.fillStyle = gr;
  F.forEach((p) => {
    trace(p);
    g.fill();
  });
  g.globalAlpha = 0.32;
  g.fillStyle = "#000";
  F.forEach((p, i) => {
    if (i % 2) return;
    const m = p.map(([x, y], k) => [x + 0.035, y - 0.012 - (k % 2 ? 0 : 0.001)]);
    g.save();
    trace(p);
    g.clip();
    trace(m.map(([x, y]) => [x, y - 0.018]));
    g.lineWidth = 5;
    g.strokeStyle = "#000";
    g.stroke();
    g.restore();
  });
  g.globalAlpha = 1;
  const belt = () => {
    g.beginPath();
    g.moveTo(px(-0.62), py(0.325));
    g.bezierCurveTo(px(-0.42), py(0.355), px(-0.2), py(0.475), px(0.02), py(0.56));
    g.bezierCurveTo(px(0.2), py(0.632), px(0.42), py(0.628), px(0.7), py(0.592));
    g.bezierCurveTo(px(1.02), py(0.562), px(1.2), py(0.52), px(1.52), py(0.405));
  };
  belt();
  g.strokeStyle = edge;
  g.lineWidth = 33;
  g.stroke();
  belt();
  g.strokeStyle = red;
  g.lineWidth = 23;
  g.stroke();
  g.restore();
  const word = (t, x, y, w, h, font, fill, align = "center") => {
    g.font = font;
    g.fillStyle = fill;
    g.textAlign = align;
    g.textBaseline = "middle";
    const m = g.measureText(t).width,
      k = Math.min(1, w / m);
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.scale(k, 1);
    g.fillText(t, 0, 0);
    g.restore();
  };
  if (own) {
    word("McGill", 10, 720, 940, 270, '600 270px "Times New Roman",Times,serif', "#f6f4ef");
    word(
      "LOVE OF THE GAME",
      1000,
      720,
      1030,
      270,
      '800 230px "Arial Narrow",Impact,Arial,sans-serif',
      "#f6f4ef",
    );
    word("MFE", 420, 1010, 560, 280, "italic 800 270px Arial,Helvetica,sans-serif", red);
  }
  word(num, 10, 1010, 390, 280, "800 330px Arial,Helvetica,sans-serif", "#f6f4ef");
  // electrical warning sign
  g.fillStyle = "#f4c414";
  g.strokeStyle = "#111";
  g.lineWidth = 14;
  g.beginPath();
  g.moveTo(1160, 1030);
  g.lineTo(1290, 1270);
  g.lineTo(1030, 1270);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = "#111";
  g.beginPath();
  g.moveTo(1178, 1090);
  g.lineTo(1122, 1188);
  g.lineTo(1158, 1188);
  g.lineTo(1138, 1254);
  g.lineTo(1200, 1160);
  g.lineTo(1164, 1160);
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const CELLS = `vec4 at(vec2 q,vec4 c){vec2 i=step(vec2(0.),q)*step(q,vec2(1.));vec2 u=mix(c.xy,c.zw,clamp(q,0.,1.))/2048.;vec4 t=texture2D(tLi,vec2(u.x,1.-u.y));return vec4(t.rgb,t.a*i.x*i.y);}
  const vec4 cSide=vec4(0.,0.,2048.,700.),cName=vec4(0.,710.,960.,1000.),cLove=vec4(995.,710.,2040.,1000.),cNum=vec4(0.,1005.,400.,1295.),cMfe=vec4(410.,1005.,990.,1295.),cWarn=vec4(1015.,1015.,1305.,1285.);`;
