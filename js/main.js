// Ekranlar, menüler, HUD, kaydırma kontrolü ve açılış (yükleme) ekranı.
import { platform } from './platform.js';
import { ads } from './ads.js';
import { Save } from './save.js';
import { Localization } from './i18n.js';
import { LANGUAGES } from './lang/index.js';
import { AudioManager } from './audio.js';
import { C } from './config.js';
import { loadSheets, drawCover, putFrame, F, flagCanvas } from './art.js';
import { GameScene } from './game.js';
import { Input, fullscreen } from './input.js';

platform.applyBodyClass();
const $ = (id) => document.getElementById(id);
const native = platform.isNativeApp();
const save = new Save(),
  loc = new Localization(save.settings.lang),
  audio = new AudioManager(save.settings),
  t = (k, v) => loc.t(k, v);
const input = new Input({ L: $('hL'), R: $('hR'), ml: $('mL'), mr: $('mR') }, back, () => audio.unlock());
const panel = $('panel'),
  shade = $('shade');
let scene = null,
  phaser = null,
  images = {},
  selecting = false,
  busy = false,
  prior = 'play';

// ---- ekran boyu: yükseklik 720 sabit, en ekran oranına göre (kenarlarda boşluk yok) ----
let W = 1280;
function resize() {
  const a = innerWidth / innerHeight;
  W = Math.round(Math.max(960, Math.min(1720, 720 * a)));
  const zoom = Math.min(innerWidth / W, innerHeight / 720);
  $('screen').style.setProperty('--w', W + 'px');
  $('screen').style.setProperty('--zoom', zoom);
  if (phaser) phaser.scale.resize(W, 720);
  paintCover();
}
window.addEventListener('resize', resize);

// ---- yükleme / kapak (siyah-beyazdan soldan sağa renklenir) ----
let coverPos = 0;
function paintCover() {
  if (!images.hero) return;
  const art = drawCover(W, 720, images);
  for (const id of ['cover', 'tint']) {
    const cv = $(id);
    cv.width = W;
    cv.height = 720;
    cv.getContext('2d').drawImage(art, 0, 0);
  }
  $('tint').style.clipPath = 'inset(0 ' + (100 - coverPos * 100) + '% 0 0)';
}

// ---- yazılar ----
function soundIcon() {
  const n = audio.soundState;
  $('sound').innerHTML =
    '<svg viewBox="0 0 50 50"><path d="M3 18H12L25 7V43L12 32H3Z" fill="currentColor"/><path d="' +
    (n === 2 ? 'M31 17L46 33 M31 33L46 17' : n ? 'M32 18Q39 25 32 32' : 'M31 17Q40 25 31 33 M39 10Q54 25 39 40') +
    '" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
}
function words() {
  for (const el of document.querySelectorAll('[data-word]')) el.textContent = t(el.dataset.word);
  $('best').textContent = '★  ' + t('best') + '  ' + save.hiScore;
  $('language').textContent = loc.info().flag + '  ' + loc.info().name;
  soundIcon();
}
/** Küçük resim tuvali (HUD canları, ıspanak) */
function icon(img, frame, size, h = 0.95) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  putFrame(cv.getContext('2d'), img, frame, size / 2, size * 0.98, size * h);
  return cv;
}
let last = {};
function hud() {
  if (!scene || !scene.spec) return;
  if (last.score !== scene.score) $('score').textContent = last.score = scene.score;
  const shown = Math.max(0, scene.lives - (scene.state === 'menu' ? 0 : 1));
  if (last.lives !== shown) $('livesN').textContent = '×' + (last.lives = shown);
  if (last.stage !== scene.stage) $('stage').textContent = last.stage = scene.stage;
  const cnt = scene.climbed + '/' + scene.spec.floors;
  if (last.cnt !== cnt) {
    last.cnt = cnt;
    $('count').textContent = cnt;
    $('fill').style.width = Math.min(100, (scene.climbed / scene.spec.floors) * 100) + '%';
  }
}

