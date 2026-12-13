// Procedural textures drawn on canvases, so the game needs no image files.
import * as THREE from 'three';

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function canvas(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function noise(g, s, n, colors, rmin = 1, rmax = 3, alpha = 0.5) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * rnd();
    g.fillStyle = colors[(rnd() * colors.length) | 0];
    const r = rmin + rnd() * (rmax - rmin);
    g.fillRect(rnd() * s, rnd() * s, r, r);
  }
  g.globalAlpha = 1;
}

export const T = {};
export function makeTextures() {
  T.grass = canvas(256, (g, s) => {
    g.fillStyle = '#5f9e3f'; g.fillRect(0, 0, s, s);
    noise(g, s, 5000, ['#4d8a33', '#74b04f', '#3f7a2a', '#86c05c'], 1, 4, 0.7);
    for (let i = 0; i < 900; i++) { g.strokeStyle = rnd() > .5 ? '#7cbc55' : '#3f7a2a'; g.globalAlpha = .6; const x = rnd() * s, y = rnd() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 2 - 1, y - 3 - rnd() * 4); g.stroke(); }
    g.globalAlpha = 1;
  });
  T.asphalt = canvas(256, (g, s) => {
    g.fillStyle = '#4a4c52'; g.fillRect(0, 0, s, s);
    noise(g, s, 9000, ['#3b3d42', '#5a5c62', '#2f3135', '#66686e'], 1, 2, 0.8);
  });
  T.sidewalk = canvas(256, (g, s) => {
    g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, s, s);
    noise(g, s, 4000, ['#b8b5ae', '#d8d5ce', '#a9a69f'], 1, 2, 0.6);
    g.strokeStyle = '#9d9a93'; g.lineWidth = 3; g.strokeRect(0, 0, s, s); g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
  });
  T.brick = canvas(256, (g, s) => {
    g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, s, s);
    const bh = s / 8, bw = s / 4;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      const x = c * bw + (r % 2) * bw / 2;
      const v = 0.85 + rnd() * 0.3;
      g.fillStyle = `rgb(${255 * v | 0},${250 * v | 0},${245 * v | 0})`;
      g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
    }
    noise(g, s, 2500, ['#000', '#fff'], 1, 2, 0.08);
  });
  T.siding = canvas(256, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) { const y = i * s / 8; const gr = g.createLinearGradient(0, y, 0, y + s / 8); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.85, '#e9e9e9'); gr.addColorStop(1, '#bdbdbd'); g.fillStyle = gr; g.fillRect(0, y, s, s / 8); }
    noise(g, s, 1500, ['#000'], 1, 2, 0.05);
  });
  T.plaster = canvas(256, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    noise(g, s, 6000, ['#e8e8e8', '#f4f4f4', '#dcdcdc'], 1, 3, 0.5);
  });
  T.roof = canvas(256, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    const rh = s / 8, tw = s / 6;
    for (let r = 0; r < 8; r++) for (let c = -1; c < 7; c++) {
      const v = 0.75 + rnd() * 0.25, x = c * tw + (r % 2) * tw / 2;
      g.fillStyle = `rgb(${255 * v | 0},${255 * v | 0},${255 * v | 0})`;
      g.fillRect(x + 1, r * rh, tw - 2, rh - 3);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 1, r * rh + rh - 4, tw - 2, 3);
    }
  });
  T.wood = canvas(256, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    const pw = s / 6;
    for (let i = 0; i < 6; i++) {
      const v = 0.8 + rnd() * 0.2; g.fillStyle = `rgb(${255 * v | 0},${235 * v | 0},${210 * v | 0})`; g.fillRect(i * pw, 0, pw - 2, s);
      for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(120,80,40,.18)'; g.beginPath(); const x = i * pw + rnd() * pw; g.moveTo(x, 0); g.bezierCurveTo(x + 4, s / 3, x - 4, s * 2 / 3, x, s); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * pw, (rnd() * s) | 0, pw, 2);
    }
  });
  T.tile = canvas(256, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = .92 + rnd() * .08; g.fillStyle = `rgb(${255 * v | 0},${255 * v | 0},${255 * v | 0})`; g.fillRect(c * 64 + 2, r * 64 + 2, 60, 60); }
    g.fillStyle = '#bbb';
  });
  T.carpet = canvas(128, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    noise(g, s, 5000, ['#dcdcdc', '#f0f0f0', '#c8c8c8'], 1, 2, 0.8);
  });
  T.sand = canvas(256, (g, s) => {
    g.fillStyle = '#f0dcaa'; g.fillRect(0, 0, s, s);
    noise(g, s, 9000, ['#e3cb92', '#f7e7bd', '#d8bd84', '#fff3d6'], 1, 2, 0.8);
  });
  T.fabric = canvas(128, (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 4) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(i, 0, 2, s); g.fillRect(0, i, s, 2); }
  });
  T.waterN = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const img = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const a = Math.sin(x / 256 * Math.PI * 8 + Math.sin(y / 256 * Math.PI * 4) * 2), b = Math.cos(y / 256 * Math.PI * 10 + Math.sin(x / 256 * Math.PI * 6));
      const i = (y * 256 + x) * 4; img.data[i] = 128 + a * 40; img.data[i + 1] = 128 + b * 40; img.data[i + 2] = 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  return T;
}

// Face drawn on the front of a character's head
export function faceTexture(skin, eye = '#3a2a1a', girl = false) {
  return canvas(128, (g, s) => {
    g.fillStyle = skin; g.fillRect(0, 0, s, s);
    // face is centered at u=0.25 because sphere UV wraps; we draw at the front quarter
    const cx = s * 0.25, cy = s * 0.52; // sphere u=0.25 faces +z (front)
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx - 9, cy - 4, 5, 6, 0, 0, 7); g.ellipse(cx + 9, cy - 4, 5, 6, 0, 0, 7); g.fill();
    g.fillStyle = eye; g.beginPath(); g.arc(cx - 9, cy - 3, 3.4, 0, 7); g.arc(cx + 9, cy - 3, 3.4, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 8, cy - 4.5, 1.2, 0, 7); g.arc(cx + 10, cy - 4.5, 1.2, 0, 7); g.fill();
    if (girl) { g.strokeStyle = '#2a1b16'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx - 14, cy - 9); g.lineTo(cx - 12, cy - 11); g.moveTo(cx + 14, cy - 9); g.lineTo(cx + 12, cy - 11); g.stroke(); }
    g.fillStyle = 'rgba(255,120,120,.35)'; g.beginPath(); g.arc(cx - 15, cy + 6, 4, 0, 7); g.arc(cx + 15, cy + 6, 4, 0, 7); g.fill();
    g.strokeStyle = '#8a3b3b'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy + 6, 6, 0.2, Math.PI - 0.2); g.stroke();
  });
}

// Text sign (for shop names, name tags)
export function textTexture(text, bg, fg = '#fff', w = 512, h = 128, font = 600) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; const r = h * 0.25; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, r); g.fill(); }
  g.fillStyle = fg; g.font = `${font} ${h * 0.5}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h * 0.54, w - 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
