// Görseller: sprite sayfaları (assets/sprites), kodla çizilen gece limanı, bina cephesi, pencereler, panjurlar, kapak.
import { C, THEMES } from './config.js';

// Sprite sayfaları: hepsi 4 sütun x 3 satır, kare hücre (tools/sprites.py üretir)
export const SHEETS = {
  hero: { file: 'hero.webp', cell: 256, base: 244 },
  items: { file: 'items.webp', cell: 256, base: 244 },
};
export const UNIT = 220; // tools/sprites.py: grubun en büyük karesinin boyu
// Kare numaraları
export const F = {
  hero: { front: [0, 1, 2, 3], back: [4, 5, 6, 7], fall: 8, dizzy: 9, spinach: 10, win: 11 },
  ball: 0, spinach: 1, barrel: 2, buoy: 3,
  pirate: { front: [4, 5, 6, 5], back: [7, 7, 7, 7] },
  gull: { sit: 8, fly: 9, back: 10 },
  coin: 11,
};

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Deniz / liman arka planı (geniş çizilir, sahne ortalar) */
export function background(width, height) {
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const g = cv.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, height);
  gr.addColorStop(0, '#0b1a3d');
  gr.addColorStop(0.45, '#28356f');
  gr.addColorStop(0.68, '#c0607a');
  gr.addColorStop(0.74, '#f6a35c');
  gr.addColorStop(0.745, '#1c4f7c');
  gr.addColorStop(1, '#0a2440');
  g.fillStyle = gr;
  g.fillRect(0, 0, width, height);
  // yıldızlar
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) {
    const x = rnd() * width,
      y = rnd() * height * 0.55,
      r = rnd() * 1.6 + 0.3;
    g.fillStyle = `rgba(255,245,220,${0.25 + rnd() * 0.7})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // ay
  const mx = width * 0.83,
    my = height * 0.17;
  gr = g.createRadialGradient(mx, my, 10, mx, my, 120);
  gr.addColorStop(0, 'rgba(255,240,200,0.5)');
  gr.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = gr;
  g.fillRect(mx - 130, my - 130, 260, 260);
  g.fillStyle = '#fff1c9';
  g.beginPath();
  g.arc(mx, my, 38, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#e6d3a5';
  for (const [dx, dy, r] of [[-12, -8, 7], [10, 6, 9], [-4, 16, 5]]) {
    g.beginPath();
    g.arc(mx + dx, my + dy, r, 0, Math.PI * 2);
    g.fill();
  }
  const horizon = height * 0.745;
  // uzak kıyı ve deniz feneri (sol)
  g.fillStyle = '#16284c';
  g.beginPath();
  g.moveTo(0, horizon);
  g.quadraticCurveTo(width * 0.08, horizon - 50, width * 0.2, horizon - 18);
  g.lineTo(width * 0.24, horizon);
  g.fill();
  const lx = width * 0.1,
    ly = horizon - 40;
  g.fillStyle = '#e9e1cf';
  g.beginPath();
  g.moveTo(lx - 14, ly);
  g.lineTo(lx - 8, ly - 120);
  g.lineTo(lx + 8, ly - 120);
  g.lineTo(lx + 14, ly);
  g.fill();
  g.fillStyle = '#c33b3b';
  for (const k of [0.22, 0.58]) g.fillRect(lx - 13 + k * 4, ly - 120 * k - 16, 26 - k * 8, 16);
  g.fillStyle = '#ffe58a';
  g.fillRect(lx - 9, ly - 140, 18, 18);
  g.fillStyle = '#2a2a3a';
  g.fillRect(lx - 12, ly - 146, 24, 6);
  gr = g.createRadialGradient(lx, ly - 131, 4, lx, ly - 131, 160);
  gr.addColorStop(0, 'rgba(255,230,140,0.45)');
  gr.addColorStop(1, 'rgba(255,230,140,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(lx, ly - 131);
  g.lineTo(lx + 260, ly - 190);
  g.lineTo(lx + 260, ly - 80);
  g.fill();
  // uzak yelkenli (sağ)
  const sx = width * 0.9,
    sy = horizon - 4;
  g.fillStyle = '#132447';
  g.beginPath();
  g.moveTo(sx - 46, sy - 14);
  g.lineTo(sx + 46, sy - 14);
  g.lineTo(sx + 32, sy);
  g.lineTo(sx - 34, sy);
  g.fill();
  g.fillRect(sx - 2, sy - 92, 4, 80);
  g.beginPath();
  g.moveTo(sx + 3, sy - 88);
  g.lineTo(sx + 38, sy - 22);
  g.lineTo(sx + 3, sy - 22);
  g.fill();
  g.beginPath();
  g.moveTo(sx - 3, sy - 76);
  g.lineTo(sx - 30, sy - 22);
  g.lineTo(sx - 3, sy - 22);
  g.fill();
  // dalga çizgileri
  for (let i = 0; i < 26; i++) {
    const y = horizon + 8 + i * i * 0.36 + i * 3;
    g.strokeStyle = `rgba(160,210,255,${0.05 + i * 0.006})`;
    g.lineWidth = 1 + i * 0.08;
    g.beginPath();
    for (let x = -20; x < width + 20; x += 18) {
      const yy = y + Math.sin(x * 0.03 + i * 1.7) * (1.5 + i * 0.2);
      x === -20 ? g.moveTo(x, yy) : g.lineTo(x, yy);
    }
    g.stroke();
  }
  // ay yansıması
  g.fillStyle = 'rgba(255,236,180,0.18)';
  for (let i = 0; i < 14; i++) {
    const y = horizon + 6 + i * 11,
      w = 60 - i * 2.5 + Math.sin(i) * 10;
    g.fillRect(mx - w / 2, y, w, 3);
  }
  return cv;
}

/** Yumuşak parıltı (süper ıspanak, güç halkası) */
export function glowCanvas(color, size = 96) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return cv;
}

/** Resimleri indirir (onProgress 0..1) */
export async function loadSheets(onProgress) {
  const names = Object.keys(SHEETS);
  const out = {};
  let done = 0;
  await Promise.all(
    names.map(
      (n) =>
        new Promise((res) => {
          const img = new Image();
          const url = './assets/sprites/' + SHEETS[n].file + '?v=' + C.surum;
          const end = () => {
            if (img.naturalWidth) out[n] = img;
            done++;
            onProgress?.(done / names.length);
            res();
          };
          img.onload = end;
          // Test sunucusu (raw.githack) görselleri başka kökenden verir: CORS ile istenmezse tuval kirlenir ve sahne açılmaz.
          img.onerror = () => {
            if (img.crossOrigin) {
              img.crossOrigin = null;
              img.src = url;
            } else end();
          };
          img.crossOrigin = 'anonymous';
          img.src = url;
        }),
    ),
  );
  return out;
}

/** Sprite karesini tuvale çizer: (x, y) = ayak (taban) noktası, hh = ekrandaki boy */
export function putFrame(g, img, frame, x, y, hh, { flip = false, rot = 0, round = false } = {}) {
  if (!img) return;
  const cell = 256,
    sx = (frame % 4) * cell,
    sy = Math.floor(frame / 4) * cell,
    k = hh / UNIT;
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.drawImage(img, sx, sy, cell, cell, (-cell / 2) * k, round ? (-cell / 2) * k : -244 * k, cell * k, cell * k);
  g.restore();
}

// Kapak (yükleme + ana menü): liman, Popeye ve peşinden kıvrılan fıçı dizisi, logo. Tuvale bir kez çizilir.

// ---------- bina parçaları (kodla çizilir, bölüm temasına göre) ----------
export const WIN = { w: 80, h: 84 }; // pencere içi
const cv2 = (w, h) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext('2d')];
};

/** Bir kat cephesi: duvar dokusu, alt korniş, yan sütunlar (pencereler ayrı çizilir) */
export function facadeRow(th) {
  const w = C.cols * C.colW + C.side * 2,
    h = C.floorH;
  const [cv, g] = cv2(w, h);
  seed = 11;
  g.fillStyle = th.wall;
  g.fillRect(0, 0, w, h);
  if (th.kind === 'brick') {
    const bh = 14,
      bw = 34;
    for (let r = 0; r * bh < h; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let x = -bw; x < w + bw; x += bw) {
        g.fillStyle = shade(th.wall, (rnd() - 0.5) * 0.18);
        g.fillRect(x + off + 1, r * bh + 1, bw - 2, bh - 2);
      }
    }
    g.fillStyle = th.mortar;
    g.globalAlpha = 0.55;
    for (let r = 0; r * bh < h; r++) g.fillRect(0, r * bh, w, 1.5);
    g.globalAlpha = 1;
  } else if (th.kind === 'stone') {
    const bh = 28,
      bw = 62;
    for (let r = 0; r * bh < h; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let x = -bw; x < w + bw; x += bw) {
        g.fillStyle = shade(th.wall, (rnd() - 0.5) * 0.12);
        g.fillRect(x + off + 2, r * bh + 2, bw - 4, bh - 4);
      }
    }
  } else {
    // boyalı tahta kaplama
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = shade(th.wall, (rnd() - 0.5) * 0.1);
      g.fillRect(0, y, w, 15);
      g.fillStyle = shade(th.wall, -0.35);
      g.fillRect(0, y + 14, w, 2);
    }
  }
  // kirlilik lekeleri
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.05})`;
    g.beginPath();
    g.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 30, 4 + rnd() * 10, 0, 0, Math.PI * 2);
    g.fill();
  }
  // yan sütunlar
  for (const x of [0, w - C.side]) {
    const gr = g.createLinearGradient(x, 0, x + C.side, 0);
    gr.addColorStop(0, shade(th.ledge, -0.25));
    gr.addColorStop(0.5, th.ledge);
    gr.addColorStop(1, shade(th.ledge, -0.35));
    g.fillStyle = gr;
    g.fillRect(x, 0, C.side, h);
    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.fillRect(x, h - 22, C.side, 2);
  }
  // alt korniş (basılacak çıkıntı)
  const ly = h - 14;
  g.fillStyle = shade(th.ledge, -0.45);
  g.fillRect(0, ly + 9, w, 5);
  g.fillStyle = th.ledge;
  g.fillRect(0, ly, w, 10);
  g.fillStyle = shade(th.ledge, 0.4);
  g.fillRect(0, ly, w, 2);
  return cv;
}

