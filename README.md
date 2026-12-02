<div align="center">

# Yol Notları

**Telefonda taşınan bir seyahat defteri: rota, mekanlar, biletler, alışveriş panosu ve polaroidler, hepsi tek yerde.**

[**Uygulamayı aç →**](https://bbddemirci.github.io/yol-notlari/)

*Kâğıt, bant, mühür ve el yazısı: scrapbook tadında, internetsiz de çalışan bir web uygulaması (PWA).*

</div>

![Yol Notları ekranları: Geziler, Rota, Mekanlar, Biletler, Pano, Polaroid](docs/ekranlar.png)

---

## Ne işe yarar?

Her gezi kendi defterine sahip. Ana sayfada gezilerin polaroid kartlar olarak durur. Birine dokununca o gezinin defteri açılır.

| Ekran | Neler var |
|---|---|
| **Geziler** | Gezi oluşturma; kapak (ilk polaroid), tarihler, şehirler, “24 gün kaldı / şu an / anı” etiketi |
| **Rota** | Gün gün duraklar, aralarındaki mesafe ve yürüme süresi, **en kısa sıra**, günün rotasını tek dokunuşla **Google Maps**'te açma |
| **Mekanlar** | Şehir ve kategoriye göre liste, **yakınımda** sıralaması (GPS, internetsiz), notlar, “gittim” mührü, çoklu seçimle silme / güne taşıma |
| **Cüzdan · Biletler** | Uçuş, otel, otobüs, müze biletleri bilet koçanı görünümünde; görsel / PDF ekleme, “kullanıldı” mührü |
| **Cüzdan · Harcamalar** | Fiş görünümünde harcamalar; DKK / EUR / TRY, kategori çubukları, güncel kurla TL karşılığı |
| **Pano** | Alışveriş listesi; fotoğraflar polaroid olarak ya da **arka planı silinmiş sticker** olarak yapışır |
| **Polaroid** | Mekan ve gün notlu anı duvarı |

## Telefona kurulum (Android)

1. [bbddemirci.github.io/yol-notlari](https://bbddemirci.github.io/yol-notlari/) adresini **Chrome**'da aç.
2. Sağ üstteki **⋮** menüsünden **“Ana ekrana ekle”** (ya da **“Uygulamayı yükle”**) de.
3. Ana ekrandaki ikondan aç. “Yakınımda” için konum iznine **izin ver**.

Bir kez açıldıktan sonra uygulama internetsiz de açılır.

## Verilerin nerede?

- Gezilerin, notların, fotoğrafların, biletlerin ve harcamaların **yalnızca telefonunda** (tarayıcının IndexedDB deposunda) durur. Hiçbir sunucuya gönderilmez; bu repoda sadece uygulamanın kodu var.
- Bunun bir bedeli var: Chrome'un site verilerini silersen kayıtlar da gider. Bu yüzden **⚙ Ayarlar → Yedek al** ile fotoğraflar dahil tek bir yedek dosyası indir; **Geri yükle** ile istediğin cihaza geri yükle. Seyahatte akşamları bir yedek almak iyi bir alışkanlık.

İnternet sadece şunlar için kullanılır: mekanı **ada göre arama**, **güncel kur**, sticker için **arka plan silme modelinin** ilk indirilişi ve Google Maps'e geçiş.

## Nasıl yapıldı?

- **Çerçevesiz:** düz HTML, CSS ve JavaScript; derleme adımı yok, GitHub Pages doğrudan yayınlıyor.
- **Depolama:** IndexedDB (`js/db.js`), fotoğraflar sıkıştırılıp blob olarak saklanır.
- **Çevrimdışı:** service worker (`sw.js`) uygulama dosyalarını ve fontları önbelleğe alır.
- **Mesafeler:** koordinatlardan kuş uçuşu (haversine), şehir içi dolambaç için ×1,3 ile yürüme süresi tahmini. “En kısa sıra” 7 durağa kadar bütün sıralamaları dener, daha fazlasında en yakın komşu + 2-opt kullanır.
- **Sticker:** [@imgly/background-removal](https://github.com/imgly/background-removal-js) telefonda çalışır; silinemezse fotoğraf kenarlı kart olur.
- **Tasarım dili:** fildişi kâğıt `#EFE6D4`, mürekkep `#2E1F17`, kraft `#D8CCAA`, bordo `#7B2D34`; Instrument Serif, JetBrains Mono, Inter ve el yazısı için Caveat.

```
index.html            uygulama kabuğu ve alt menü
css/app.css           bütün görünüm
js/app.js             ekranlar, formlar, rota hesapları, yedekleme
js/db.js              IndexedDB yardımcısı
js/seed.js            ilk açılış ayarı (boş başlar)
sw.js                 çevrimdışı çalışma
manifest.webmanifest  ana ekrana ekleme bilgileri
```

## Teşekkürler ve kaynaklar

- Mekan arama: [Nominatim](https://nominatim.openstreetmap.org/) · harita verisi © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları
- Kur: [Frankfurter](https://frankfurter.dev/) (ECB verisi), yedek olarak [ExchangeRate-API](https://www.exchangerate-api.com/)
- Arka plan silme: [@imgly/background-removal](https://github.com/imgly/background-removal-js) (AGPL-3.0), çalışma anında CDN'den yüklenir
- Yazı tipleri: [Google Fonts](https://fonts.google.com/)

---

<div align="center"><sub>her yolculuğa bir defter ✦ Beyza Demirci</sub></div>
