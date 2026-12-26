// Oyun mantığı + çizim (Phaser sahnesi).
// Bina: C.cols sütun x spec.floors kat pencere. Popeye sırtı dönük tırmanır: sağ el / sol el sırayla
// yarım kat yukarı çeker, yana kayarak pencere değiştirir. Tuttuğu pencere (grip) = Math.ceil(row).
// Panjuru kapanan pencereden geçilmez; panjur ellerine kapanırsa can gider.
// Tehlikeler: çatıdan düşen eşyalar, pencereden fıçı atan korsanlar, yumurta bırakan martılar.
import { C, stageSpec } from './config.js';
import {
  SHEETS, F, UNIT, WIN, background, facadeRow, windowBack, windowFrame, shutterHalf, boarded,
  groundFloor, roofTop, flagCanvas, eggCanvas, potCanvas, cloudCanvas, glowCanvas,
} from './art.js';

const FH = C.floorH,
  CW = C.colW,
  BW = C.cols * CW + C.side * 2;
// Ekrandaki boylar (px)
const SIZE = { hero: 118, pirate: 100, gull: 62, barrel: 52, ball: 40, spinach: 44, coin: 34, buoy: 46 };
const OPEN_A = -0.45; // açık panjurun duvara katlanmış hâli (ölçek)
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const wy = (r) => -r * FH; // satır merkezinin dünya y'si

export class GameScene extends Phaser.Scene {
  constructor(hooks) {
    super('game');
    this.hooks = hooks; // { input, audio, save, images, t, ui(state), ready(scene) }
    this.state = 'menu';
    this.score = 0;
    this.stage = 1;
    this.lives = C.lives;
    this.spec = null;
    this.climbed = 0;
  }