// ---- panel ----
function button(label, fn, primary = false) {
  const el = document.createElement('button');
  el.textContent = label;
  if (primary) el.className = 'primary';
  el.onclick = () => {
    if (!busy) fn();
  };
  panel.append(el);
  return el;
}
function line(text, cls) {
  const p = document.createElement('p');
  p.textContent = text;
  if (cls) p.className = cls;
  panel.append(p);
  return p;
}
function title(text, light = false) {
  const h = document.createElement('h1');
  h.textContent = text;
  panel.replaceChildren(h);
  shade.hidden = false;
  shade.classList.toggle('light', light);
}
function languages() {
  selecting = true;
  title(t('language'));
  button('×', back).className = 'close';
  const group = document.createElement('div');
  group.className = 'langs';
  panel.append(group);
  for (const l of LANGUAGES) {
    const el = button(l.flag + ' ' + l.name, async () => {
      busy = true;
      if (await loc.setLanguage(l.code)) {
        save.settings.lang = l.code;
        save.flush();
        words();
      }
      busy = false;
      back();
    });
    if (l.code === loc.lang) el.className = 'cur';
    group.append(el);
  }
}

// Bölümde ilk kez çıkan tehlikenin ipucu
function tipFor(stage) {
  if (stage === 1) return ['howto', 'tipShutters', 'tipSpinach'];
  if (stage === 2) return ['tipPirates'];
  if (stage === 3) return ['tipGulls'];
  return [];
}
/** Bayrak simgesi (hedef satırı, HUD) */
function flagIcon(size) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  cv.getContext('2d').drawImage(flagCanvas(1), size * 0.12, size * 0.18, size * 0.82, size * 0.52);
  return cv;
}

function display(state) {
  const home = state === 'menu';
  $('match').hidden = home;
  $('home').hidden = !home;
  $('loading').hidden = !home;
  shade.hidden = true;
  if (state !== 'play') input.reset();
  last = {};
  if (home) {
    words();
    return;
  }
  hud();
  const menu = () => scene.mode('menu');
  switch (state) {
    case 'intro': {
      title(t('stage') + ' ' + scene.stage, true);
      const row = document.createElement('div');
      row.className = 'goalrow';
      row.append(flagIcon(70), t('goal', { n: scene.spec.floors }));
      panel.append(row);
      if (scene.climbed === 0 && scene.lives === scene.livesAtStart) for (const k of tipFor(scene.stage)) line(t(k), 'tip');
      break;
    }
    case 'pause':
      title(t('paused'));
      button(t('resume'), back, true);
      button(t('menu'), menu);
      break;
    case 'clear':
      title(t('clear'));
      line(t('bonus') + '  +' + scene.clearBonus);
      line(t('score') + '  ' + scene.score);
      button(
        t('next'),
        async () => {
          busy = true;
          await ads.maybeInterstitial();
          busy = false;
          scene.next();
          if (document.hidden) pause();
        },
        true,
      );
      break;
    case 'over': {
      audio.play('gameover');
      title(t('gameover'));
      line(t('score') + '  ' + scene.score + '   ★  ' + t('best') + '  ' + save.hiScore);
      if (!scene.used) {
        const msg = line(t('extraLife'));
        button(
          (native ? '▶  ' : '') + t('continue'),
          async () => {
            busy = true;
            // ödüllü reklam hazır değilse ödüllü geçiş reklamı denenir
            const ok =
              native && !ads.ready.rewarded && ads.ready.rewardedInterstitial
                ? await ads.showRewardedInterstitial()
                : await ads.showRewarded();
            busy = false;
            if (ok) {
              scene.continueGame();
              if (document.hidden) pause();
            } else msg.textContent = t('adFail');
          },
          true,
        );
      }
      button(t('play'), () => scene.start(), scene.used);
      button(t('menu'), menu);
      break;
    }
  }
}

