# DevLens arayuz tasarimi

Koyu tema, Ingilizce arayuz. Fikir: **mercek**. Soguk isik kodun icinden gecer, mercek sorunu
gorunur kilar, sorun sicak isik olarak ayrisir.

Belge once **karsilama sayfasini** (`/`), sonra **uygulamayi** (`/app`) anlatir. Marka renkleri,
yazi aileleri ve durustluk kurallari ikisinde ortaktir.

## Marka renkleri

| Ad | Deger | Gorev |
|---|---|---|
| Midnight Black | `#02070A` | Zemin |
| Electric Blue | `#0297DE` | Yapay zeka, analiz, veri akisi |
| Cantaloupe Orange | `#FC734D` | Kesif, bulgu, kod donusumu, marka enerjisi |
| Deep Midnight Navy | `#071529` | Derinlik |
| Deep Ocean Blue | `#084B85` | Yalnizca atmosfer isigi |
| Ice Blue | `#75D8FF` | Parlak soguk vurgu, baglanti hatlari |
| Deep Copper | `#813D30` | Yalnizca atmosfer isigi |
| Soft Coral | `#FFA17E` | Yumusak sicak vurgu |
| Peach Light | `#FFCEB4` | Sicak isigin en acik tonu |
| Soft White | `#F5F3EF` | Metin ve ana buton |

- Mavi ve turuncu dolgu degil **isik kaynagidir**; ayni kompozisyonda karisirlar.
- Soft White siyah ustunde yaklasik 18:1. Beyaz yazi mavi dolguda 3.2:1, turuncu dolguda 2.7:1
  kalir; renkli dolguda koyu yazi kullanilir.
- Ocean ve Copper yazi rengi olamaz (siyah ustunde 2.3-2.6:1).
- Anlam hicbir zaman yalnizca renkle tasinmaz.

Degiskenler `src/features/landing/landing.css` icindeki `.lp` altinda, shader karsiliklari
`shaderCommon.ts` icinde (dogrusal renk uzayinda) tanimlidir.

## Yazi

| Aile | Kullanim |
|---|---|
| Instrument Serif 400 | Buyuk basliklar ve kisa vurgu cumleleri |
| Geist 400/500/600 | Metin ve arayuz |
| JetBrains Mono 400/600 | Kod, dosya yolu, commit |

Instrument Serif tek agirliktir ve yalnizca buyuk boyutta kullanilir. Basliklarda tek kelimeyi
renklendirme veya italik yapma ve gradyan yazi yoktur.

## Malzemeler

- **Cam** (`.lp-glass`): hafif bulaniklik, ince kenar; kenar sol ustte soguk, sag altta sicak isik
  alir. Yalnizca arkasinda isik olan yerde kullanilir.
- **Kod yuzeyi** (`.lp-editor`): neredeyse opak; okunurluk camdan once gelir.
- **Ana buton**: Soft White dolgu, koyu yazi, iki yana renkli isik.

## Gorsel sistem

- `lensShader.ts`: cercevesiz cam katmanlari, mercekte toplanan isik akislari, mercegin icinde
  okunan kod. `uQuiet` kapanis bolumunun kodsuz halidir.
- `AtmosphereCanvas.tsx`: acilisin altindaki bolumlerin ortak gokyuzu. Her bolum havasini
  `data-sky="sicak soguk akis yukseklik"` ile bildirir.
- `codeTexture.ts`: mercekteki kod; kanallar renk degil anlam tasir.
- WebGL2 yoksa duragan CSS zemini gosterilir.

## Sayfa yapisi

1. Acilis: kaydirinca mercegin icindeki koda dalinir.
2. How it works: tek bir pull request uc sahnede (inceleme, yama, dogrulama ve onay) izlenir;
   alttaki adim cubugu yedi adimi gosterir.
3. Security: calisan hatlar duz, planlananlar kesikli devre semasi.
4. Kapanis ve alt bilgi.

## Hareket

- Acilis tek bir sahnedir: isik girer, camlar yerlesir, tarama gecer, satir turuncuya doner, isik
  teli karta uzanir. Sonra yaklasik 9 saniyelik dongu.