  // ---------- kurulum ----------
  create() {
    const { images } = this.hooks;
    for (const k of Object.keys(SHEETS))
      if (images[k] && !this.textures.exists(k))
        this.textures.addSpriteSheet(k, images[k], { frameWidth: SHEETS[k].cell, frameHeight: SHEETS[k].cell });
    this.tex('bg', () => background(1800, 720));
    this.tex('cloud', cloudCanvas);
    this.tex('egg', eggCanvas);
    this.tex('pot', potCanvas);
    this.tex('glowG', () => glowCanvas('rgba(140,255,110,0.85)', 128));
    this.tex('glowY', () => glowCanvas('rgba(255,225,110,0.8)'));
    for (let i = 0; i < 4; i++) this.tex('flag' + i, () => flagCanvas(i));
    this.bg = this.add.image(0, 360, 'bg').setScrollFactor(0).setDepth(-100);
    this.clouds = [];
    for (let i = 0; i < 9; i++) this.clouds.push(this.add.image(0, 0, 'cloud').setScrollFactor(1, 0.35).setDepth(-90));
    this.ground = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 0).setDepth(-20);
    this.roof = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1).setDepth(-11);
    this.flag = this.add.image(0, 0, 'flag0').setOrigin(0, 1).setDepth(-12);
    this.rowPool = [];
    this.slots = [];
    this.heroGlow = this.add.image(0, 0, 'glowG').setDepth(9).setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
    this.hero = this.sprite('hero', SIZE.hero).setDepth(10);
    this.marks = this.add.graphics().setScrollFactor(0).setDepth(40); // düşen eşya uyarı okları
    this.drops = [];
    this.pirates = [];
    this.gulls = [];
    this.items = [];
    this.fx = [];
    this.layout();
    this.scale.on('resize', () => this.layout());
    this.hooks.ready(this);
  }

  tex(name, make) {
    if (!this.textures.exists(name)) this.textures.addCanvas(name, make());
  }

  /** Bölüm temasının dokuları (bir kez üretilir) */
  themeTextures(n, th) {
    this.tex('row' + n, () => facadeRow(th));
    this.tex('wl' + n, () => windowBack(th, true));
    this.tex('wd' + n, () => windowBack(th, false));
    this.tex('wf' + n, () => windowFrame(th));
    this.tex('sh' + n, () => shutterHalf(th));
    this.tex('bd' + n, () => boarded(th));
    this.tex('gf' + n, () => groundFloor(th, 1800));
    this.tex('roof' + n, () => roofTop(th));
  }

  layout() {
    this.cx = this.scale.width / 2;
    this.left = this.cx - BW / 2;
    this.bg.setPosition(this.cx, 360);
    this.ground.setPosition(this.cx, FH / 2);
    if (this.spec) this.placeRoof();
  }

  winX(c) {
    return this.left + C.side + c * CW + CW / 2;
  }
  winY(r) {
    return wy(r) - 8; // pencere içinin merkezi
  }
  sillY(r) {
    return this.winY(r) + WIN.h / 2;
  }

  /** Sprite (kare 256'lık hücreden), boy = ekrandaki boy. round: ortadan, değilse ayaktan */
  sprite(kind, size, round = false) {
    const sheet = kind === 'hero' ? 'hero' : 'items';
    const img = this.add.image(0, 0, this.textures.exists(sheet) ? sheet : '__DEFAULT');
    img.setOrigin(0.5, round ? 0.5 : SHEETS[sheet].base / SHEETS[sheet].cell);
    img.setScale(size / UNIT);
    return img;
  }

  // ---------- oyun akışı ----------
  start() {
    this.score = 0;
    this.lives = C.lives;
    this.stage = 1;
    this.nextLife = C.extraLifeEvery;
    this.used = false; // reklamla devam hakkı kullanıldı mı
    this.beginStage();
  }
  next() {
    this.stage++;
    this.beginStage();
  }
  continueGame() {
    this.used = true;
    this.lives = 1;
    this.respawn();
    this.mode('intro');
    this.timer = 1;
  }

  beginStage() {
    const s = (this.spec = stageSpec(this.stage));
    this.themeNo = s.themeNo;
    this.themeTextures(s.themeNo, s.theme);
    this.ground.setTexture('gf' + s.themeNo);
    this.roof.setTexture('roof' + s.themeNo);
    this.placeRoof();
    this.buildWindows();
    this.clearAll();
    this.placeItems();
    for (const cl of this.clouds) cl.setPosition(rand(0, this.scale.width + 200), rand(-s.floors * FH * 0.35 - 200, 300)).setScale(rand(0.8, 1.6));
    this.p = { col: C.startCol, row: 0, hand: -1, move: null, slip: 0 };
    this.dead = false;
    this.clearRise = 0;
    this.climbed = 0;
    this.livesAtStart = this.lives;
    this.elapsed = 0;
    this.power = 0;
    this.safe = 0;
    this.pose = null;
    this.timers = { close: 1.2, drop: s.dropEvery, pirate: 3, gull: 6 };
    this.cameras.main.scrollY = this.camTarget();
    this.mode('intro');
    this.timer = C.intro + (this.stage === 1 ? 3.6 : this.stage <= 3 ? 1.8 : 0); // ipucu okunsun
  }

  placeRoof() {
    const top = wy(this.spec.floors - 1) - FH / 2;
    this.roof.setPosition(this.cx, top);
    this.roofY = top - 38; // çatı zemini
    this.flag.setPosition(this.left + 60, this.roofY + 4);
  }

  /** Pencereler: hep kapalı olanlar (çözülebilir dağılım), ışıklı odalar */
  buildWindows() {
    const s = this.spec;
    this.win = [];
    for (let r = 0; r < s.floors; r++) {
      const row = [];
      let shut = 0;
      for (let c = 0; c < C.cols; c++) {
        const stat = r >= 2 && shut < 2 && Math.random() < s.staticShut;
        if (stat) shut++;
        row.push({ stat, s: 'open', t: 0, dur: 0, lit: Math.random() < 0.45, pirate: null });
      }
      this.win.push(row);
    }
    // her açık pencere grubundan yukarı çıkılabilsin
    for (let r = 0; r < s.floors - 1; r++) {
      let c = 0;
      while (c < C.cols) {
        if (this.win[r][c].stat) {
          c++;
          continue;
        }
        const seg = [];
        while (c < C.cols && !this.win[r][c].stat) seg.push(c++);
        if (seg.every((k) => this.win[r + 1][k].stat)) this.win[r + 1][seg[Math.floor(seg.length / 2)]].stat = false;
      }
    }
  }

  placeItems() {
    const s = this.spec;
    const freeCol = (r) => {
      const cs = [];
      for (let c = 0; c < C.cols; c++) if (!this.win[r][c].stat) cs.push(c);
      return cs[Math.floor(Math.random() * cs.length)];
    };
    for (let r = 3; r < s.floors; r++) {
      if (r % C.spinachEvery === 8) this.addItem('spinach', r, freeCol(r));
      else if (Math.random() < 0.16) this.addItem('coin', r, freeCol(r));
    }
    if (s.buoy) {
      const r = Math.floor(s.floors / 2) + 1;
      this.items = this.items.filter((o) => o.r !== r || (o.img.destroy(), o.glow?.destroy(), false));
      this.addItem('buoy', r, freeCol(r));
    }
  }
  addItem(kind, r, c) {
    const round = kind !== 'spinach';
    const img = this.sprite(kind, SIZE[kind], round).setFrame(F[kind]).setDepth(6);
    const o = { kind, r, c, img, base: img.scale };
    if (kind === 'spinach') o.glow = this.add.image(0, 0, 'glowG').setBlendMode(Phaser.BlendModes.ADD).setScale(0.7).setDepth(5);
    this.items.push(o);
  }

  mode(s) {
    this.state = s;
    this.hooks.ui(s);
  }

  clearAll() {
    for (const o of this.items) {
      o.img.destroy();
      o.glow?.destroy();
    }
    this.items = [];
    this.clearHazards();
  }
  clearHazards() {
    for (const d of this.drops) d.img.destroy();
    for (const p of this.pirates) p.img.destroy();
    for (const g of this.gulls) g.img.destroy();
    this.drops = [];
    this.pirates = [];
    this.gulls = [];
    if (this.win) for (const row of this.win) for (const w of row) w.pirate = null;
  }

  /** Can kaybından sonra: aynı katta, tuttuğu pencere açık, kısa dokunulmazlık */
  respawn() {
    const p = this.p;
    p.move = null;
    p.row = Math.min(Math.floor(p.row), this.spec.floors - 1);
    p.hand = -1;
    for (const r of [p.row, p.row + 1])
      if (this.win[r]) {
        const w = this.win[r][p.col];
        if (!w.stat) Object.assign(w, { s: 'open', t: 0 });
      }
    this.clearHazards();
    this.pose = null;
    this.dead = false;
    this.safe = C.safeTime;
    this.timers.drop = Math.max(this.timers.drop, 2);
    this.timers.close = Math.max(this.timers.close, 1.5);
  }

  // ---------- puan ----------
  addScore(n, x, y, color) {
    if (!n) return;
    this.score += n;
    if (this.score >= this.nextLife) {
      this.nextLife += C.extraLifeEvery;
      this.lives++;
      this.hooks.audio.play('life');
      this.popup(this.hooks.t('extraLife'), this.cx, this.heroY() - 160, '#9cff8a');
    }
    if (x !== undefined) this.popup('+' + n, x, y, color);
  }
  popup(text, x, y, color = '#ffe27a') {
    const tx = this.add
      .text(x, y, text, { fontFamily: 'Lilita, Arial', fontSize: '30px', color, stroke: '#102040', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(30);
    this.tweens.add({ targets: tx, y: y - 50, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => tx.destroy() });
  }

  // ---------- pencere yardımcıları ----------
  grip(row = this.p.row) {
    return Math.ceil(row - 1e-6);
  }
  /** Popeye şu an hangi sütunda sayılır (yana kayarken yarıyı geçince yeni sütun) */
  pcol() {
    const m = this.p.move;
    return m && m.kind === 'side' && m.t / m.d > 0.5 ? m.to : this.p.col;
  }
  /** Pencere tutulabilir / içinden geçilebilir mi */
  passable(c, r) {
    if (r >= this.spec.floors) return true;
    if (r < 0 || c < 0 || c >= C.cols) return false;
    const w = this.win[r][c];
    if (w.stat || w.pirate || w.s === 'closed' || w.s === 'closing') return false;
    if (w.s === 'opening' && w.t < w.dur * 0.5) return false;
    return true;
  }

  // ---------- döngü ----------
  update(_, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    if (!this.spec) return;
    const live = this.state === 'intro' || this.state === 'play' || this.state === 'dying' || this.state === 'clearing';
    if (live) this.tick(dt);
    this.draw(dt);
  }

  tick(dt) {
    const st = this.state;
    if (st === 'intro') {
      this.timer -= dt;
      // ilk tırmanma dokunuşu girişi kısaltır
      if (this.timer > 0.4 && this.hooks.input.queue.length) this.timer = 0.4;
      if (this.timer <= 0) this.mode('play');
      this.camera(dt);
      return;
    }
    if (st === 'dying' || st === 'clearing') {
      this.timer -= dt;
      this.fallT = (this.fallT || 0) + dt;
      if (st === 'clearing' && this.clearRise < 1) this.clearRise = Math.min(1, this.clearRise + dt * 2.2);
      this.dropTick(dt, false);
      this.gullTick(dt);
      this.camera(dt);
      if (this.timer <= 0) {
        if (st === 'dying') this.afterDeath();
        else {
          this.hooks.save.setHiScore(this.score);
          this.mode('clear');
        }
      }
      return;
    }
    // oyun
    this.elapsed += dt;
    if (this.power > 0) this.power = Math.max(0, this.power - dt);
    if (this.safe > 0) this.safe = Math.max(0, this.safe - dt);
    if (this.p.slip > 0) this.p.slip -= dt;
    this.moveTick(dt);
    if (this.state !== 'play') return;
    this.windowTick(dt);
    if (this.state !== 'play') return;
    this.dropTick(dt, true);
    if (this.state !== 'play') return;
    this.pirateTick(dt);
    this.gullTick(dt);
    this.camera(dt);
  }

  camTarget() {
    return Math.min(-494, this.heroY() - 560);
  }
  camera(dt) {
    const cam = this.cameras.main;
    cam.scrollY = lerp(cam.scrollY, this.camTarget(), Math.min(1, dt * 6));
  }

  /** Popeye'nin ayak (taban) noktası */
  heroY(row = this.p ? this.p.row : 0) {
    return wy(row) + 52;
  }
  heroX() {
    const p = this.p,
      m = p.move;
    if (m && m.kind === 'side') return lerp(this.winX(p.col), this.winX(m.to), this.ease(m.t / m.d));
    return this.winX(p.col);
  }
  ease(k) {
    return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  }
  curRow() {
    const p = this.p,
      m = p.move;
    return m && m.kind === 'up' ? lerp(p.row, m.to, this.ease(m.t / m.d)) : p.row;
  }

  // ---------- Popeye hareketi ----------
  moveTick(dt) {
    const p = this.p;
    if (p.move) {
      p.move.t += dt;
      if (p.move.t < p.move.d) return;
      const m = p.move;
      p.move = null;
      if (m.kind === 'up') {
        p.row = m.to;
        const fl = Math.floor(p.row + 1e-6);
        if (fl > this.climbed) {
          this.addScore(C.scores.floor * (fl - this.climbed));
          this.climbed = fl;
        }
        if (p.row >= this.spec.floors) return this.stageClear();
      } else p.col = m.to;
      this.pickup();
    }
    const inp = this.hooks.input;
    let act = inp.take();
    if (!act) {
      if (inp.held.has('U')) act = 'U';
      else if (inp.held.has('ml')) act = 'ml';
      else if (inp.held.has('mr')) act = 'mr';
    }
    if (!act) return;
    if (act === 'ml' || act === 'mr') return this.side(act === 'ml' ? -1 : 1);
    const hand = act === 'L' ? 0 : act === 'R' ? 1 : p.hand === 0 ? 1 : 0;
    if (act !== 'U' && hand === p.hand) {
      // aynı el iki kez: tutunamaz
      p.slip = 0.25;
      this.hooks.audio.play('pump', 0.35, 0.6);
      return;
    }
    this.climb(hand);
  }

  climb(hand) {
    const p = this.p,
      to = p.row + 0.5,
      g = this.grip(to);
    if (g !== this.grip()) {
      const w = this.win[g] && this.win[g][p.col];
      if (w && w.pirate && this.power > 0) this.knockPirate(w.pirate);
      if (!this.passable(p.col, g)) {
        p.slip = 0.3;
        this.hooks.audio.play('pump', 0.4, 0.5);
        return;
      }
    }
    p.hand = hand;
    p.move = { kind: 'up', to, t: 0, d: this.power > 0 ? C.halfStep * 0.6 : C.halfStep };
    this.hooks.audio.play('pump', 0.22, 1.2 + hand * 0.15);
  }

  side(dir) {
    const p = this.p,
      to = p.col + dir;
    if (to < 0 || to >= C.cols) return;
    const g = this.grip();
    const w = this.win[g] && this.win[g][to];
    if (w && w.pirate && this.power > 0) this.knockPirate(w.pirate);
    if (!this.passable(to, g)) {
      p.slip = 0.3;
      this.hooks.audio.play('pump', 0.4, 0.5);
      return;
    }
    p.move = { kind: 'side', to, t: 0, d: C.shimmy };
  }

  /** Tuttuğu penceredeki eşyayı al */
  pickup() {
    const g = this.grip(),
      c = this.p.col;
    for (const o of this.items) {
      if (o.r !== g || o.c !== c || o.taken) continue;
      o.taken = true;
      const x = this.winX(c),
        y = this.sillY(g) - 30;
      if (o.kind === 'spinach') {
        this.power = C.power;
        this.addScore(C.scores.spinach, x, y, '#9cff8a');
        this.hooks.audio.play('pickup');
        this.sparkle(x, y, 0x9cff8a, 14);
      } else if (o.kind === 'coin') {
        this.addScore(C.scores.coin, x, y);
        this.hooks.audio.play('treat');
        this.sparkle(x, y, 0xffd34d, 10);
      } else {
        this.lives++;
        this.hooks.audio.play('life');
        this.popup(this.hooks.t('extraLife'), x, y, '#9cff8a');
      }
      this.tweens.add({ targets: o.img, scale: 0.01, alpha: 0, duration: 220, onComplete: () => o.img.destroy() });
      o.glow?.destroy();
    }
    this.items = this.items.filter((o) => !o.taken);
  }

  // ---------- panjurlar ----------
  windowTick(dt) {
    const s = this.spec,
      g = this.grip(),
      lo = Math.max(0, g - 3),
      hi = Math.min(s.floors - 1, g + 8);
    for (let r = lo; r <= hi; r++)
      for (let c = 0; c < C.cols; c++) {
        const w = this.win[r][c];
        if (w.s === 'open') continue;
        w.t += dt;
        if (w.t < w.dur) continue;
        if (w.s === 'closing') {
          Object.assign(w, { s: 'closed', t: 0, dur: rand(...s.shutFor) });
          this.hooks.audio.play('squash', 0.45, 1.3);
          if (r === this.grip() && c === this.pcol() && this.state === 'play') {
            if (this.power > 0) Object.assign(w, { s: 'opening', t: 0, dur: 0.3 });
            else if (this.safe <= 0) return this.lose('slam');
          }
        } else if (w.s === 'closed') Object.assign(w, { s: 'opening', t: 0, dur: 0.45 });
        else Object.assign(w, { s: 'open', t: 0 });
      }
    // yeni kapanan panjur
    this.timers.close -= dt;
    if (this.timers.close > 0) return;
    this.timers.close = s.closeEvery * rand(0.7, 1.3);
    const pc = this.pcol();
    let pick = null;
    if (Math.random() < 0.4 && g < s.floors && this.safe <= 0 && this.power <= 0) pick = [g, pc];
    else if (Math.random() < 0.5 && g + 1 < s.floors) pick = [g + 1, pc];
    else pick = [Math.min(s.floors - 1, g + Math.floor(rand(0, 5))), Math.floor(rand(0, C.cols))];
    const [r, c] = pick;
    const w = this.win[r] && this.win[r][c];
    if (!w || w.stat || w.pirate || w.s !== 'open') return;
    let free = 0;
    for (let k = 0; k < C.cols; k++) if (k !== c && this.passable(k, r)) free++;
    if (free < 2) return;
    Object.assign(w, { s: 'closing', t: 0, dur: s.closeTime });
  }
  /** Panjur açısı: OPEN_A (duvara katlı) .. 1 (kapalı) */
  shutterA(w, now) {
    if (w.s === 'open') return OPEN_A;
    if (w.s === 'closed') return 1;
    const k = w.t / w.dur;
    if (w.s === 'opening') return lerp(1, OPEN_A, k);
    // kapanırken: önce sallanır (uyarı), sonra kapanır
    if (k < 0.45) return OPEN_A + 0.1 + Math.sin(now * 40) * 0.1;
    return lerp(OPEN_A + 0.1, 1, Math.pow((k - 0.45) / 0.55, 2));
  }

  // ---------- düşen eşyalar ----------
  spawnDrop(kind, x, y, vy, warn = 0) {
    const img =
      kind === 'egg' || kind === 'pot'
        ? this.add.image(x, y, kind).setScale(kind === 'egg' ? 0.8 : 0.85)
        : this.sprite(kind, SIZE[kind], true).setFrame(F[kind]);
    img.setDepth(12).setVisible(!warn);
    this.drops.push({ kind, x, y, vy, warn, img, spin: rand(-5, 5) });
  }
  dropTick(dt, hits) {
    const s = this.spec,
      cam = this.cameras.main;
    if (hits) {
      this.timers.drop -= dt;
      if (this.timers.drop <= 0) {
        this.timers.drop = s.dropEvery * rand(0.7, 1.3);
        const c = Math.random() < 0.55 ? this.pcol() : Math.floor(rand(0, C.cols));
        const kinds = ['barrel', 'ball', 'pot'];
        this.spawnDrop(kinds[Math.floor(rand(0, 3))], this.winX(c), cam.scrollY - 50, s.dropSpeed, 0.85);
      }
    }
    const hx = this.heroX(),
      hy = this.heroY(this.curRow());
    for (const d of this.drops) {
      if (d.warn > 0) {
        d.warn -= dt;
        if (d.warn <= 0) {
          d.img.setVisible(true);
          d.y = cam.scrollY - 50;
          this.hooks.audio.play('wobble', 0.35, 1.4);
        }
        continue;
      }
      d.y += d.vy * dt;
      d.img.setPosition(d.x, d.y);
      d.img.rotation += d.spin * dt;
      if (d.y > cam.scrollY + 800) d.gone = true;
      if (!hits || d.gone || this.state !== 'play') continue;
      if (Math.abs(d.x - hx) < 44 && d.y > hy - 112 && d.y < hy - 6) {
        if (this.power > 0) {
          d.gone = true;
          this.addScore(C.scores.smash, d.x, d.y, '#9cff8a');
          this.hooks.audio.play('crash', 0.7);
          this.debris(d.x, d.y, d.kind === 'pot' ? 0xc2643a : d.kind === 'egg' ? 0xfff6e0 : 0x7a4a24, 10);
        } else if (this.safe <= 0) {
          d.gone = true;
          this.debris(d.x, d.y, 0xfff6e0, 6);
          return this.lose('hit');
        }
      }
    }
    this.drops = this.drops.filter((d) => !d.gone || (d.img.destroy(), false));
  }

  // ---------- korsanlar ----------
  pirateTick(dt) {
    const s = this.spec;
    if (s.pirates) {
      this.timers.pirate -= dt;
      if (this.timers.pirate <= 0) {
        this.timers.pirate = s.pirateEvery * rand(0.75, 1.25);
        const g = this.grip(),
          pc = this.pcol();
        for (let tries = 0; tries < 6; tries++) {
          const r = g + 2 + Math.floor(rand(0, 3)),
            c = Math.max(0, Math.min(C.cols - 1, pc + Math.floor(rand(-1, 2))));
          if (r >= s.floors) break;
          const w = this.win[r][c];
          if (w.stat || w.pirate || w.s !== 'open') continue;
          const img = this.sprite('pirate', SIZE.pirate).setFrame(F.pirate.front[0]).setDepth(1);
          const p = { r, c, img, st: 'up', t: 0 };
          w.pirate = p;
          this.pirates.push(p);
          this.hooks.audio.play('wobble', 0.5, 0.8);
          break;
        }
      }
    }
    for (const p of this.pirates) {
      p.t += dt;
      if (p.st === 'up' && p.t > 0.25) Object.assign(p, { st: 'wind', t: 0 });
      else if (p.st === 'wind' && p.t > 0.9) {
        Object.assign(p, { st: 'stay', t: 0 });
        this.spawnDrop(Math.random() < 0.6 ? 'barrel' : 'ball', this.winX(p.c), this.sillY(p.r) + 10, s.dropSpeed * 0.85);
      } else if (p.st === 'stay' && p.t > 0.7) Object.assign(p, { st: 'down', t: 0 });
      else if (p.st === 'down' && p.t > 0.25) p.gone = true;
      if (this.power > 0 && !p.gone && p.c === this.pcol() && (p.r === this.grip() || p.r === this.grip() + 1)) this.knockPirate(p);
    }
    this.pirates = this.pirates.filter((p) => {
      if (!p.gone) return true;
      if (this.win[p.r]) this.win[p.r][p.c].pirate = null;
      p.img.destroy();
      return false;
    });
  }
  knockPirate(p) {
    if (p.gone) return;
    p.gone = true;
    const x = this.winX(p.c),
      y = this.winY(p.r);
    this.addScore(C.scores.pirate, x, y, '#9cff8a');
    this.hooks.audio.play('crash', 0.8);
    this.sparkle(x, y, 0xffe27a, 12);
  }

  // ---------- martılar ----------
  gullTick(dt) {
    const s = this.spec;
    if (s.gulls && this.state === 'play') {
      this.timers.gull -= dt;
      if (this.timers.gull <= 0) {
        this.timers.gull = s.gullEvery * rand(0.75, 1.25);
        const dir = Math.random() < 0.5 ? 1 : -1;
        const x = dir > 0 ? -60 : this.scale.width + 60;
        const y = wy(this.grip() + 3.2) - 30;
        const img = this.sprite('gull', SIZE.gull).setFrame(F.gull.fly).setDepth(14).setFlipX(dir < 0);
        this.gulls.push({ x, y, dir, img, dropped: false, at: this.winX(Math.random() < 0.7 ? this.pcol() : Math.floor(rand(0, C.cols))) });
        this.hooks.audio.play('warp', 0.5);
      }
    }
    for (const g of this.gulls) {
      g.x += g.dir * (210 + this.stage * 6) * dt;
      if (!g.dropped && Math.abs(g.x - g.at) < 12 && this.state === 'play') {
        g.dropped = true;
        this.spawnDrop('egg', g.at, g.y + 10, 300);
      }
      if (g.x < -100 || g.x > this.scale.width + 100) g.gone = true;
    }
    this.gulls = this.gulls.filter((g) => !g.gone || (g.img.destroy(), false));
  }

  // ---------- can / bölüm ----------
  lose(why) {
    this.state = 'dying';
    this.timer = C.deathPause;
    this.fallT = 0;
    this.fallFrom = { x: this.heroX(), y: this.heroY(this.curRow()) };
    this.pose = { f: why === 'slam' ? F.hero.dizzy : F.hero.fall };
    this.dead = true;
    this.why = why;
    this.hooks.audio.play('die');
    this.cameras.main.shake(220, 0.01);
  }

  afterDeath() {
    this.lives--;
    if (this.lives <= 0) {
      this.hooks.save.setHiScore(this.score);
      this.mode('over');
      return;
    }
    this.respawn();
    this.state = 'intro';
    this.timer = 1;
  }

  stageClear() {
    const s = this.spec;
    const quick = Math.max(0, Math.round(s.floors * 1.7 - this.elapsed));
    this.clearBonus = C.scores.clearStep * this.stage + quick * C.scores.timeBonus;
    this.addScore(this.clearBonus, this.cx, this.roofY - 170);
    this.pose = { f: F.hero.win };
    this.clearRise = 0;
    for (const p of this.pirates) p.gone = true;
    for (const d of this.drops) d.gone = true;
    this.state = 'clearing';
    this.timer = 2.1;
    this.hooks.audio.play('clear');
  }

  // ---------- çizim ----------
  draw(dt) {
    const now = this.time.now / 1000,
      cam = this.cameras.main,
      n = this.themeNo,
      s = this.spec,
      sy = cam.scrollY;
    // görünen katlar
    const rLo = Math.max(0, Math.ceil((-sy - 720 - FH / 2) / FH)),
      rHi = Math.min(s.floors - 1, Math.floor((FH / 2 - sy) / FH));
    const count = Math.max(0, rHi - rLo + 1);
    while (this.rowPool.length < count) this.rowPool.push(this.add.image(0, 0, 'row' + n).setOrigin(0.5, 0.5).setDepth(-10));
    while (this.slots.length < count * C.cols) {
      const slot = {
        back: this.add.image(0, 0, 'wd' + n).setDepth(0),
        frame: this.add.image(0, 0, 'wf' + n).setOrigin(0, 0).setDepth(2),
        sl: this.add.image(0, 0, 'sh' + n).setOrigin(0, 0).setDepth(3),
        sr: this.add.image(0, 0, 'sh' + n).setOrigin(1, 0).setFlipX(true).setDepth(3),
      };
      this.slots.push(slot);
    }
    this.rowPool.forEach((img, i) => {
      if (i >= count) return img.setVisible(false);
      img.setVisible(true).setTexture('row' + n).setPosition(this.cx, wy(rLo + i));
    });
    this.slots.forEach((sl, i) => {
      const r = rLo + Math.floor(i / C.cols),
        c = i % C.cols;
      const vis = i < count * C.cols;
      for (const k of ['back', 'frame', 'sl', 'sr']) sl[k].setVisible(vis);
      if (!vis) return;
      const w = this.win[r][c],
        x = this.winX(c),
        y = this.winY(r);
      sl.back.setTexture(w.stat ? 'bd' + n : w.lit ? 'wl' + n : 'wd' + n).setPosition(x, y);
      sl.frame.setTexture('wf' + n).setPosition(x - WIN.w / 2 - 7, y - WIN.h / 2 - 6);
      if (w.stat) {
        sl.sl.setVisible(false);
        sl.sr.setVisible(false);
        return;
      }
      const a = this.shutterA(w, now);
      const sa = Math.abs(a) < 0.03 ? 0.03 : a;
      sl.sl.setTexture('sh' + n).setPosition(x - WIN.w / 2, y - WIN.h / 2).setScale(sa, 1);
      sl.sr.setTexture('sh' + n).setPosition(x + WIN.w / 2, y - WIN.h / 2).setScale(sa, 1);
    });
    // çatı ve bayrak
    this.flag.setTexture('flag' + (Math.floor(now * 6) % 4));
    // korsanlar (pencerenin içinden yükselir)
    for (const p of this.pirates) {
      const k = p.st === 'up' ? p.t / 0.25 : p.st === 'down' ? 1 - p.t / 0.25 : 1;
      const cropH = 24 + 132 * Math.max(0, Math.min(1, k));
      const sc = SIZE.pirate / UNIT;
      const fr = p.st === 'wind' ? (Math.sin(now * 14) > 0 ? F.pirate.front[1] : F.pirate.front[2]) : F.pirate.front[0];
      p.img.setFrame(fr);
      if (p.img.setCrop) p.img.setCrop(0, 0, 256, cropH);
      p.img.setPosition(this.winX(p.c), this.sillY(p.r) + (244 - cropH) * sc).setFlipX(this.winX(p.c) > this.heroX());
      p.img.setTint(this.power > 0 ? 0x9fb8ff : 0xffffff);
    }
    // eşyalar (denizlikte)
    for (const o of this.items) {
      const x = this.winX(o.c),
        y = this.sillY(o.r) + 2;
      if (o.kind === 'spinach') o.img.setPosition(x, y + Math.sin(now * 4 + o.r) * 1.5);
      else o.img.setPosition(x, y - SIZE[o.kind] / 2);
      if (o.kind === 'coin') o.img.setScale(o.base * Math.abs(Math.cos(now * 3)) + 0.01, o.base);
      if (o.kind === 'buoy') o.img.setAngle(Math.sin(now * 3) * 12);
      if (o.glow) o.glow.setPosition(x, y - 20).setScale(0.6 + Math.sin(now * 6) * 0.12);
    }
    // martılar
    for (const g of this.gulls) g.img.setFrame(Math.sin(now * 18) > 0 ? F.gull.fly : F.gull.sit).setPosition(g.x, g.y);
    // Popeye
    this.drawHero(now);
    // uyarı okları (ekranın üstünde)
    const m = this.marks;
    m.clear();
    for (const d of this.drops) {
      if (d.warn <= 0 || Math.sin(now * 22) < -0.3) continue;
      const x = d.x,
        y = 26;
      m.fillStyle(0xff3b2f, 0.92);
      m.lineStyle(4, 0x2a0a06, 1);
      m.beginPath();
      m.moveTo(x, y + 26);
      m.lineTo(x - 20, y);
      m.lineTo(x + 20, y);
      m.closePath();
      m.fillPath();
      m.strokePath();
    }
    // efektler
    this.fx = this.fx.filter((f) => {
      f.t += dt;
      f.img.x += f.vx * dt;
      f.img.y += f.vy * dt;
      f.vy += 500 * dt;
      f.img.setAlpha(Math.max(0, 1 - f.t / f.life));
      if (f.t >= f.life) f.img.destroy();
      return f.t < f.life;
    });
  }

  drawHero(now) {
    const p = this.p,
      h = this.hero;
    if (!p) return h.setVisible(false);
    let x = this.heroX(),
      y = this.heroY(this.curRow()),
      frame,
      flip = p.hand === 1,
      ang = 0;
    if (this.dead) {
      const t = this.fallT;
      x = this.fallFrom.x;
      y = this.fallFrom.y + (t > 0.35 ? Math.pow(t - 0.35, 2) * 900 : 0);
      ang = t > 0.35 ? Math.sin(t * 9) * 25 : Math.sin(now * 30) * 6;
      frame = this.pose.f;
      flip = false;
    } else if (p.row >= this.spec.floors) {
      y = lerp(this.heroY(this.spec.floors), this.roofY, this.clearRise);
      frame = F.hero.win;
      flip = false;
    } else if (p.move && p.move.kind === 'side') {
      frame = F.hero.back[1];
      flip = p.move.to > p.col;
    } else if (p.move || Math.abs(p.row - Math.round(p.row)) > 0.1) frame = F.hero.back[2];
    else frame = F.hero.back[0];
    if (this.state === 'menu') frame = F.hero.back[0];
    if (p.slip > 0) x += Math.sin(now * 60) * 4;
    h.setVisible(true).setFrame(frame).setPosition(x, y).setFlipX(flip).setAngle(ang);
    const pw = this.power > 0 && this.state === 'play';
    h.setTint(pw && Math.sin(now * 12) > 0 ? 0xc8ffb0 : 0xffffff);
    h.setAlpha(this.safe > 0 && this.state === 'play' && Math.sin(now * 25) < 0 ? 0.45 : 1);
    this.heroGlow.setVisible(pw).setPosition(x, y - 58).setScale(1.3 + Math.sin(now * 10) * 0.12);
    this.heroGlow.setAlpha(pw && this.power < 1.5 ? (Math.sin(now * 25) > 0 ? 1 : 0.3) : 1);
  }

  sparkle(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const img = this.add.circle(x, y, 4 + Math.random() * 3, color).setDepth(20);
      this.fx.push({ img, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 120, t: 0, life: 0.6 });
    }
  }
  debris(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const img = this.add.rectangle(x, y, 6 + Math.random() * 6, 4 + Math.random() * 4, color).setDepth(20).setAngle(Math.random() * 180);
      this.fx.push({ img, vx: (Math.random() - 0.5) * 320, vy: -120 - Math.random() * 200, t: 0, life: 0.7 });
    }
  }
}
