// Popeye Climb — tüm ayarlar tek yerde.
import { deviceLanguage } from './lang/index.js';
export const DEFAULT_SETTINGS = { lang: deviceLanguage(), musicOff: false, muted: false };

// AdMob kimlikleri (tek merkez). appId Android manifestine scripts/hazirla.js ile yazılır.
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~2322478093',
  interstitialId: 'ca-app-pub-7983529419004158/8371368353',
  rewardedId: 'ca-app-pub-7983529419004158/3119041676',
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/3741344851',
  isTestMode: false,
  interstitialCooldown: 100, // sn: iki geçiş reklamı arası en az
  afterRewardQuiet: 60, // sn: ödüllü reklamdan sonra geçiş reklamı yok
};

export const C = {
  surum: '0.03',
  cols: 5, // binada pencere sütunu
  colW: 124, // sütun genişliği (px)
  floorH: 112, // kat yüksekliği (px)
  side: 30, // binanın yan sütun kalınlığı
  lives: 3,
  startCol: 2,
  intro: 1.4,
  deathPause: 1.6,
  safeTime: 2.2, // can gidince dokunulmazlık (sn)
  halfStep: 0.2, // yarım kat tırmanma süresi (sn)
  shimmy: 0.2, // yan pencereye geçme süresi (sn)
  power: 7, // ıspanak gücü (sn)
  spinachEvery: 11, // her 11 katta bir ıspanak
  extraLifeEvery: 10000,
  scores: { floor: 10, coin: 250, smash: 100, pirate: 500, spinach: 100, clearStep: 300, timeBonus: 25 },
};

// Bina görünümleri (bölüme göre döner): duvar, harç, korniş, panjur, perde, ışık
export const THEMES = [
  { wall: '#b5523b', mortar: '#7a3426', ledge: '#e8dcc0', shutter: '#2f7d4f', curtain: '#d9a441', glow: '#ffcf6b', kind: 'brick' },
  { wall: '#d8c39a', mortar: '#a8916a', ledge: '#f4ecd8', shutter: '#2d5f9a', curtain: '#c0484a', glow: '#ffe08a', kind: 'stone' },
  { wall: '#3f7f8f', mortar: '#2a5662', ledge: '#efe6cf', shutter: '#b3462e', curtain: '#e9d27a', glow: '#ffd27a', kind: 'planks' },
  { wall: '#8a8f99', mortar: '#5e636c', ledge: '#dcd8cf', shutter: '#7a3b8c', curtain: '#5fae6a', glow: '#bfe8ff', kind: 'brick' },
];

export function stageSpec(stage) {
  const i = stage - 1;
  const hard = Math.min(1, i / 12); // 0..1 zorluk
  return {
    themeNo: i % THEMES.length,
    theme: THEMES[i % THEMES.length],
    floors: Math.min(60, 22 + i * 5), // çatıya kadar kat
    staticShut: 0.06 + hard * 0.12, // hep kapalı pencere oranı
    closeEvery: 2.4 - hard * 1.3, // yeni panjur kapanması (sn)
    closeTime: 1.0 - hard * 0.3, // panjurun kapanma süresi = kaçma payı (sn)
    shutFor: [2.4, 4.4], // kapalı kalma (sn)
    dropEvery: 4.2 - hard * 2.2, // çatıdan düşen eşya (sn)
    dropSpeed: 430 + hard * 260, // px/sn
    pirates: stage >= 2,
    pirateEvery: 7.5 - hard * 3.2,
    gulls: stage >= 3,
    gullEvery: 13 - hard * 4.5,
    buoy: stage % 3 === 0, // her 3. bölümde bir can simidi
  };
}