/** Pencere içi: perdeler, içeriden ışık (lit = ışıklı oda) */
export function windowBack(th, lit) {
  const [cv, g] = cv2(WIN.w, WIN.h);
  const gr = g.createLinearGradient(0, 0, 0, WIN.h);
  if (lit) {
    gr.addColorStop(0, shade(th.glow, -0.15));
    gr.addColorStop(1, shade(th.glow, -0.55));
  } else {
    gr.addColorStop(0, '#1f3358');
    gr.addColorStop(1, '#0d1a33');
  }
  g.fillStyle = gr;
  g.fillRect(0, 0, WIN.w, WIN.h);
  // perdeler
  for (const s of [0, 1]) {
    g.fillStyle = lit ? th.curtain : shade(th.curtain, -0.45);
    g.beginPath();
    const x0 = s ? WIN.w : 0,
      dir = s ? -1 : 1;
    g.moveTo(x0, 0);
    g.lineTo(x0 + dir * 26, 0);
    g.quadraticCurveTo(x0 + dir * 10, WIN.h * 0.5, x0 + dir * 18, WIN.h);
    g.lineTo(x0, WIN.h);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = 2;
    for (let k = 1; k < 4; k++) {
      g.beginPath();
      g.moveTo(x0 + dir * k * 6, 0);
      g.lineTo(x0 + dir * k * 5, WIN.h);
      g.stroke();
    }
  }
  // cam parıltısı
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.moveTo(30, 0);
  g.lineTo(46, 0);
  g.lineTo(20, WIN.h);
  g.lineTo(6, WIN.h);
  g.fill();
  return cv;
}

