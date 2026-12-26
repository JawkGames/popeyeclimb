# Popeye Climb — notlar

Tür: klasik bina tırmanma oyunu. Popeye (sırtı dönük) liman binasının cephesinde pencereden pencereye tırmanır; çatıya varınca bölüm biter.

## Kurallar (js/config.js)
- Bina 5 pencere sütunu. Kat sayısı: 22, her bölüm +5 (en çok 60). Başlangıç: zemin üstündeki ilk kat, orta sütun.
- Tırmanma: sol el / sağ el sırayla, her dokunuş yarım kat (0,2 sn). Aynı el iki kez = tutunamaz. Klavyede yukarı tuşu eli kendi seçer, basılı tutunca tırmanır.
- Tutulan pencere = Popeye'nin ellerinin olduğu pencere. Kapalı, kapanmakta olan, tahtayla çakılmış ya da içinde korsan olan pencereye geçilmez (yukarı da yana da).
- Panjurlar: önce sallanır (uyarı), sonra kapanır (1,0 sn, zorlaştıkça 0,7). Ellerin o penceredeyken kapanırsa can gider. Kapalı 2,4..4,4 sn kalır, sonra açılır. Her satırda en az 2 geçilebilir pencere kalır.
- Hep kapalı (tahtalı) pencereler: oran %6 → %18; her açık pencere grubundan yukarı yol kalacak şekilde dağıtılır.
- Çatıdan düşen eşyalar (fıçı, gülle, saksı): ekranın üstünde kırmızı ok yanıp söner, sonra düşer. Yarısı Popeye'nin sütununa.
- 2. bölümden korsan: 2-4 kat yukarıdaki pencereden yükselir, fıçı / gülle atar.
- 3. bölümden martı: yandan geçer, yumurta bırakır.
- Ispanak (her 11 katta bir, denizlikte): 7 sn güç — düşen eşyalar kırılır (+100), korsan devrilir (+500), panjur eline kapanamaz, tırmanma hızlanır.
- Altın çapa (denizlikte, %16): +250. Her 3. bölümde bina ortasında can simidi (+1 can). 10.000 puanda bir +1 can.
- Puan: her yeni kat +10. Bölüm sonu: bölüm x 300 + hız bonusu (kat x 1,7 sn'den kalan her saniye x 25).
- Can gidince aynı katta, tuttuğu pencere açık, 2,2 sn dokunulmaz başlar. Oyun bitince bir kez ödüllü reklamla devam (+1 can).

## Kontroller
- Sol altta sol el, sağ altta sağ el düğmesi (sırayla bas); üstlerinde sola / sağa okları (basılı tutulabilir). Tarayıcıda da görünür.
- Ekranın her yerinde: yukarı kaydırma = tırman, sola / sağa kaydırma = yan pencere.
- Klavye: yukarı / W / boşluk tırman, Z / X sol / sağ el, sol / sağ ok ya da A / D yana, P / Esc duraklat, O tam ekran.

## Reklam
Bölüm sonu geçiş reklamı (en az 100 sn arayla), oyun bitince devam için ödüllü reklam (hazır değilse ödüllü geçiş). Tarayıcıda reklam yok, devam ücretsiz.

## AdMob (ana yayıncı hesabı pub-7983529419004158)
| Birim | Kimlik |
|---|---|
| Uygulama (Android) | ca-app-pub-7983529419004158~2322478093 |
| Geçiş | ca-app-pub-7983529419004158/8371368353 |
| Ödüllü (1 Life) | ca-app-pub-7983529419004158/3119041676 |
| Ödüllü geçiş (1 Life) | ca-app-pub-7983529419004158/3741344851 |
AdMob'da uygulama "mağazada değil" olarak açıldı; Play'e çıkınca mağaza bağlanmalı ve app-ads.txt doğrulanmalı.

## Sürüm geçmişi
- v0.03 (2026-12-26): tarayıcıda (raw.githack) ana ekranda kalma düzeltildi: test sunucusu görselleri başka kökenden verdiği için tuval kirleniyor, sahne açılmıyordu; sprite sayfaları artık CORS ile (`crossOrigin`) yükleniyor.
- v0.02 (2026-12-26): gerçek AdMob kimlikleri.
- v0.01 (2026-12-26): ilk sürüm. Görseller Popeye Cube'dan (ChatGPT sayfaları), bina / panjur / çatı / kapak kodla. Sesler Popeye Snake ile aynı (CC0).