function pause() {
  if (!scene) return;
  input.reset();
  if (scene.state === 'play' || scene.state === 'intro' || scene.state === 'dying' || scene.state === 'clearing') {
    prior = scene.state;
    scene.mode('pause');
  }
}
function back() {
  if (busy || !scene) return;
  if (selecting) {
    selecting = false;
    shade.hidden = true;
  } else if (scene.state === 'pause') {
    scene.state = prior;
    display(prior === 'intro' ? 'intro' : 'play');
  } else if (scene.state === 'over' || scene.state === 'clear') scene.mode('menu');
  else if (scene.state === 'menu') {
    // Android: menüde geri tuşu iki kez basılınca çıkar
    const now = Date.now();
    const exit = now - (back.at || 0) < 2000;
    back.at = now;
    return exit ? 'exit' : '';
  } else pause();
}
function background(hidden) {
  if (hidden) {
    pause();
    save.flush();
  }
  audio.setBackground(hidden || ads.busy);
}
window.addEventListener('blur', pause);
window.climbBack = () => back() || '';
window.addEventListener('pagehide', () => background(true));
window.addEventListener('pageshow', () => background(document.hidden));
document.addEventListener('visibilitychange', () => background(document.hidden));
$('pause').onclick = pause;
$('full').onclick = fullscreen;
$('play').onclick = () => scene && scene.start();
$('language').onclick = languages;
$('sound').onclick = () => {
  audio.cycleSound();
  save.flush();
  soundIcon();
};
document.addEventListener('click', (e) => {
  if (e.target.closest('button') && !e.target.closest('.dir')) audio.play('click', 0.6);
});
document.addEventListener('contextmenu', (e) => e.preventDefault());
// Tarayıcıda ilk dokunuşta tam ekran + yatay
if (!native)
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!document.fullscreenElement && !e.target.closest('#full') && matchMedia('(pointer:coarse)').matches) fullscreen();
    },
    { once: true },
  );

// ---- kaydırma: ekranın her yerinde (düğmeler hariç) ----
// Yukarı kaydırma = bir tırmanma adımı (parmak kalkmadan art arda), sola / sağa = yan pencereye geç.
const swipe = { id: null, x: 0, y: 0 };
const toGame = (e) => {
  const b = $('board').getBoundingClientRect();
  return { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * 720 };
};
$('screen').addEventListener('pointerdown', (e) => {
  if (!scene || (scene.state !== 'play' && scene.state !== 'intro') || e.target.closest('button')) return;
  Object.assign(swipe, { id: e.pointerId, ...toGame(e) });
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerId !== swipe.id) return;
  const p = toGame(e),
    dx = p.x - swipe.x,
    dy = p.y - swipe.y;
  if (Math.hypot(dx, dy) < 34) return;
  if (Math.abs(dx) > Math.abs(dy)) input.tap(dx > 0 ? 'mr' : 'ml');
  else if (dy < 0) input.tap('U');
  Object.assign(swipe, p);
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerId === swipe.id) swipe.id = null;
});
window.addEventListener('pointercancel', () => (swipe.id = null));

// ---- açılış ----
async function boot() {
  resize();
  $('version').textContent = 'v' + C.surum;
  let sounds = 0;
  const pics = loadSheets().then((x) => Object.assign(images, x));
  const snd = audio.preload((v) => (sounds = v));
  await Promise.all([pics, document.fonts.load('100px Lilita').catch(() => {})]);
  paintCover();
  $('can').getContext('2d').drawImage(flagIcon(64), 0, 0);
  $('head').getContext('2d').drawImage(icon(images.hero, F.hero.front[0], 92), 0, 0);
  await new Promise((resolve) => {
    let prev = performance.now();
    (function frame(now) {
      coverPos = Math.min(0.15 + sounds * 0.85, coverPos + (now - prev) / 900);
      prev = now;
      $('tint').style.clipPath = 'inset(0 ' + (100 - coverPos * 100) + '% 0 0)';
      if (coverPos < 1) requestAnimationFrame(frame);
      else resolve();
    })(prev);
  });
  await Promise.all([snd, loc.init()]);
  phaser = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'board',
    width: W,
    height: 720,
    transparent: false,
    backgroundColor: '#0b1a3d',
    scale: { mode: Phaser.Scale.NONE },
    scene: new GameScene({
      input,
      audio,
      save,
      images,
      t,
      ui: display,
      ready(s) {
        scene = s;
        window.__scene = s;
        $('tools').hidden = false;
        display('menu');
        ads.init(audio);
      },
    }),
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    banner: false,
  });
  (function loop() {
    hud();
    requestAnimationFrame(loop);
  })();
}
boot();