/** Pencere çerçevesi + denizlik (içi saydam; korsan arkada kalır) */
export function windowFrame(th) {
  const fw = WIN.w + 14,
    fh = WIN.h + 22;
  const [cv, g] = cv2(fw, fh);
  const ox = 7,
    oy = 6;
  g.fillStyle = shade(th.ledge, -0.2);
  g.fillRect(0, 0, fw, oy + 2);
  g.fillRect(0, 0, ox, oy + WIN.h);
  g.fillRect(fw - ox, 0, ox, oy + WIN.h);
  g.fillStyle = th.ledge;
  g.fillRect(1, 1, fw - 2, oy - 1);
  g.fillRect(1, 1, ox - 2, oy + WIN.h - 2);
  g.fillRect(fw - ox + 1, 1, ox - 2, oy + WIN.h - 2);
  // üst kemer (vasistas çubuğu)
  g.fillStyle = shade(th.ledge, -0.1);
  g.fillRect(ox, oy + 18, WIN.w, 4);
  g.fillRect(ox + WIN.w / 2 - 2, oy, 4, 20);
  // denizlik
  const sy = oy + WIN.h - 2;
  g.fillStyle = shade(th.ledge, -0.5);
  g.fillRect(0, sy + 10, fw, 6);
  g.fillStyle = th.ledge;
  g.fillRect(0, sy, fw, 11);
  g.fillStyle = shade(th.ledge, 0.45);
  g.fillRect(0, sy, fw, 2);
  return cv;
}

