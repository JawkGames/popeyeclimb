# Popeye Climb

JawkGames/popeyeclimb, ana dal main. Klasik bina tırmanma oyunu: Popeye liman binalarının dış cephesinde pencereden pencereye tırmanır; kapanan panjurlardan, çatıdan düşen eşyalardan, fıçı atan korsanlardan ve yumurta bırakan martılardan kaçar, çatıdaki bayrağa ulaşır. Mobil (Android, yatay) oyun; tarayıcı sürümü yalnız test içindir.

- Her değişiklikte `js/config.js` `C.surum` artırılır; `index.html` içindeki `?v=` değerleri de aynı sürüme getirilir. NOTLAR.md sürüm geçmişi güncellenir.
- Sözdizimi denetimi: `for f in js/*.js js/lang/*.js scripts/*.js; do node --check $f; done`.
- Yapı: `js/config.js` (ayarlar, bina temaları `THEMES`, bölüm kuralı `stageSpec`, `AD_CONFIG`), `js/game.js` (Phaser sahnesi: tırmanma, panjurlar, düşen eşyalar, korsan, martı, çizim; pencere ve kat görüntüleri havuzdan, yalnız görünen katlar), `js/art.js` (cephe, pencere, panjur, çakılı pencere, zemin kat, çatı, bayrak, kapak; sprite tablosu `F`), `js/main.js` (menü, HUD, kaydırma, yükleme ekranı, ekran boyu), `js/input.js` (sol el / sağ el / sola / sağa düğmeleri + klavye), `js/ads.js` (AdMob), `js/audio.js` (3 dokunuşlu ses düğmesi), `js/lang/*` (16 dil).
- Ekran: yükseklik 720 sabit, en ekran oranına göre 960..1720. Bina 5 sütun (124 px) x kat (112 px), ortada; kamera yalnız dikey kayar.
- Görseller: Popeye Cube'un ChatGPT sayfaları (`assets/src/hero.png`, `assets/src/items.png`), `python3 tools/sprites.py` ile `assets/sprites/` altına kesilir. Bina, panjur, çatı, kapak kodla çizilir. Simge: `python3 tools/ikon.py`.
- Android: `scripts/hazirla.js` (paket com.jawk.popeyeclimb), `.github/workflows/derle.yml` (elle ya da `mobil` dalı). AdMob kimlikleri yalnız `AD_CONFIG` içinde.