- Kaydirma sahneleri GSAP ScrollTrigger ile surulur (`useScene.ts`). Sabitleme kosulu
  `min-width: 961px` ve `min-height: 620px`; CSS medya sorgulari ayni olmali.
- Dar ekranda sahne sabitlenmez. `prefers-reduced-motion` acikken sahneler son halleriyle durur.
- Surekli hareket "Pause motion" ile durdurulabilir.

## Durustluk kurallari

- Calismayan ozellik calisiyor gibi gosterilmez: "Available today", "Planned workflow",
  "Product preview" ve "Example" etiketleri kullanilir.
- Guvenlik iddialari backend ve AI servisi koduyla uyusmalidir.
- Uydurma sayi, kullanici veya sonuc yoktur.
- Bulgu metinleri duz metin basilir.

## Uygulama (`/app`)

Yon: ilk kez gelen birinin neyin ne oldugunu anlayacagi, duzenli, yumusak yuzeyli bir calisma
alani. Landing page sinematik kalir. Renkler ve logo DevLens'indir.

### Ilkeler

- Her bolum kendi kartindadir ve basliginin altinda ne oldugunu bir cumleyle soyler.
- Bir ekranda az sey vardir; ayrinti istenince acilir (Review Details, "More technical details").
- Urunun bes adimi Overview'da "How DevLens works" rehberiyle anlatilir; kapatilabilir ve tercih
  tarayicida saklanir.
- Calismayan adim gorunur, ne yapacagini anlatir ve "Planned" yazar; ornek sonuc yoktur.

### Ortak sistem (`styles/ds.css`)

| Ad | Deger | Gorev |
|---|---|---|
| `--ground` | `#02070A` | Zemin; sol ustte cok kisik lacivert isik |
| `--surface-side`, `--surface` | `#09131E`, `#0B1622` | Kenar menusu karti; kartlar |
| `--hair`, `--hair-strong` | lacivert-beyaz %10 ve %18 | Kart kenari ve ayirici |
| `--critical`, `--high`, `--medium`, `--low` | `#E0306F`, `#FC734D`, `#E9BC55`, `#6D93B3` | Severity |

- Kose: kart 16, kontrol 10. En kucuk metin 12 piksel (menu grup basligi ve kisayol tusu 11).
- Mavi analiz ve secim; turuncu bulgu, dikkat ve planlanan onarim adimlari. Mavi-turuncu gecis
  yalnizca Overview olcu kartindadir.
- Severity her zaman adiyla yazilir. Uygulamada serif yoktur.

### Kabuk (`layouts/AppLayout.tsx`, `features/shell/`)

- Gezinme `navigation.ts` gruplarindan cizilir (Workspace, Repair, Research).
- Menu 244 pikselden 80'e daralir; 960 pikselin altinda acilir menu.

### Overview (`features/overview/`, `features/review-inspector/`)

Sira: baslik; rehber; dort olcu tek kartta; etkinlik ve severity halkasi; Review workspace.

| Bolum | Icerik |
|---|---|
| Olculer | Son bulgular, PR / analiz, tamamlanma orani, sure ortancasi; her biri sade bir notla |
| Etkinlik | Analiz basina sutun; bulgu ya da sure secimi |
| Severity | Halka ve dort derece; secilince calisma alani o dereceyi gosterir |
| Review workspace | Son incelemeler karti ve secili bulgu karti (sekmeler, bulgu secenekleri, kanit, tek cumlelik neden, "Inspect finding") |

- Rakamlarin tek kaynagi `useOverview.ts`.
- Secim adreste tutulur: `run`, `finding`, `tab`, `scope`, `severity`, `category`, `repo`.
  `J`/`K` bulgular arasinda gezinir.

### Review Details (`pages/AnalysisDetailPage.tsx`, `features/inspect/`)

Baslik (PR, depo, commit, durum, "Open on GitHub"); sekmeler ve sekmenin ne ise yaradigi; uc
kart: bulgular, secili bulgu ("Where it is", "DevLens explanation"), "Analysis details".

- Bulgu filtreleri yalnizca alti ve uzeri bulguda gorunur.
- Dogrulama ve onay adimlari proje planindan (v4) alinir.