/** Panjur kanadı (sol yarı; sağ yarı ters çevrilerek çizilir) */
export function shutterHalf(th) {
  const w = WIN.w / 2 + 3,
    h = WIN.h;
  const [cv, g] = cv2(w, h);
  g.fillStyle = shade(th.shutter, -0.45);
  g.fillRect(0, 0, w, h);
  g.fillStyle = th.shutter;
  g.fillRect(3, 3, w - 6, h - 6);
  for (let y = 8; y < h - 6; y += 7) {
    g.fillStyle = shade(th.shutter, 0.25);
    g.fillRect(6, y, w - 12, 3);
    g.fillStyle = shade(th.shutter, -0.35);
    g.fillRect(6, y + 3, w - 12, 2);
  }
  g.fillStyle = '#c9c2a8';
  g.fillRect(w - 7, h / 2 - 4, 4, 8); // kulp
  return cv;
}

/** Hep kapalı (tahtayla çakılmış) pencere */
export function boarded(th) {
  const [cv, g] = cv2(WIN.w, WIN.h);
  g.fillStyle = '#16213a';
  g.fillRect(0, 0, WIN.w, WIN.h);
  seed = 5;
  const plank = (x1, y1, x2, y2) => {
    g.save();
    g.translate((x1 + x2) / 2, (y1 + y2) / 2);
    g.rotate(Math.atan2(y2 - y1, x2 - x1));
    const len = Math.hypot(x2 - x1, y2 - y1);
    g.fillStyle = '#3a2412';
    g.fillRect(-len / 2 - 2, -9, len + 4, 18);
    g.fillStyle = shade('#9b6a3c', (rnd() - 0.5) * 0.2);
    g.fillRect(-len / 2, -7, len, 14);
    g.fillStyle = '#5a3a1c';
    g.fillRect(-len / 2, 2, len, 2);
    g.fillStyle = '#d8d0c0';
    g.fillRect(-len / 2 + 6, -2, 3, 3);
    g.fillRect(len / 2 - 9, -2, 3, 3);
    g.restore();
  };
  plank(-6, 10, WIN.w + 6, 26);
  plank(-6, 52, WIN.w + 6, 64);
  plank(4, WIN.h, WIN.w - 4, 0);
  return cv;
}

