// Girdi: dokunmatik düğmeler (sol el, sağ el, sola, sağa), kaydırma (main.js -> tap), klavye.
// Eylemler: 'L' sol el, 'R' sağ el, 'U' tırman (eli kendisi seçer), 'ml' sola, 'mr' sağa.
import { platform } from './platform.js';

const KEYS = {
  ArrowUp: 'U', KeyW: 'U', Space: 'U', Numpad8: 'U',
  KeyZ: 'L', KeyX: 'R',
  ArrowLeft: 'ml', KeyA: 'ml', Numpad4: 'ml',
  ArrowRight: 'mr', KeyD: 'mr', Numpad6: 'mr',
};

export async function fullscreen() {
  if (platform.isNativeApp()) return;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      screen.orientation?.unlock?.();
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      await screen.orientation?.lock?.('landscape');
    }
  } catch {}
}

export class Input {
  /** buttons: { L, R, ml, mr } DOM düğmeleri */
  constructor(buttons, back, unlock) {
    this.buttons = buttons;
    this.queue = [];
    this.held = new Set(); // basılı tutulan eylemler (klavye ve yön düğmeleri)
    for (const [act, el] of Object.entries(buttons)) {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        unlock();
        el.classList.add('pressed');
        this.tap(act);
        if (act === 'ml' || act === 'mr') this.held.add(act);
      });
      const up = () => {
        el.classList.remove('pressed');
        this.held.delete(act);
      };
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, up);
    }
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.code;
      if (k in KEYS) e.preventDefault();
      if (e.repeat) return;
      unlock();
      if (k === 'KeyO') fullscreen();
      if (k === 'Escape' || k === 'KeyP') back();
      if (k in KEYS) {
        const act = KEYS[k];
        this.tap(act);
        this.held.add(act);
        this.light(act, true);
      }
    });
    window.addEventListener('keyup', (e) => {
      if (!(e.code in KEYS)) return;
      const act = KEYS[e.code];
      this.held.delete(act);
      this.light(act, false);
    });
  }
  light(act, on) {
    const el = this.buttons[act === 'U' ? 'L' : act];
    if (el) el.classList.toggle('pressed', on);
  }
  /** Eylem sıraya girer (en çok 3) */
  tap(act) {
    if (this.queue.length < 3) this.queue.push(act);
  }
  /** Sıradaki eylem, yoksa null */
  take() {
    return this.queue.length ? this.queue.shift() : null;
  }
  reset() {
    this.queue.length = 0;
    this.held.clear();
    for (const el of Object.values(this.buttons)) el.classList.remove('pressed');
  }
}