### Reviews (`pages/AnalysisListPage.tsx`, `features/reviews/`)

Baslik ve arama; tam genislikte sonuc sekmeleri (All runs, With findings, Clean, Failed) ve gorunum
secici; depo ve siralama; tek tablo; sagda onizleme sutunu.

- Butun analizler tek tablodadir; PR gorunumunde her PR tablo icinde bir baslik satiridir (analiz
  izi, son sonuc, GitHub). Sutunlar gruplar arasinda hizali kalir ve basliklari yapiskandir.
- Sutunlar: commit ("Latest result", "Rerun"), durum (basarisizsa hata kodu), bulgu sayisi, dort
  sabit gozlu severity, sure, tarih. Bulgu ve tarih basligindan da siralanir.
- Analiz izi grafikle ayni isaretleri kullanir: mavi cubuk bulgulu, yesil cizgi temiz, turuncu
  baklava basarisiz.
- Onizleme: PR'daki yeri, derece sayilari, bulgu baglantilari, analiz bilgisi, onarim durumu
  (Planned), GitHub baglantilari. `J`/`K` satirlarda gezdirir, `Esc` kapatir, `/` aramaya goturur.
- Dar ekranda sutunlar sirayla gizlenir, 640 pikselin altinda satirlar iki satirlik kayit olur;
  onizleme 1180 pikselin altinda cekmecedir.
- Filtre, arama, siralama, gorunum ve onizleme adreste tutulur.

Repositories yeni kabuk ve renklerle calisir; kendi yeniden tasarimi sonraki adimdadir.

### Kod ve onarim (`features/code/`, `features/repair/`)

- Backend yalnizca kanit satirlarini verir: tam dosya ya da diff gibi gosterilmez. Satir numarasi
  ve isaretli satir yalnizca kanit bildirilen aralikla birebir ortusuyorsa vardir.
- Calismayan eylem `PlannedAction` ile cizilir. Backend hazir olunca `features/capabilities.ts`
  acilir; `PatchPanel` `patch` verisini alinca once/sonra ve unified/split farki gosterir.
- Yama, test sonucu, log ya da commit icin ornek veri gosterilmez.

## Giris ekrani (`features/auth/`)

Karsilama sayfasinin devami: ayni mercek (`LensStage`), cam, dugmeler ve Instrument Serif; yerlesim
`styles/signin.css`. Uygulama icindeki "serif yok" kurali buraya uygulanmaz. Cikis her zaman onay
kutusu ister (`features/shell/ConfirmDialog.tsx`); odak "Stay signed in" uzerinde baslar.

## Kalite tabani

- 320 piksel genislikte yatay kaydirma olmaz.
- Klavyeyle odaklanilan bolge gorunur olur.
- Karsilama stilleri `.lp` ile baslar ve diger ekranlari etkilemez.
- Butun rakamlar API verisinden hesaplanir; kapsam (son en fazla 50 analiz) ekranda yazar.

## Gelistirme notu

`/?title=diff` (yalnizca gelistirmede) onceki basligi gosterir.

## /app kabuğu (yeni sistem, 2026-12-14)
Bu bölüm yukarıdaki eski /app kurallarının yerine geçer; sayfa içerikleri yeni sisteme geçtikçe eski bölümler silinecek.
- Tek kaynak: `src/styles/tokens.css` (krem metin, gök mavisi `#75d8ff`, mercan `#fc734d`, Instrument Serif + Geist, cam malzeme değişkenleri).
- Zemin: `.shell::before`, sabit ve animasyonsuz soluk mavi/mercan ışık (opaklık ~0.1–0.2).
- Sidebar: yüzen cam panel, 24px radius, ikon moduna daralma + `data-tip` CSS ipucu, kayan cam aktif işareti, alt kullanıcı kartı.
- Üst bar: küçük UPPERCASE kırıntı, cam pill arama/Refresh.
- Tipografi: /app'te serif kullanilmaz; her sey Geist. Sayfa basliklari 500 (~32-36px, -0.02em), buyuk rakamlar 300 (~44-52px, -0.03em, tabular-nums, birimler kucuk ve soluk), kart basliklari 500 (~20-22px). Instrument Serif yalniz landing ve sign-in'de.