/** Zemin katı: kapı, tente, kaldırım + rıhtım (binanın altında) */
export function groundFloor(th, width) {
  const bw = C.cols * C.colW + C.side * 2,
    h = 260;
  const [cv, g] = cv2(width, h);
  const bx = (width - bw) / 2;
  // rıhtım tahtaları
  const gr = g.createLinearGradient(0, 120, 0, h);
  gr.addColorStop(0, '#8a5a32');
  gr.addColorStop(1, '#4e3018');
  g.fillStyle = gr;
  g.fillRect(0, 140, width, h - 140);
  g.strokeStyle = 'rgba(30,15,5,0.6)';
  g.lineWidth = 2;
  for (let y = 152; y < h; y += 22) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(width, y);
    g.stroke();
  }
  // zemin kat duvarı
  g.drawImage(facadeRow(th), bx, 0, bw, 140);
  g.fillStyle = shade(th.wall, -0.2);
  g.fillRect(bx, 120, bw, 22);
  // kapı
  const dx = width / 2 - 46;
  g.fillStyle = shade(th.ledge, -0.3);
  g.fillRect(dx - 8, 30, 108, 112);
  g.fillStyle = '#4a2b17';
  g.fillRect(dx, 38, 92, 104);
  g.fillStyle = '#6b3f22';
  g.fillRect(dx + 6, 44, 38, 92);
  g.fillRect(dx + 48, 44, 38, 92);
  g.fillStyle = '#e9c46a';
  g.beginPath();
  g.arc(dx + 40, 92, 4, 0, Math.PI * 2);
  g.arc(dx + 52, 92, 4, 0, Math.PI * 2);
  g.fill();
  // tente
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#f4ecd8' : '#c23b33';
    g.beginPath();
    g.moveTo(dx - 24 + i * 19, 12);
    g.lineTo(dx - 24 + (i + 1) * 19, 12);
    g.lineTo(dx - 24 + (i + 1) * 19 + 3, 34);
    g.lineTo(dx - 24 + i * 19 + 3, 34);
    g.fill();
  }
  // çapa amblemi
  g.strokeStyle = '#ffd27a';
  g.lineWidth = 4;
  g.lineCap = 'round';
  const ax = width / 2,
    ay = 6;
  g.beginPath();
  g.moveTo(ax, ay - 2);
  g.lineTo(ax, ay + 0);
  g.stroke();
  // fıçılar ve halat yığını
  for (const [x, y, r] of [[bx + 60, 160, 26], [bx + 108, 166, 22], [bx + bw - 80, 162, 26]]) {
    g.fillStyle = '#7a4a24';
    g.beginPath();
    g.ellipse(x, y, r, r * 1.15, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#3c3c44';
    g.lineWidth = 4;
    for (const k of [-0.5, 0.5]) {
      g.beginPath();
      g.moveTo(x - r, y + k * r);
      g.lineTo(x + r, y + k * r);
      g.stroke();
    }
  }
  return cv;
}

/** Çatı: korniş, korkuluk, su deposu ve bayrak direği (direk ayrı çizilir) */
export function roofTop(th) {
  const bw = C.cols * C.colW + C.side * 2 + 30,
    h = 210;
  const [cv, g] = cv2(bw, h);
  // su deposu
  const tx = bw * 0.75;
  g.fillStyle = '#5b3a22';
  for (const k of [-34, 30]) g.fillRect(tx + k, 70, 6, 90);
  g.fillStyle = '#8a5a32';
  g.fillRect(tx - 46, 20, 92, 64);
  g.fillStyle = '#5b3a22';
  for (let x = tx - 46; x < tx + 46; x += 12) g.fillRect(x, 20, 2, 64);
  g.fillStyle = '#4a4f5a';
  g.beginPath();
  g.moveTo(tx - 54, 22);
  g.lineTo(tx, -2 + 6);
  g.lineTo(tx + 54, 22);
  g.fill();
  // korkuluk
  g.fillStyle = shade(th.ledge, -0.25);
  g.fillRect(14, 132, bw - 28, 8);
  for (let x = 20; x < bw - 20; x += 22) g.fillRect(x, 140, 7, 34);
  // korniş
  g.fillStyle = th.ledge;
  g.fillRect(0, 172, bw, 22);
  g.fillStyle = shade(th.ledge, 0.4);
  g.fillRect(0, 172, bw, 3);
  g.fillStyle = shade(th.ledge, -0.45);
  g.fillRect(0, 192, bw, 6);
  g.fillStyle = shade(th.wall, -0.15);
  g.fillRect(15, 198, bw - 30, 12);
  return cv;
}

/** Bayrak (dalgalanan kare için i: 0..3) */
export function flagCanvas(i = 0) {
  const [cv, g] = cv2(110, 70);
  g.fillStyle = '#e9e1cf';
  g.fillRect(0, 0, 6, 70);
  g.fillStyle = '#c23b33';
  g.beginPath();
  g.moveTo(6, 4);
  for (let x = 6; x <= 104; x += 4) g.lineTo(x, 4 + Math.sin(x * 0.08 + i * 1.6) * 4);
  for (let x = 104; x >= 6; x -= 4) g.lineTo(x, 40 + Math.sin(x * 0.08 + i * 1.6) * 4);
  g.fill();
  // çapa
  g.strokeStyle = '#ffe9a6';
  g.lineWidth = 4;
  g.lineCap = 'round';
  const ax = 52,
    ay = 22 + Math.sin(52 * 0.08 + i * 1.6) * 4;
  g.beginPath();
  g.moveTo(ax, ay - 12);
  g.lineTo(ax, ay + 10);
  g.moveTo(ax - 8, ay - 6);
  g.lineTo(ax + 8, ay - 6);
  g.moveTo(ax - 11, ay + 4);
  g.quadraticCurveTo(ax, ay + 18, ax + 11, ay + 4);
  g.stroke();
  return cv;
}

/** Küçük düşen eşyalar: yumurta, saksı */
export function eggCanvas() {
  const [cv, g] = cv2(40, 48);
  const gr = g.createRadialGradient(16, 16, 3, 20, 24, 22);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(1, '#d9d2bf');
  g.fillStyle = gr;
  g.strokeStyle = '#3a3226';
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(20, 25, 15, 20, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  return cv;
}
export function potCanvas() {
  const [cv, g] = cv2(64, 70);
  // çiçekler
  for (const [x, y, c] of [[22, 14, '#e2475a'], [40, 10, '#ffd34d'], [32, 22, '#e2475a']]) {
    g.fillStyle = '#2f8a3a';
    g.fillRect(x - 2, y, 4, 22);
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#2a1408';
  g.beginPath();
  g.moveTo(8, 32);
  g.lineTo(56, 32);
  g.lineTo(48, 68);
  g.lineTo(16, 68);
  g.closePath();
  g.fill();
  g.fillStyle = '#c2643a';
  g.beginPath();
  g.moveTo(11, 34);
  g.lineTo(53, 34);
  g.lineTo(46, 65);
  g.lineTo(18, 65);
  g.closePath();
  g.fill();
  g.fillStyle = '#d97a4c';
  g.fillRect(8, 30, 48, 9);
  return cv;
}

/** Uzak şehir siluetleri (yavaş kayan arka plan) */
export function skyline(width) {
  const [cv, g] = cv2(width, 260);
  seed = 23;
  for (const [col, base, hmax] of [['#1b2a55', 260, 180], ['#22336a', 260, 120]]) {
    let x = -10;
    while (x < width) {
      const w = 40 + rnd() * 70,
        h = 40 + rnd() * hmax;
      g.fillStyle = col;
      g.fillRect(x, base - h, w, h);
      g.fillStyle = 'rgba(255,214,120,0.55)';
      for (let yy = base - h + 10; yy < base - 10; yy += 16)
        for (let xx = x + 6; xx < x + w - 8; xx += 12) if (rnd() < 0.25) g.fillRect(xx, yy, 5, 7);
      x += w + 4;
    }
  }
  return cv;
}

/** Bulut */
export function cloudCanvas() {
  const [cv, g] = cv2(220, 90);
  g.fillStyle = 'rgba(240,230,255,0.16)';
  for (const [x, y, r] of [[60, 55, 34], [100, 42, 42], [145, 52, 34], [180, 62, 24], [35, 66, 22]]) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  return cv;
}

// Kapak (yükleme + ana menü): gece limanı, pencereli bina, sırtı dönük tırmanan Popeye, logo.
export function drawCover(width, height, images) {
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const g = cv.getContext('2d');
  g.drawImage(background(width, height), 0, 0);
  const u = height / 720;
  const th = THEMES[0];
  // eğik perspektifli bina (sol yarı)
  const bx = width * 0.08,
    bw = C.cols * C.colW + C.side * 2,
    k = (width * 0.5) / bw;
  const row = facadeRow(th),
    lit = windowBack(th, true),
    dark = windowBack(th, false),
    frame = windowFrame(th),
    sh = shutterHalf(th);
  const fh = C.floorH * k;
  seed = 3;
  for (let r = 0; r * fh < height + fh; r++) {
    const y = height - (r + 1) * fh + fh * 0.4;
    g.drawImage(row, bx, y, bw * k, fh);
    for (let c = 0; c < C.cols; c++) {
      const wx = bx + (C.side + c * C.colW + (C.colW - WIN.w) / 2) * k,
        wy = y + 8 * k;
      g.drawImage(rnd() < 0.45 ? lit : dark, wx, wy, WIN.w * k, WIN.h * k);
      if (rnd() < 0.3) {
        g.drawImage(sh, wx, wy, (WIN.w / 2) * k, WIN.h * k);
        g.save();
        g.translate(wx + WIN.w * k, wy);
        g.scale(-1, 1);
        g.drawImage(sh, 0, 0, (WIN.w / 2) * k, WIN.h * k);
        g.restore();
      }
      g.drawImage(frame, wx - 7 * k, wy - 6 * k, (WIN.w + 14) * k, (WIN.h + 22) * k);
    }
  }
  // Popeye (sırtı dönük, kollar yukarı) + düşen fıçı
  const px = bx + (C.side + 2.5 * C.colW) * k,
    py = height * 0.66;
  putFrame(g, images.hero, F.hero.back[2], px, py, 200 * u);
  putFrame(g, images.items, F.barrel, bx + (C.side + 3.5 * C.colW) * k, height * 0.2, 70 * u, { round: true, rot: 0.5 });
  putFrame(g, images.items, F.gull.fly, bx + bw * k * 0.95, height * 0.12, 80 * u);
  // logo
  const lx = width * 0.76,
    ly = height * 0.22,
    fs = height * 0.15;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const word = (text, y, size, c1, c2) => {
    g.font = size + 'px Lilita, Arial';
    g.lineWidth = size * 0.22;
    g.strokeStyle = '#0a1835';
    g.fillStyle = '#a8301f';
    g.strokeText(text, lx, y + size * 0.08);
    g.fillText(text, lx, y + size * 0.08);
    g.strokeText(text, lx, y);
    const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    gr.addColorStop(0, c1);
    gr.addColorStop(1, c2);
    g.fillStyle = gr;
    g.fillText(text, lx, y);
  };
  word('POPEYE', ly, fs, '#fff3a6', '#ffb31f');
  word('CLIMB', ly + fs * 0.98, fs * 1.08, '#ffd0a8', '#e2552f');
  putFrame(g, images.items, F.spinach, lx - fs * 2.1, ly + fs * 1.3, fs * 0.62);
  const flag = flagCanvas(1);
  g.drawImage(flag, lx + fs * 1.55, ly + fs * 0.45, fs * 0.9, fs * 0.58);
  return cv;
}
